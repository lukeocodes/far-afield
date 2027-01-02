import type { Journey } from '@far-afield/game/ways'
import type { LonLat } from '@far-afield/world-data/types'
import { describe, expect, it } from 'vitest'
import { facing, fitting, legsOf, shownAt, sizeAt, whereAt } from './legs'
import { along, Globe, midst } from './projection'

const trip = (stops: LonLat[], by: Journey['by'] = ['flight']): Journey => ({
  places: stops.map((at, i) => ({ name: `Town ${i}`, at })),
  by,
})
const [LONDON, NAIROBI, DUBAI, ADDIS] = [
  [-0.1, 51.5],
  [36.8, -1.3],
  [55.3, 25.2],
  [38.8, 9],
] as [LonLat, LonLat, LonLat, LonLat]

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
    expect(sizeAt(legsOf(trip([from, to])), 0.5, width, height)).toBeGreaterThanOrEqual(
      Math.hypot(width, height) / 2 - 0.001,
    )
  })

  it('comes closer for a walk out of town, so its two ends are apart', () => {
    const [belfast, lough] = [[-5.928, 54.594] as LonLat, [-5.96, 54.54] as LonLat]
    const globe = new Globe()
    globe.radius = fitting(along([belfast, lough]), 390, 780)
    globe.centre = midst([belfast, lough])
    const [[ax, ay], [bx, by]] = [globe.project(...belfast), globe.project(...lough)]
    expect(Math.hypot(ax - bx, ay - by)).toBeCloseTo(130, 0)
  })

  it('goes closer for a shorter leg, without a jump', () => {
    const legs = legsOf(trip([LONDON, DUBAI, ADDIS], ['flight', 'road']))
    const sizes = Array.from({ length: 101 }, (_, i) => sizeAt(legs, i / 100, width, height))
    expect(sizes[100]).toBeGreaterThan(sizes[0] as number)
    sizes.slice(1).forEach((size, i) => {
      expect(Math.abs(Math.log(size / (sizes[i] as number)))).toBeLessThan(0.1)
    })
  })
})

it('gives a short leg long enough to see, and goes through every stop', () => {
  // A flight, then a short drive over a border
  const legs = legsOf(trip([LONDON, NAIROBI, [36.8, -2.5]], ['flight', 'road']))
  expect(legs.map(({ by }) => by)).toEqual(['flight', 'road'])
  const [flight, drive] = legs
  expect(drive?.ends).toBe(1)
  expect((drive?.ends ?? 0) - (drive?.begins ?? 0)).toBeGreaterThan(0.2)
  expect(drive?.begins).toBe(flight?.ends)
  const at = (part: number) => whereAt(legs, part).come.at(-1)
  expect(at(0)?.[1]).toBeCloseTo(51.5)
  expect(at(drive?.begins ?? 0)?.[1]).toBeCloseTo(-1.3)
  expect(at(1)?.[1]).toBeCloseTo(-2.5)
  expect(whereAt(legs, 0.1).leg.by).toBe('flight')
  expect(whereAt(legs, 0.99).leg.by).toBe('road')
})

it('swaps one vehicle for the next where they change, and not where they don’t', () => {
  const swap = legsOf(trip([LONDON, NAIROBI, ADDIS], ['flight', 'ferry']))
  const at = swap[1]?.begins ?? 0
  expect(shownAt(swap, at)).toBe(0)
  expect(shownAt(swap, at + 0.02)).toBeGreaterThan(0)
  expect([shownAt(swap, 0), shownAt(swap, 1)]).toEqual([1, 1])
  const same = legsOf(trip([LONDON, NAIROBI, ADDIS], ['flight', 'flight']))
  expect(shownAt(same, same[1]?.begins ?? 0)).toBe(1)
})

it('turns at a place with no name, without stopping there', () => {
  const journey = trip([LONDON, DUBAI, ADDIS], ['ferry', 'ferry'])
  journey.places = journey.places.map((place, i) => (i === 1 ? { ...place, name: '' } : place))
  const legs = legsOf(journey)
  expect(legs).toMatchObject([{ to: 'Town 2', by: 'ferry', begins: 0, ends: 1 }])
  const way = legs[0]?.way ?? []
  const turn = way.findIndex(([lon, lat]) => Math.hypot(lon - 55.3, lat - 25.2) < 0.001)
  expect(turn).toBeGreaterThan(0)
  // It faces east until it turns, and then west
  const east = (part: number) => {
    const [back, ahead] = facing(way, whereAt(legs, part).come)
    return ahead[0] > back[0]
  }
  expect([east(0), east(0.5), east(0.9), east(1)]).toEqual([true, true, false, false])
})
