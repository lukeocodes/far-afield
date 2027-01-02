import { expect, test } from 'vitest'
import { lacksNews } from './whats-new.ts'

const news = 'apps/web/whats-new/2027-02-14-otters.md'

test.each([
  'apps/web/src/client/main.ts',
  'packages/world-data/base/animals.csv',
  'packages/drawing/src/birds.ts',
  'packages/game/src/score.ts',
  'services/api/src/invite/picture.ts',
  'apps/web/index.html',
])('wants news when %s changes', (file) => {
  expect(lacksNews({ changed: [file], added: [] })).toBe(true)
  expect(lacksNews({ changed: [file, news], added: [news] })).toBe(false)
})

test.each([
  'apps/web/netlify/functions/game.ts',
  'services/api/src/cloud.ts',
  'apps/web/src/client/home.test.ts',
  'apps/web/package.json',
  'apps/web/CHANGELOG.md',
  'apps/graphics-maker/src/main.ts',
  'packages/life/src/server.ts',
  'packages/world-data/tools/world/world.py',
  'packages/world-data/README.md',
  'packages/drawing/src/person.test.ts',
])('wants none when only %s changes', (file) => {
  expect(lacksNews({ changed: [file], added: [] })).toBe(false)
})

test('wants a new file, and not a change to an old one or to the instructions', () => {
  const changed = ['apps/web/src/client/main.ts', news]
  expect(lacksNews({ changed, added: [] })).toBe(true)
  expect(lacksNews({ changed, added: ['apps/web/whats-new/AGENTS.md'] })).toBe(true)
})
