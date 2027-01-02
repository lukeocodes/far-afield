import { at, hashOf } from '@far-afield/world/random'
import type { AnimalSeed, Rewards } from '@far-afield/world-data/types'

import type { RarityOf } from './data.ts'

/** What a picture desk pays extra for at the moment. Everything else earns its ordinary value. */
export type Wants = {
  /** Which list this is, counting from the first there ever was */
  list: number
  /** When the next one comes out, in real time */
  until: number
  species: string[]
  group: string
}

/** How many species are on it */
const MANY = 3

/**
 * The list for a country. There's a new one every game day by the real clock, and it's the same for
 * everyone, so waiting about in the game doesn't bring the next one any sooner.
 */
export function wantsAt(
  now: number,
  minutesPerGameDay: number,
  place: string,
  animals: AnimalSeed[],
  rarityOf: RarityOf,
): Wants {
  const long = minutesPerGameDay * 60_000
  const list = Math.floor(now / long)
  const seed = hashOf(`desk:${place}`)
  const shuffled = <T>(all: T[], name: (each: T) => string) =>
    all
      .map((each) => ({ each, by: at(seed, list, hashOf(name(each))) }))
      .sort((a, b) => a.by - b.by)
      .map(({ each }) => each)
  const possible = shuffled(
    animals.filter((each) => !rarityOf(each).secret && each.group !== 'Legendary'),
    ({ id }) => id,
  )
  // One that anybody could go out and find
  const easy = possible.find((each) => each.seen === 'walk' && rarityOf(each).everyday)
  const others = possible.filter((each) => each !== easy)
  const many = new Map<string, number>()
  for (const { group } of possible) many.set(group, (many.get(group) ?? 0) + 1)
  const groups = shuffled(
    [...many].filter(([, n]) => n >= 8).map(([group]) => group),
    (group) => group,
  )
  return {
    list,
    until: (list + 1) * long,
    species: [...(easy ? [easy] : []), ...others].slice(0, MANY).map(({ id }) => id),
    group: groups[0] ?? '',
  }
}

/** How many times its ordinary value an animal earns */
export const timesFor = (
  wants: Wants,
  animal: Pick<AnimalSeed, 'id' | 'group'> | undefined,
  rewards: Rewards,
) =>
  !animal
    ? 1
    : wants.species.includes(animal.id)
      ? rewards['wanted-species']
      : animal.group === wants.group
        ? rewards['wanted-group']
        : 1
