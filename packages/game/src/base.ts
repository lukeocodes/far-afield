import type { Drawings } from '@far-afield/drawing/picture'
import { DRAWING, type Files, GLIMPSES, PLACE } from '@far-afield/world-data/files'
import type { Article, GameData, PlaceFile, WorldFile } from '@far-afield/world-data/types'
import { type Guide, guideTo } from './data.ts'

/**
 * The base data: everything about the world that's the same for every player. The cloud database
 * has each release of it. A device keeps the latest, and gets only the files that have changed.
 */

/**
 * How the files are laid out. Raise it if older code couldn't read new files, or newer code needs
 * something that old files don't have.
 */
export const FORMAT = 10

/** What's in each file */
export type Base = {
  world: WorldFile
  /** A little of every open country, for anyone who hasn't been there */
  glimpses: GameData['places']
  /** Every animal whose drawing is here, and those in the glimpses */
  drawings: Drawings
  articles: Record<string, Article>
  /** The open places that are here, by their ids. A device gets each when someone goes there */
  places: Record<string, PlaceFile>
}

/** One release: a name for it, and where to find each file that it's made of */
export type Release = {
  name: string
  files: Record<string, { hash: string; bytes: number }>
}

/** A name for some text, which is different if the text is */
export async function hashOf(text: string): Promise<string> {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return Array.from(new Uint8Array(hash).slice(0, 12), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('')
}

export async function releaseOf(files: Files): Promise<Release> {
  const listed = await Promise.all(
    Object.entries(files)
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .map(async ([name, text]) => {
        const bytes = new TextEncoder().encode(text).length
        return [name, { hash: await hashOf(text), bytes }] as const
      }),
  )
  const all = listed.map(([name, { hash }]) => `${name} ${hash}`).join('\n')
  return {
    name: (await hashOf(`${FORMAT}\n${all}`)).slice(0, 12),
    files: Object.fromEntries(listed),
  }
}

function read(files: Files, name: string) {
  const text = files[name]
  if (text === undefined) throw new Error(`The base data has no ${name}`)
  return JSON.parse(text)
}

export function openBase(files: Files): Base {
  // Releases from before there were any have every country whole
  const glimpses: Glimpses = files[GLIMPSES] ? read(files, GLIMPSES) : { places: {}, drawings: {} }
  const { places, drawings } = openSome(files)
  return {
    world: read(files, 'world'),
    articles: read(files, 'articles'),
    glimpses: glimpses.places,
    places,
    drawings: { ...glimpses.drawings, ...drawings },
  }
}
type Glimpses = { places: GameData['places']; drawings: Drawings }

/** What's in some files: countries, the drawings of animals, or both */
export function openSome(files: Files): Pick<Base, 'places' | 'drawings'> {
  const from = (start: string) => Object.keys(files).filter((name) => name.startsWith(start))
  return {
    drawings: Object.assign({}, ...from(DRAWING).map((name) => read(files, name))),
    places: Object.fromEntries(
      from(PLACE).map((name) => [name.slice(PLACE.length), read(files, name)]),
    ),
  }
}

/** The open places that a release has */
export const countriesIn = (files: Record<string, unknown>): string[] =>
  Object.keys(files).flatMap((name) => (name.startsWith(PLACE) ? [name.slice(PLACE.length)] : []))
/** A file with a drawing in it, which only comes to a device when that animal's about to be seen */
export const isDrawing = (name: string) => name.startsWith(DRAWING) || name.startsWith('drawings-')

/** What the rules need of each country */
export const wildOf = (places: Base['places']): GameData['places'] =>
  Object.fromEntries(
    Object.entries(places).flatMap(([id, file]) => {
      if (!file.open) return []
      const { maps, before = [], animals, plants } = file
      return [[id, { maps, before, animals, plants }]]
    }),
  )
/** The parts of it that the rules need */
export const dataOf = ({ world, glimpses, places }: Base): GameData => ({
  world,
  places: { ...glimpses, ...wildOf(places) },
})
export const guideOf = (base: Base): Guide => guideTo(dataOf(base))
