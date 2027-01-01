import { expect, test } from 'vitest'
import { problemsWith } from './pull-request.ts'

const sent = { title: 'feat: add otters', author: 'someone', changed: 1, files: ['README.md'] }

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
