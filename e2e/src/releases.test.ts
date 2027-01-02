import { existsSync, readFileSync } from 'node:fs'
import { expect, test } from 'vitest'

const root = `${import.meta.dirname}/../..`
const { packages } = JSON.parse(readFileSync(`${root}/release-please-config.json`, 'utf8'))

// release-please says nothing about a folder that isn't there, and changes in it go unnumbered
test('the release settings only name folders that exist', () => {
  const named = Object.entries<{ 'exclude-paths'?: string[] }>(packages)
  expect(named.map(([path]) => path)).toContain('.')
  for (const [path, { 'exclude-paths': others = [] }] of named)
    for (const folder of [path, ...others])
      expect(existsSync(`${root}/${folder}`), folder).toBe(true)
})
