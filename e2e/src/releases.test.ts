import { existsSync, readFileSync } from 'node:fs'
import { releaseNumber } from '@far-afield/api-spec/build-name'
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

test('the menu shows the number that release-please raises', () => {
  const [folder] = Object.entries<{ component: string }>(packages).find(
    ([, { component }]) => component === 'web',
  ) ?? ['']
  const { version = '' } = JSON.parse(readFileSync(`${root}/${folder}/package.json`, 'utf8'))
  expect(releaseNumber()).toBe(version)
})
