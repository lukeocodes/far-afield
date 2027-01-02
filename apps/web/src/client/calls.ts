import { livesAt, type When } from '@far-afield/game/meet'
import type { SpotKind } from '@far-afield/game/spots'
import type { Season } from '@far-afield/world/season'
import type { AnimalSeed, MapSeed } from '@far-afield/world-data/types'

/**
 * Animals calling a long way off, for company. Nobody can walk to one of these, so they mustn't be
 * mistaken for a bird that's really there. That one's clear, and from one side. These are faint and
 * echoing, from nowhere in particular, and never the same kind as a bird singing close by.
 */

export type Caller = { animal: AnimalSeed; often: number; rest: number }

const DAY: string[] = ['day', 'dusk']
const ALWAYS = [...DAY, 'night']

const SPOTS: SpotKind[] = [
  'grass',
  'open',
  'tree',
  'song',
  'water',
  'shore',
  'town',
  'pet',
  'pen',
  'flowers',
]

/** In metres. Anything quieter is never heard from far off, unless it has a habit of its own */
const CARRIES = 500
const carries = ({ call, far = 0, habit }: AnimalSeed): boolean =>
  !!call && (!!habit || far >= CARRIES)

/** Birds roost at night, even ones that can be found then, unless they're known for it */
const birdHours = ({ group, active }: AnimalSeed) =>
  group === 'Bird' && !active.includes('night') ? DAY : ALWAYS

/** What could be calling from far off here, now. Birds shelter from heavy rain. */
export function callers(
  animals: AnimalSeed[],
  map: MapSeed,
  {
    when,
    day,
    season,
    near,
  }: {
    when: When
    day: number
    season: Season
    /** The bird that's singing close by, which would be too easy to mix up with another */
    near?: string | undefined
  },
): Caller[] {
  // Out at sea there's nobody near enough
  if (map.biome === 'offshore') return []
  // Nobody meets a gull or a seal from a boat here, but those on the coast can be heard from it
  const heard =
    map.biome === 'inshore' ? animals.map((animal) => ({ ...animal, maps: [] })) : animals
  const here = new Map(
    SPOTS.flatMap((kind) => livesAt(heard, map, kind, when, day).map((each) => [each.id, each])),
  )
  return [...here.values()].flatMap((animal) => {
    const { often = 1, rest = 90, boat, times = [], seasons = [] } = animal.habit ?? {}
    const hours = times.length ? times : birdHours(animal)
    const about =
      animal.id !== near &&
      (map.biome !== 'inshore' || boat) &&
      hours.includes(when) &&
      (!seasons.length || seasons.includes(season))
    return about && carries(animal) ? [{ animal, often, rest }] : []
  })
}

/** Pick who's next, leaving out anyone who has called too lately. */
export function nextCaller(
  who: Caller[],
  now: number,
  last: Map<string, number>,
  chance: () => number,
): Caller | undefined {
  const ready = who.filter(({ animal, rest }) => now - (last.get(animal.id) ?? -Infinity) >= rest)
  let n = chance() * ready.reduce((sum, { often }) => sum + often, 0)
  return ready.find(({ often }) => {
    n -= often
    return n < 0
  })
}
