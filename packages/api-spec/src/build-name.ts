import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'

const root = `${import.meta.dirname}/../../..`

/** A short name for everything that goes into the game, the same for the page and the server. */
export function buildName(): string {
  const hash = createHash('sha256')
  for (const folder of [
    'apps/web/src',
    'services/api/src',
    'packages/world-data/src',
    'packages/world-data/base',
    'packages/callnote/src',
    'packages/world/src',
    'packages/drawing/src',
    'packages/game/src',
    'packages/ui/src',
    'packages/api-spec/src',
  ])
    for (const name of readdirSync(`${root}/${folder}`, {
      recursive: true,
      encoding: 'utf8',
    }).sort())
      if (/\.\w+$/.test(name) && !name.endsWith('.test.ts'))
        hash.update(name).update(readFileSync(`${root}/${folder}/${name}`))
  return hash.digest('hex').slice(0, 7)
}

/** The game's number in its last release, or nothing before the first. It's for the whole repository */
export function releaseNumber(): string {
  return JSON.parse(readFileSync(`${root}/package.json`, 'utf8')).version ?? ''
}
