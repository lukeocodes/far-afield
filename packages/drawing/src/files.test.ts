import { drawingsFile, readSeeds } from '@far-afield/world-data/read'
import type { OpenPlace } from '@far-afield/world-data/types'
import { expect, test } from 'vitest'
import { boxFor, drawAnimal, type HandDrawn } from './beasts.ts'
import { baseFiles, drawingsOf, gameData, tidy } from './files.ts'
import type { Mark } from './pen.ts'
import { drawnAs } from './picture.ts'

const hand: HandDrawn = JSON.parse(drawingsFile())
const animals = Object.values(gameData(readSeeds()).places).flatMap((place) => place.animals)
const drawings = drawingsOf(animals, hand)
type Place = OpenPlace
const both = animals.flatMap(({ look, colours, box, partner }) =>
  [{ look, box }, ...(partner ? [partner] : [])].map((each) => ({ ...each, colours })),
)

test('has a glimpse of every open country, with everything in the game’s own pictures', () => {
  const files = baseFiles(readSeeds())
  const { views, starts } = JSON.parse(files.world ?? '')
  const { places, drawings: posed } = JSON.parse(files.glimpses ?? '')
  const [maps, all] = [new Set<string>(), new Map<string, (typeof animals)[number]>()]
  for (const [id, glimpse] of Object.entries<Pick<Place, 'maps' | 'animals'>>(places)) {
    const whole: Place = JSON.parse(files[`place-${id}`] ?? '')
    for (const map of glimpse.maps) {
      expect(whole.maps).toContainEqual(map)
      maps.add(map.id)
    }
    for (const animal of glimpse.animals) {
      expect(whole.animals).toContainEqual(animal)
      all.set(animal.id, animal)
    }
  }
  for (const view of views) {
    if (!view.map.startsWith('SEA')) expect(maps, view.id).toContain(view.map)
    for (const { id } of view.animals) {
      const { look = '', colours = [] } = all.get(id) ?? {}
      expect(posed[drawnAs(look, colours)], id).toBeTruthy()
    }
  }
  // Nobody has any country yet when they pick where to start
  for (const id of starts.flatMap(({ animals }: { animals: string[] }) => animals)) {
    const { look = '', colours = [] } = all.get(id) ?? {}
    expect(posed[drawnAs(look, colours)], id).toBeTruthy()
  }
})

test('shortens a path without running its numbers together', () => {
  expect(tidy('M5-0.04L1.04.5 2.25-3.14')).toBe('M5 0L1 0.5 2.3-3.1')
  expect(tidy('M10 20a5 5 0 01-3.96 2e-7')).toBe('M10 20a5 5 0 01-4 2e-7')
})

test('draws every animal, and whoever keeps it company', () => {
  expect(both.length).toBeGreaterThan(680)
  expect(both.map(({ look }) => look)).toEqual(expect.arrayContaining(['lioness']))
  for (const { look, colours } of both) {
    const { marks } = drawings[drawnAs(look, colours)] ?? { marks: [] }
    expect(marks.length, look).toBeGreaterThan(0)
    expect(JSON.stringify(marks), look).not.toMatch(/NaN|undefined|null/)
  }
})

// Photos are scored by it, so it can't be shortened like the drawing is
test('keeps exactly how much room each one takes up', () => {
  for (const { look, colours, box } of both) {
    expect(box, look).toEqual(boxFor(look, colours))
    expect(drawings[drawnAs(look, colours)]?.box, look).toEqual(box)
  }
})

test('looks the same as it does in the graphics maker', () => {
  const numbers = (marks: Mark[]) => {
    const shapes = JSON.stringify(marks).replace(/#[\da-f]+/g, '')
    return (shapes.match(/-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g) ?? []).map(Number)
  }
  for (const { look, colours } of both) {
    const { marks, palette } = drawAnimal(look, colours, hand)
    const made = drawings[drawnAs(look, colours)]
    const [want, got] = [numbers(marks), numbers(made?.marks ?? [])]
    expect(got.length, look).toBe(want.length)
    expect(Math.max(...got.map((n, i) => Math.abs(n - (want[i] ?? 0)))), look).toBeLessThan(0.0501)
    for (const [name, colour] of Object.entries(made?.palette ?? {}))
      expect(palette[name], look).toBe(colour)
  }
})
