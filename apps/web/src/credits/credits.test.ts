import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { creditsFile } from './page.ts'

test('CREDITS.md matches the game’s list of sources', () => {
  const kept = readFileSync(`${import.meta.dirname}/../../../../CREDITS.md`, 'utf8')
  expect(kept, 'Run `pnpm credits`').toBe(creditsFile())
})
