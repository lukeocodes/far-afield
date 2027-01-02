import type { Journey } from '@far-afield/game/ways'
import type { LonLat } from '@far-afield/world-data/types'
import { expect, it } from 'vitest'
import { closeAt, comeAlong, feetFor, headingAt, legsOf, pointAt, shownAt, whereAt } from './legs'
import { fromFlat } from './projection'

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
const placeAt = (legs: ReturnType<typeof legsOf>, part: number) => {
  const { leg, come } = whereAt(legs, part)
  return fromFlat(pointAt(leg, come))
}

it('looks from between two heights, and from higher up for a longer leg', () => {
  const limits = [
    ['flight', true, 10_000, 20_000],
    ['flight', false, 5000, 10_000],
    ['ferry', false, 2500, 5000],
    ['train', false, 1000, 2500],
    ['road', false, 1000, 2500],
    ['walk', false, 500, 1000],
  ] as const
  for (const [by, isAbroad, low, high] of limits) {
    const feet = [0, 20, 60, 100, 20_000].map((km) => feetFor(by, km, isAbroad))
    expect([feet[0], feet.at(-1)]).toEqual([low, high])
    expect(feet).toEqual(feet.toSorted((a, b) => a - b))
  }
  // Only a flight is any higher for going abroad
  expect(feetFor('road', 200, true)).toBe(feetFor('road', 200))
})

it('gives a short leg long enough to see, and goes through every stop', () => {
  // A flight, then a short drive over a border
  const legs = legsOf(trip([LONDON, NAIROBI, [36.8, -2.5]], ['flight', 'road']))
  expect(legs.map(({ by }) => by)).toEqual(['flight', 'road'])
  const [flight, drive] = legs
  expect(drive?.ends).toBe(1)
  expect(drive?.lasts).toBeGreaterThan(2000)
  expect(drive?.begins).toBe(flight?.ends)
  expect(placeAt(legs, 0)[1]).toBeCloseTo(51.5)
  expect(placeAt(legs, drive?.begins ?? 0)[1]).toBeCloseTo(-1.3)
  expect(placeAt(legs, 1)[1]).toBeCloseTo(-2.5)
  expect(whereAt(legs, 0.1).leg.by).toBe('flight')
  expect(whereAt(legs, 0.99).leg.by).toBe('road')
})

it('never takes long, however many legs there are', () => {
  const legs = legsOf(trip([LONDON, NAIROBI, DUBAI, ADDIS, LONDON], Array(4).fill('flight')))
  expect(legs.reduce((sum, { lasts }) => sum + lasts, 0)).toBeLessThanOrEqual(11_001)
})

it('goes closer for a lower leg, without a jump', () => {
  const legs = legsOf({ ...trip([LONDON, DUBAI, [55, 25]], ['flight', 'road']), abroad: true })
  const sizes = Array.from({ length: 201 }, (_, i) => closeAt(legs, i / 200))
  expect(sizes[200]).toBeGreaterThan((sizes[0] as number) * 4)
  sizes.slice(1).forEach((size, i) => {
    expect(Math.abs(Math.log(size / (sizes[i] as number)))).toBeLessThan(0.3)
  })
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
  const leg = legs[0] as (typeof legs)[0]
  // It faces east until it turns, and then west
  const east = (part: number) => headingAt(leg, part)[0] > 0
  expect([east(0), east(0.5), east(0.9), east(1)]).toEqual([true, true, false, false])
  expect(comeAlong(leg, 0.5).at(-1)).toEqual(pointAt(leg, 0.5))
})

it('goes the short way over the edge of the map', () => {
  const [leg] = legsOf(
    trip(
      [
        [179, 50],
        [-179, 51],
      ],
      ['ferry'],
    ),
  )
  expect(leg?.line.at(-1)?.[0]).toBeCloseTo(181)
})
