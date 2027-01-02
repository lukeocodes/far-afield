/**
 * Gives Sam, the player in pretend Life, a game that's well under way. For development only: it
 * writes to `.saves`, which never leaves your machine. Restart the game afterwards.
 */
import { mkdirSync, readFileSync, rmSync } from 'node:fs'
import { createMemoryStore } from '@far-afield/api/store'
import { gameData } from '@far-afield/drawing/files'
import { createPlay } from '@far-afield/game/play'
import { readSeeds } from '@far-afield/world-data/read'

const SAM = '3f0c8f3e-5a0b-4c57-9d55-0e6b1f1f6a01'
const here = import.meta.dirname
const players = JSON.parse(readFileSync(`${here}/sample-players/players.json`, 'utf8'))
const name = process.argv[2] ?? 'well-travelled'
if (!players[name]) throw new Error(`Pick one of: ${Object.keys(players).join(', ')}`)

const file = `${here}/.saves/players.json`
mkdirSync(`${here}/.saves`, { recursive: true })
rmSync(file, { force: true })
const save = createPlay(gameData(readSeeds())).begin({ town: 'GB-ENG-T1' }, SAM, Date.now())
const kit = [...new Set([...save.kit, ...(players[name].kit ?? [])])]
await createMemoryStore(file).keep(SAM, { ...save, ...players[name], kit })
console.log(`Sam is now ${name}. Start the game with "pnpm --filter @far-afield/web dev"`)
