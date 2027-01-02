import { readSeeds, worldFile } from '@far-afield/world-data/read'
import type { LonLat } from '@far-afield/world-data/types'
import { describe, expect, it } from 'vitest'
import { fitting, sizeAt } from './flight-globe'
import { along, between, Globe, kmAlong, kmBetween, midst, shortWay, soFar } from './projection'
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

it('follows a way as far as they’ve come', () => {
  const way = between([0, 51], [37, -1])
  expect(soFar(way, 0)).toEqual([way[0]])
  expect(soFar(way, 1)).toEqual(way)
  const half = soFar(way, 0.51)
  expect(half.length).toBe(26)
  const [lon = 0, lat = 0] = half.at(-1) ?? []
  expect(lon).toBeGreaterThan(way[24]?.[0] ?? 0)
  expect(lon).toBeLessThan(way[25]?.[0] ?? 0)
  expect(lat).toBeLessThan(way[24]?.[1] ?? 0)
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
  const way = between(from, to)
  const [x0, y0] = globe.project(...from)
  let before = -1
  for (let part = 0; part <= 1; part += 0.005) {
    const [x, y, z] = globe.project(...(soFar(way, part).at(-1) as LonLat))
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

const [LONDON, NAIROBI, DUBAI, ADDIS]: LonLat[] = [
  [-0.1, 51.5],
  [36.8, -1.3],
  [55.3, 25.2],
  [38.8, 9],
]

describe.each([
  ['a wide window', 1200, 800],
  ['a phone', 390, 800],
])('on %s', (_, width, height) => {
  it.each([
    ['London to Nairobi', LONDON, NAIROBI],
    ['London to Rome', LONDON, [12.5, 41.9]],
    ['Tokyo to Los Angeles', [139.7, 35.7], [-118.2, 34.1]],
  ] as [string, LonLat, LonLat][])('fills the window with %s', (_, from, to) => {
    const way = along([from, to])
    const globe = new Globe()
    globe.radius = fitting(way, width, height)
    globe.middle = [width / 2, height / 2]
    globe.centre = midst([from, to])
    const points = way.map((at) => globe.project(...at))
    const room = points.map(([x, y]) => Math.min(x, width - x, y, height - y))
    // All of it's there, and it goes right up to the room for words
    expect(Math.min(...room)).toBeGreaterThan(50)
    expect(Math.min(...room)).toBeLessThan(140)
    // While they fly, the world covers the window however far it is
    expect(sizeAt(0.5, [from, to], width, height)).toBeGreaterThanOrEqual(
      Math.hypot(width, height) / 2 - 0.001,
    )
  })

  it('goes closer for a shorter leg, without a jump', () => {
    const stops = [LONDON, DUBAI, ADDIS] as LonLat[]
    const sizes = Array.from({ length: 101 }, (_, i) => sizeAt(i / 100, stops, width, height))
    expect(sizes[0]).toBeCloseTo(sizeAt(0, stops.slice(0, 2), width, height))
    expect(sizes[100]).toBeCloseTo(sizeAt(1, stops.slice(1), width, height))
    expect(sizes[100]).toBeGreaterThan(sizes[0] as number)
    sizes.slice(1).forEach((size, i) => {
      expect(Math.abs(Math.log(size / (sizes[i] as number)))).toBeLessThan(0.1)
    })
  })
})
