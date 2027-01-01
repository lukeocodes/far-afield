import { existsSync, readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { problemsWith } from './pull-request.ts'

const savesAt = (version: number) => `export type Save = {\n  v: ${version}\n}`
const sent: Parameters<typeof problemsWith>[0] = {
  title: 'feat: add otters',
  author: 'someone',
  changed: 1,
  files: ['README.md'],
  saves: [savesAt(1), savesAt(1)],
}

test.each([
  'feat: add otters',
  'fix(web): stop a panel going blank',
  'feat!: convert old saves',
  'chore(main): release web 1.0.0',
])('takes %s', (title) => {
  expect(problemsWith({ ...sent, title })).toEqual([])
})

test.each(['Add otters', 'feat add otters', 'feat:', 'feat: ', 'otters: add some', ''])(
  'turns away the title "%s"',
  (title) => {
    expect(problemsWith({ ...sent, title })).toHaveLength(1)
  },
)

test.each([
  '.github/workflows/checks.yml',
  '.GitHub/CODEOWNERS',
  'scripts/deploy/go.ts',
  '.github',
])('keeps %s for Luke', (file) => {
  expect(problemsWith({ ...sent, files: [file] })).toHaveLength(1)
  expect(problemsWith({ ...sent, author: 'lukeocodes', files: [file] })).toEqual([])
})

test('lets anyone change what only looks like a protected folder', () => {
  const files = ['scripts/deployment.ts', 'docs/.github/a.md', '.githubby']
  expect(problemsWith({ ...sent, changed: 3, files })).toEqual([])
})

test('turns away more files than it can see', () => {
  expect(problemsWith({ ...sent, changed: 3001 })).toHaveLength(1)
  expect(problemsWith({ ...sent, changed: 2 })).toHaveLength(1)
  expect(problemsWith({ ...sent, author: 'lukeocodes', changed: 3001 })).toEqual([])
})

test('wants a ! in the title when saves change version', () => {
  const saves: [string, string] = [savesAt(1), savesAt(2)]
  expect(problemsWith({ ...sent, saves })).toHaveLength(1)
  expect(problemsWith({ ...sent, author: 'lukeocodes', saves })).toHaveLength(1)
  expect(problemsWith({ ...sent, title: 'feat(web)!: add seasons', saves })).toEqual([])
  expect(problemsWith({ ...sent, title: 'feat: say hello!: twice', saves })).toHaveLength(1)
})

test('finds the version in the game’s own code, and says so when it can’t', () => {
  const found = ['packages/game/src/save.ts', 'apps/web/src/play/save.ts']
    .map((file) => `${import.meta.dirname}/../../${file}`)
    .find((file) => existsSync(file))
  const code = readFileSync(found ?? '', 'utf8')
  expect(problemsWith({ ...sent, saves: [code, code] })).toEqual([])
  expect(problemsWith({ ...sent, saves: [code, ''] })).toHaveLength(1)
})
