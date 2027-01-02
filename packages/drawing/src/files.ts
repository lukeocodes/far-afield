import { drawingFileName, type Files, GLIMPSES, placeFileName } from '@far-afield/world-data/files'
import * as read from '@far-afield/world-data/read'
import type { AnimalFacts, AnimalSeed, GameData } from '@far-afield/world-data/types'
import type { Plugin } from 'vite'
import { boxFor, drawAnimal, type HandDrawn } from './beasts.ts'
import type { Mark } from './pen.ts'
import { type Drawings, drawnAs, type Picture } from './picture.ts'

/**
 * The world data as the game gets it, with every animal drawn. Each is a line of text in the seeds,
 * and this is the only place that turns those into shapes for the game.
 */

/** A stag keeps company with hinds, and a lion with lionesses. */
const partnerOf = (look: string) =>
  look === 'lion' ? 'lioness' : look.startsWith('deer') ? look.replace('deer', 'hind') : undefined

/** An animal, with how much room its drawing takes up. Photos are scored by that */
function measured(animal: AnimalFacts): AnimalSeed {
  const partner = partnerOf(animal.look)
  return {
    ...animal,
    box: boxFor(animal.look, animal.colours),
    ...(partner && { partner: { look: partner, box: boxFor(partner, animal.colours) } }),
  }
}

/** Everything the rules need, without the outlines. */
export function gameData(seeds: read.Seeds): GameData {
  const { world, places } = read.gameFacts(seeds)
  return {
    world,
    places: Object.fromEntries(
      Object.entries(places).map(([id, place]) => [
        id,
        { ...place, animals: place.animals.map(measured) },
      ]),
    ),
  }
}

/** Shorten the numbers in a path to one place, and keep each apart from the next. */
export const tidy = (path: string) =>
  path.replace(/-?\d*\.\d+(?:e[-+]?\d+)?/g, (number, at: number) => {
    const short = String(Number(Number(number).toFixed(1)) || 0)
    return /[\d.]/.test(path[at - 1] ?? '') && !short.startsWith('-') ? ` ${short}` : short
  })

function finished({ marks, palette, box }: Picture): Picture {
  const used = new Set<string>()
  const finish = (mark: Mark): Mark => {
    if ('fill' in mark) used.add(mark.fill)
    if ('shade' in mark) used.add(mark.shade)
    if ('stroke' in mark) used.add(mark.stroke)
    return {
      ...mark,
      ...('d' in mark && { d: tidy(mark.d) }),
      ...('body' in mark && { body: mark.body.map(tidy) }),
      ...('clip' in mark && { clip: mark.clip.map(tidy) }),
      ...('marks' in mark && { marks: mark.marks.map(finish) }),
      ...('inner' in mark && mark.inner && { inner: mark.inner.map(finish) }),
      ...('over' in mark && mark.over && { over: mark.over.map(finish) }),
    }
  }
  return {
    marks: marks.map(finish),
    palette: Object.fromEntries(Object.entries(palette).filter(([name]) => used.has(name))),
    box,
  }
}

/** The finished drawing of every animal in a place */
export function drawingsOf(animals: AnimalSeed[], hand: HandDrawn): Drawings {
  const drawings: Drawings = {}
  for (const { look, colours, partner } of animals)
    for (const each of partner ? [look, partner.look] : [look])
      drawings[drawnAs(each, colours)] ??= finished(drawAnimal(each, colours, hand))
  return drawings
}

/**
 * A little of every open country: the maps its towns are on, and those in the game's own pictures,
 * with what grows there, and the animals posed in them or shown
 * where someone picks a town to start in. A device only gets the rest of a country when someone goes there, and
 * until then this is what the title, the airport's posters and quests abroad are made from.
 */
function glimpsesFile(seeds: read.Seeds, hand: HandDrawn) {
  const { views, towns, starts = [] } = read.worldFile(seeds)
  const shown = new Set([...views, ...towns].map(({ map }) => map))
  const posed = new Set([
    ...views.flatMap(({ animals }) => animals.map(({ id }) => id)),
    ...starts.flatMap(({ animals }) => animals),
  ])
  const places = Object.fromEntries(
    Object.entries(gameData(seeds).places).map(([id, { maps, animals, plants }]) => [
      id,
      {
        maps: maps.filter((map) => shown.has(map.id)),
        animals: animals.filter((animal) => posed.has(animal.id)),
        plants,
      },
    ]),
  )
  const all = Object.values(places).flatMap(({ animals }) => animals)
  return { places, drawings: drawingsOf(all, hand) }
}

/** The base data, which goes in the database. See `packages/game/src/base.ts` in the game. */
export function baseFiles(seeds: read.Seeds): Files {
  const hand: HandDrawn = JSON.parse(read.drawingsFile())
  // An animal that looks different in two countries has both in its file
  const kinds = new Map<string, AnimalSeed[]>()
  const open = seeds.places.flatMap(({ id = '' }) => {
    const file = read.placeFile(seeds, id)
    if (!file.open) return []
    const animals = file.animals.map(measured)
    for (const animal of animals) kinds.set(animal.id, [...(kinds.get(animal.id) ?? []), animal])
    return [[placeFileName(id), JSON.stringify({ ...file, animals })]]
  })
  const drawn = [...kinds].map(([id, looks]) => [
    drawingFileName(id),
    JSON.stringify(drawingsOf(looks, hand)),
  ])
  return {
    world: JSON.stringify(read.worldFile(seeds)),
    articles: JSON.stringify(read.articlesFile(seeds)),
    [GLIMPSES]: JSON.stringify(glimpsesFile(seeds, hand)),
    ...Object.fromEntries([...open, ...drawn]),
  }
}

/** Lets the server import the base data as `virtual:base-files`, so a build has it inside. */
export function seedData(): Plugin {
  const id = 'virtual:base-files'
  return {
    name: 'seed-data',
    resolveId: (name) => (name === id ? `\0${id}` : undefined),
    load: (name) =>
      name === `\0${id}`
        ? `export default JSON.parse(${JSON.stringify(JSON.stringify(baseFiles(read.readSeeds())))})`
        : undefined,
  }
}
