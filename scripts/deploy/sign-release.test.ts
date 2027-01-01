import { expect, test } from 'vitest'
import { changesIn } from './sign-release.ts'

test('makes the same changes again, whatever was done to each file', async () => {
  const files = [
    { filename: 'new.md', status: 'added' },
    { filename: 'package.json', status: 'modified' },
    { filename: 'old.md', status: 'removed' },
    { filename: 'after.md', status: 'renamed', previous_filename: 'before.md' },
  ]
  expect(await changesIn(files, async (path) => `in ${path}`)).toEqual({
    additions: [
      { path: 'new.md', contents: 'in new.md' },
      { path: 'package.json', contents: 'in package.json' },
      { path: 'after.md', contents: 'in after.md' },
    ],
    deletions: [{ path: 'old.md' }, { path: 'before.md' }],
  })
})
