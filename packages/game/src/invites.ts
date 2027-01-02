import type { AnimalSeed } from '@far-afield/world-data/types'
import type { Say } from './words.ts'

/**
 * A link that says what someone caught a photo of, and invites whoever opens it to play. All there
 * is to know is in the address, `/caught/lion/group`, so nothing about a player is ever sent.
 */

export type Invite = {
  /** The animal's id */
  id: string
  /** How many of them were in the photo */
  how: 'one' | 'pair' | 'group'
}

export const INVITES = '/caught/'

/** How to say it, from how many were in the photo */
export const howMany = (n: number): Invite['how'] => (n > 2 ? 'group' : n === 2 ? 'pair' : 'one')

export const pathOf = ({ id, how }: Invite) => `${INVITES}${id}${how === 'one' ? '' : `/${how}`}`

/** What an address asks for: an animal, or the picture of it that goes with the link */
export function inviteAt(path: string): (Invite & { picture: boolean }) | undefined {
  const [, id, how = 'one', picture] =
    /^\/caught\/([a-z0-9-]+)(?:\/(pair|group))?(\.png)?$/.exec(path) ?? []
  return id ? { id, how: how as Invite['how'], picture: Boolean(picture) } : undefined
}

/** `a red fox`, `a pair of mute swans`, `a pride of lions` */
export function caughtWords(
  say: Say,
  animal: Pick<AnimalSeed, 'id' | 'name' | 'group'>,
  how: Invite['how'],
) {
  // `African elephant (savanna)` is only for telling it from another in the guidebook
  const short = (name: string) => name.replace(/ \(.*\)$/, '')
  if (how === 'one') return say.aNamed(short(say.oneOf(animal)))
  const noun = how === 'pair' ? 'pair' : say.together(animal)
  return `a ${noun} of ${say.many(say.plain(short(animal.name)))}`
}
