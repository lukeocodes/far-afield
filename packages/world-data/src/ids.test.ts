import { execFileSync } from 'node:child_process'
import { expect, test } from 'vitest'
import { parseCsv } from './csv.ts'
import { BASE, readSchema, readTable } from './read.ts'

/** The tables whose ids are their own, and not borrowed from something else */
const tablesIn = (schema: string) =>
  [
    ...schema.matchAll(/CREATE TABLE (\w+) \((?:\s*--.*\n)*\s*id TEXT PRIMARY KEY(?! REFERENCES)/g),
  ].map(([, name = '']) => name)
const fileOf = (table: string) => `${table.replaceAll('_', '-')}.csv`
const idsIn = (rows: Record<string, string>[]) => rows.map(({ id = '' }) => id)
const git = (...args: string[]) =>
  execFileSync('git', args, {
    cwd: BASE,
    encoding: 'utf8',
    maxBuffer: 2 ** 26,
    stdio: ['ignore', 'pipe', 'ignore'],
  })

test('knows which tables have ids', () => {
  const tables = tablesIn(readSchema())
  expect(tables).toEqual(expect.arrayContaining(['animals', 'maps', 'plants', 'towns', 'kit']))
  expect(tables).not.toContain('sounds')
})

// Photos and saves point at them
test('keeps every id that’s on main', ({ skip }) => {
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
  const onMain = (file: string) => git('show', `${main}:./${file}`)
  for (const table of tablesIn(onMain('schema.sql'))) {
    const now = new Set(idsIn(readTable(table)))
    const gone = idsIn(parseCsv(onMain(fileOf(table)))).filter((id) => !now.has(id))
    expect(
      gone,
      `${fileOf(table)} has lost an id. Put it back, and correct its row instead`,
    ).toEqual([])
  }
}, 30_000)
