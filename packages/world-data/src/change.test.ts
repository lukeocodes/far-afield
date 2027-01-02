import { execFileSync } from 'node:child_process'
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { flatten, saveEdit, startEdit, wrongSince } from './change.ts'
import { BASE, readDatabase } from './read.ts'

let folder = ''
let base = ''
let edit = ''
beforeEach(() => {
  folder = mkdtempSync(`${tmpdir()}/world-data-`)
  base = `${folder}/base`
  edit = `${folder}/edit`
  cpSync(BASE, base, { recursive: true })
})
afterEach(() => rmSync(folder, { recursive: true }))

const swap = (path: string, from: string, to: string) => {
  const text = readFileSync(path, 'utf8')
  expect(text).toContain(from)
  writeFileSync(
    path,
    text.replace(from, () => to),
  )
}
const migrate = (name: string, sql: string) => {
  mkdirSync(`${base}/migrations`, { recursive: true })
  writeFileSync(`${base}/migrations/${name}`, sql)
}
const everything = () => {
  const { tables, all } = readDatabase(base)
  return Object.fromEntries(tables.map((table) => [table, all(table)]))
}

test('turns an edit into a migration, and leaves the seeds alone', () => {
  const seeds = readFileSync(`${base}/animals.csv`, 'utf8')
  startEdit(base, edit)
  const animals = readFileSync(`${edit}/animals.csv`, 'utf8')
  writeFileSync(
    `${edit}/animals.csv`,
    `${animals}moon-fox,Luke's fox,,Mammal,Legendary,Rare,100,,\n`,
  )
  swap(`${edit}/animal-places.csv`, 'lion,KE\n', 'moon-fox,KE\n')
  swap(`${edit}/biomes.csv`, 'Savanna', 'Savannah')
  const name = saveEdit('add-a-fox', base, edit)

  expect(name).toMatch(/^\d{4}-add-a-fox\.sql$/)
  expect(readFileSync(`${base}/migrations/${name}`, 'utf8')).toMatchInlineSnapshot(`
    "DELETE FROM animal_places WHERE "animal" = 'lion' AND "place" = 'KE';

    UPDATE biomes
    SET "name" = 'Savannah'
    WHERE "id" = 'savanna';

    INSERT INTO animals ("id", "name", "group", "kind", "rarity", "points")
    VALUES ('moon-fox', 'Luke’s fox', 'Mammal', 'Legendary', 'Rare', 100);

    INSERT INTO animal_places ("animal", "place")
    VALUES ('moon-fox', 'KE');
    "
  `)
  expect(readFileSync(`${base}/animals.csv`, 'utf8')).toBe(seeds)
  expect(existsSync(edit)).toBe(false)
  expect(everything().animals?.at(-1)).toMatchObject({ id: 'moon-fox', name: 'Luke’s fox' })
  expect(wrongSince(BASE, base)).toEqual([])
})

test('says when an edit changes nothing, or breaks a table', () => {
  startEdit(base, edit)
  expect(() => saveEdit('nothing', base, edit)).toThrow('Nothing')
  swap(`${edit}/animal-places.csv`, 'lion,KE\n', 'lion,XX\n')
  expect(() => saveEdit('lions-move', base, edit)).toThrow("doesn't work")
  expect(existsSync(edit)).toBe(true)
})

test('runs migrations in order, and they can change the tables', () => {
  migrate('9001-a.sql', 'ALTER TABLE kit ADD COLUMN dry TEXT')
  migrate('9002-b.sql', "UPDATE kit SET dry = 'yes' -- All of it")
  expect(everything().kit?.every(({ dry }) => dry === 'yes')).toBe(true)
})

test.each([
  ['takes an id away', 'DELETE FROM prices WHERE id = (SELECT min(id) FROM prices)', 'for good'],
  [
    'changes an id',
    "UPDATE prices SET id = 'x' WHERE id = (SELECT min(id) FROM prices)",
    'for good',
  ],
  ['names something that isn’t there', "INSERT INTO animal_places VALUES ('x', 'KE')", 'FOREIGN'],
  ['changes nothing', "UPDATE wild SET cm = 1 WHERE id = 'hedgehog'", "doesn't change anything"],
  ['isn’t SQL', 'Make lions bigger', 'syntax'],
])('refuses a migration that %s', (_, sql, problem) => {
  migrate('9001-bad.sql', sql)
  expect(() => readDatabase(base)).toThrow(problem)
})

test.each(['packages/world-data/README.md', 'docs/how-to/fix-a-fact.md'])(
  'the example in %s works',
  (path) => {
    const guide = readFileSync(`${import.meta.dirname}/../../../${path}`, 'utf8')
    migrate('9001-example.sql', /```sql\n([^`]+)```/.exec(guide)?.[1] ?? '')
    expect(everything().wild?.find(({ id }) => id === 'european-hedgehog')?.cm).toBe('24')
  },
)

test('refuses a migration without a number', () => {
  migrate('lions.sql', '')
  expect(() => readDatabase(base)).toThrow('0001-add-otters.sql')
})

test('flattens migrations into the seeds, and the data stays the same', () => {
  migrate('9001-a.sql', "UPDATE animals SET points = 1 WHERE id = 'lion'")
  const before = everything()
  cpSync(base, `${folder}/main`, { recursive: true })
  flatten(base)
  expect(existsSync(`${base}/migrations`)).toBe(false)
  expect(everything()).toEqual(before)
  expect(wrongSince(`${folder}/main`, base)).toEqual([])
})

test('notices a changed seed, and a changed migration', () => {
  migrate('9001-a.sql', "UPDATE animals SET points = 1 WHERE id = 'lion'")
  cpSync(base, `${folder}/main`, { recursive: true })
  swap(`${base}/biomes.csv`, 'Savanna', 'Savannah')
  expect(wrongSince(`${folder}/main`, base)).toEqual([expect.stringContaining('biomes.csv')])
  migrate('9001-a.sql', "UPDATE animals SET points = 2 WHERE id = 'lion'")
  expect(wrongSince(`${folder}/main`, base)).toEqual([expect.stringContaining('9001-a.sql')])
})

test('the seeds and migrations on main haven’t been changed here', ({ skip }) => {
  const git = (...args: string[]) =>
    execFileSync('git', args, { cwd: BASE, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
  let main = ''
  if (process.env.GITHUB_ACTIONS) {
    // It only has one commit: this change, put into main. The one before that is main
    git('fetch', '--depth=2', 'origin', git('rev-parse', 'HEAD').trim())
    main = git('rev-parse', 'HEAD^1').trim()
  } else {
    try {
      main = git('merge-base', 'HEAD', 'origin/main').trim()
    } catch {
      skip('There’s no main to compare with')
    }
  }
  mkdirSync(`${folder}/main/migrations`, { recursive: true })
  for (const path of git('ls-tree', '-r', '--name-only', main, './').split('\n'))
    if (/^(migrations\/.+|[^/]+\.(csv|sql))$/.test(path))
      writeFileSync(`${folder}/main/${path}`, git('show', `${main}:./${path}`))
  expect(wrongSince(`${folder}/main`)).toEqual([])
}, 30_000)
