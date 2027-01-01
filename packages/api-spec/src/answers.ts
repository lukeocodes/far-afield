import type { Platform } from '@far-afield/game/platform'
import type { Proof } from '@far-afield/game/proof'
import type { Photo, Save } from '@far-afield/game/save'
import type { Player } from '@far-afield/life/server'

/**
 * What the page and the server say to each other. People can have an older page open, or an older
 * app, so what's here can only be added to.
 */

/** Who's playing. A name is empty if the page should ask for one. */
export type Person = Pick<Player, 'id' | 'displayName'>

/**
 * `games` is what the cloud has of theirs. `copy` is the first of them, for pages from before there
 * could be more than one.
 */
export type SignedIn = {
  session: string
  player: Person
  now: number
  build: string
  games: CloudGame[]
  copy?: CloudGame | undefined
  /** To sign in with next time, if the provider gives one */
  key?: string
}
/** One line of the leaderboard. Nobody's told anyone else's id. */
export type Line = Omit<Ranked, 'player'> & { isYou: boolean }
/** `scoreId` is for sharing a score wherever else it went, such as Life */
export type Board = {
  /** What they've chosen to be called on it, or nothing if they haven't yet */
  name: string
  score: number
  top: Line[]
  you?: Line
  scoreId?: string
}

/** What counts on the leaderboard for one player, and the checks behind it */
export type Standing = {
  name: string
  /** Where they played last */
  platform: Platform
  score: number
  checked: Checked
}
export type Ranked = Omit<Standing, 'checked'> & { player: string; rank: number }

/** What's been checked for one player */
export type Checked = {
  /** The best that's been checked for each species */
  best: Record<string, number>
  /** When the newest photo in there was taken, so that none can be slipped in before it */
  last: number
  /** When each of the last few new species was photographed */
  lately: number[]
}

/** What the cloud had of a game when it was last backed up, or brought back */
export type Backed = {
  /** The cloud's name for that copy. Another device may have made a newer one since */
  rev: string
  /** The version here that it's a copy of */
  version: number
  /** When, by our server's clock */
  at: number
  /** The points that the server has checked for each species */
  checked: Record<string, number>
}

/** What a device sends. `rev` is the copy that it last knew about */
export type Backup = {
  rev: string
  device: string
  save: Save
  photos: Photo[]
  proofs: Proof[]
}
export type BackedUp = Omit<Backed, 'version'>
/** What's in the cloud for someone, before they decide whether to bring it back */
export type Copy = { rev: string; device: string }
/** One of someone's games, with enough about it to pick it from a list */
export type CloudGame = Copy & { game: number; at: number; coins: number; animals: number }
/** `most` is how many numbers each page of photos covers */
export type Restored = {
  save: Save
  name: string
  photos: Photo[]
  more: boolean
  most: number
} & BackedUp
