import { expect, test } from 'vitest'
import { named } from './build.ts'

test('has the number of the release, and which build it is', () => {
  expect(named('1.0.0', 'a1b2c3d')).toBe('1.0.0 (a1b2c3d)')
  expect(named('', 'a1b2c3d')).toBe('a1b2c3d')
})
