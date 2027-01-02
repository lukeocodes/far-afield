import { readSeeds, worldFile } from '@far-afield/world-data/read'
import type { LonLat } from '@far-afield/world-data/types'
import { expect, it } from 'vitest'
import {
  along,
  between,
  flatAt,
  fromFlat,
  Globe,
  kmAlong,
  kmBetween,
  midst,
  shortWay,
} from './projection'
import { contains, shapesOf } from './shapes'

const shapes = shapesOf(worldFile(readSeeds()).outline)
const placeAt = (at: LonLat) => shapes.find((shape) => contains(shape, at))?.id

it('finds the place under a point, there and back through the globe', () => {
  const globe = new Globe()
  globe.radius = 200
  globe.centre = [20, 20]
  for (const at of [
    [37.5, 0.5],
    [-1.5, 52.5],
    [2.5, 47],
  ] as LonLat[]) {
    const [x, y, z] = globe.project(...at)
    expect(z).toBeGreaterThan(0)
    const back = globe.invert([x, y]) as LonLat
    expect(back[0]).toBeCloseTo(at[0])
    expect(back[1]).toBeCloseTo(at[1])
  }
  expect(globe.invert([201, 0])).toBeUndefined()
})

it('knows whose land is whose, and whose nobody has settled', () => {
  expect(placeAt([37.5, 0.5])).toBe('KE')
  expect(placeAt([-1.5, 52.5])).toBe('GB')
  expect(placeAt([-6.5, 54.6])).toBe('GB')
  expect(placeAt([-8, 53])).toBe('IE')
  expect(placeAt([34.2, 45.2])).toBe('UA') // Crimea
  expect(placeAt([-13, 25])).toBe('EH')
  expect(placeAt([76, 34.5])).toBe('area:kashmir')
  expect(placeAt([20.9, 42.6])).toBe('area:kosovo')
  expect(placeAt([-30, 40])).toBeUndefined()
})

it('measures a place that crosses the date line the short way round', () => {
  const russia = shapes.find((shape) => shape.id === 'RU')
  if (!russia) throw new Error('No Russia')
  const [west, , east] = shortWay(russia.rings, russia.bounds)
  expect(west).toBeGreaterThan(15)
  expect(east).toBeLessThan(195)
})

it('flies the short way between two towns', () => {
  const path = between([-0.1, 51.5], [36.8, -1.3])
  expect(path[0]?.[0]).toBeCloseTo(-0.1)
  expect(path.at(-1)?.[1]).toBeCloseTo(-1.3)
})

it('knows how far it is from London to Nairobi', () => {
  expect(kmBetween([-0.119, 51.502], [36.815, -1.281])).toBeCloseTo(6818, -1)
})

it('finds the same place on a flat map, there and back', () => {
  for (const at of [
    [37.5, 0.5],
    [-1.5, 52.5],
    [179, -60],
  ] as LonLat[]) {
    const back = fromFlat(flatAt(...at))
    expect(back[0]).toBeCloseTo(at[0])
    expect(back[1]).toBeCloseTo(at[1])
  }
  // North is up, and the poles aren't endlessly far away
  expect(flatAt(0, 50)[1]).toBeLessThan(0)
  expect(flatAt(0, -90)[1]).toBeLessThan(200)
})

it.each([
  ['London to Nairobi', [-0.1, 51.5], [36.8, -1.3]],
  ['Tokyo to Los Angeles, over the date line', [139.7, 35.7], [-118.2, 34.1]],
  ['Auckland to Santiago', [174.8, -36.8], [-70.7, -33.4]],
  ['Singapore to New York, past the pole', [103.8, 1.4], [-74, 40.7]],
] as [string, LonLat, LonLat][])('keeps all of a flight in view, from %s', (_, from, to) => {
  const globe = new Globe()
  globe.radius = 1000
  globe.centre = midst([from, to])
  const way = between(from, to, 200)
  const [x0, y0] = globe.project(...from)
  let before = -1
  for (const at of way) {
    const [x, y, z] = globe.project(...at)
    expect(z).toBeGreaterThan(0)
    // Always further on than it was, and never by a jump
    const far = Math.hypot(x - x0, y - y0)
    expect(far).toBeGreaterThan(before)
    expect(far - Math.max(0, before)).toBeLessThan(40)
    before = far
  }
})

it('goes through each stop, with as many points as there are miles', () => {
  const places: LonLat[] = [
    [0, 51],
    [55, 25],
    [37, -1],
  ]
  const way = along(places)
  const stop = way.findIndex(([lon, lat]) => Math.hypot(lon - 55, lat - 25) < 0.001)
  const [first, second] = [kmAlong(places.slice(0, 2)), kmAlong(places.slice(1))]
  expect(stop / (way.length - 1)).toBeCloseTo(first / (first + second), 1)
  expect(way.at(-1)?.[0]).toBeCloseTo(37)
  expect(kmAlong(places)).toBeGreaterThan(kmBetween([0, 51], [37, -1]))
  expect(along(places.slice(0, 1))).toEqual([[0, 51]])
})
