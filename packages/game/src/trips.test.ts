import { gameData } from '@far-afield/drawing/files'
import { readSeeds } from '@far-afield/world-data/read'
import { expect, test } from 'vitest'
import { guideTo } from './data.ts'
import { newSave } from './save.ts'
import { drawnFrom, newTrips, travelled } from './trips.ts'
import { journeyTo } from './ways.ts'

const guide = guideTo(gameData(readSeeds()))
const { world } = guide
const [LONDON, EDINBURGH, NAIROBI, MOMBASA] = ['GB-ENG-T1', 'GB-SCT-T1', 'KE-T1', 'KE-T2'] as const

test('a line is kept once, however often anyone goes back and forth', () => {
  const trips = newTrips(LONDON)
  for (let i = 0; i < 200; i++) travelled(trips, i % 2 ? LONDON : NAIROBI, 'flight')
  expect(trips).toEqual({ dots: [LONDON, NAIROBI], lines: [[0, 1, 'a']], last: LONDON })
})

test('a line takes the colour of the way they last went', () => {
  const trips = newTrips(LONDON)
  travelled(trips, EDINBURGH, 'flight')
  travelled(trips, LONDON, 'train')
  expect(trips.lines).toEqual([[0, 1, 'l']])
})

test('coming back to the town they walked out of draws nothing', () => {
  const trips = newTrips(LONDON)
  travelled(trips, LONDON, 'walk')
  expect(trips.lines).toEqual([])
})

test('a trip out to sea is a line there, and coming back adds nothing', () => {
  const trips = newTrips(LONDON)
  travelled(trips, 'SEA-01', 'boat')
  travelled(trips, LONDON, 'port')
  const { lines, dots } = drawnFrom(world, trips, [LONDON])
  expect(lines).toMatchObject([{ by: 's', dotted: false, to: { name: 'Thames Estuary' } }])
  expect(dots).toHaveLength(2)
})

test('a line is dotted until they stop at both ends of it', () => {
  const trips = newTrips(LONDON)
  travelled(trips, NAIROBI, 'flight')
  travelled(trips, MOMBASA, 'flight')
  const dotted = (towns: string[]) => drawnFrom(world, trips, towns).lines.map((l) => l.dotted)
  expect(dotted([LONDON, MOMBASA])).toEqual([true, true])
  expect(dotted([LONDON, MOMBASA, NAIROBI])).toEqual([false, false])
})

test('somewhere that has left the seeds is skipped', () => {
  const trips = newTrips(LONDON)
  travelled(trips, 'ZZ-T9', 'flight')
  travelled(trips, NAIROBI, 'flight')
  expect(drawnFrom(world, trips, [LONDON, NAIROBI]).lines).toEqual([])
})

test('going everywhere takes little room', () => {
  const trips = newTrips(LONDON)
  for (const { from, to, kind } of world.routes) {
    trips.last = from
    travelled(trips, to, kind)
  }
  for (const { id, town } of world.seas) {
    trips.last = town
    travelled(trips, id, 'boat')
  }
  expect(JSON.stringify(trips).length).toBeLessThan(700)
  expect(newSave({}, LONDON, 0, guide.start).trips).toEqual(newTrips(LONDON))
})

test('a flight goes by way of wherever it lands, whichever way they go', () => {
  const seeds = readSeeds()
  const stop = (n: string, town: string) => ({ route: 'fly-london-nairobi', n, town })
  // Written out of order, in countries that aren’t open
  seeds.routeStops = [stop('2', 'ET-T1'), stop('1', 'AE-T1')]
  const made = guideTo(gameData(seeds))
  const names = (stops: { name: string }[] = []) => stops.map(({ name }) => name)
  const via = (from: string, to: string) =>
    names(made.routesFrom(from).find((route) => route.to.id === to)?.via)
  expect(via(LONDON, NAIROBI)).toEqual(['Abu Dhabi', 'Addis Ababa'])
  expect(via(NAIROBI, LONDON)).toEqual(['Addis Ababa', 'Abu Dhabi'])
  expect(via(LONDON, EDINBURGH)).toEqual([])

  // It can change on the way, and goes back the way it came
  seeds.routeStops = [{ ...stop('1', 'ET-T1'), onward: 'road' }]
  const mixed = guideTo(gameData(seeds))
  expect(journeyTo(mixed, LONDON, NAIROBI, 'flight')?.by).toEqual(['flight', 'road'])
  const back = journeyTo(mixed, NAIROBI, LONDON, 'flight')
  expect(back?.by).toEqual(['road', 'flight'])
  expect(names(back?.places)).toEqual(['Nairobi', 'Addis Ababa', 'London'])

  // It's still one flight, and the line on the world map goes the same way
  const trips = newTrips(NAIROBI)
  travelled(trips, LONDON, 'flight')
  expect(trips.dots).toEqual([NAIROBI, LONDON])
  const [line] = drawnFrom(made.world, trips, [LONDON, NAIROBI]).lines
  expect(names(line?.via)).toEqual(['Addis Ababa', 'Abu Dhabi'])
})

test('any way from one zone to another is on the map, in and out of towns too', () => {
  const by = (from: string, to: string, way: string) => {
    const journey = journeyTo(guide, from, to, way)
    return journey && [...new Set(journey.by)]
  }
  const sea = guide.seasFrom(MOMBASA)[0]?.id ?? ''
  expect(by(LONDON, NAIROBI, 'flight')).toEqual(['flight'])
  expect(by(LONDON, EDINBURGH, 'flight')).toEqual(['flight'])
  expect(by(LONDON, EDINBURGH, 'train')).toEqual(['train'])
  expect(by(LONDON, EDINBURGH, 'bus')).toEqual(['road'])
  expect(by('GB-ENG-07', 'GB-ENG-11', 'walk')).toEqual(['walk'])
  expect(by(MOMBASA, sea, 'boat')).toEqual(['ferry'])
  expect(by(sea, MOMBASA, 'port')).toEqual(['ferry'])
  const weald = guide.towns.get(LONDON)?.map ?? ''
  expect(by(LONDON, weald, 'walk')).toEqual(['walk'])
  expect(by(weald, LONDON, 'walk')).toEqual(['walk'])
  expect(by(LONDON, LONDON, 'walk')).toBeUndefined()
  // No two open countries meet yet
  expect(by(NAIROBI, EDINBURGH, 'bus')).toEqual(['road'])
  expect(by(NAIROBI, EDINBURGH, 'walk')).toEqual(['walk'])
})

test('there’s a picture of every way to travel', () => {
  for (const way of ['flight', 'train', 'road', 'ferry'] as const)
    expect(world.pictures[world.vehicles?.[way]?.picture ?? '']?.length, way).toBeGreaterThan(3)
})

test('a ferry has its own price, its own line and its own map', () => {
  const seeds = readSeeds()
  const ferry = (from: string, to: string) => ({ id: `${from}-${to}`, from, to, kind: 'ferry' })
  // Made up, because no real one goes between two open towns yet
  seeds.routes.push(ferry(LONDON, MOMBASA), ferry(EDINBURGH, 'GB-SCT-T2'))
  seeds.routeStops = [{ route: `${LONDON}-${MOMBASA}`, n: '1', town: 'DZ-T1', onward: '' }]
  const made = guideTo(gameData(seeds))
  const price = (from: string) => made.routesFrom(from).find(({ kind }) => kind === 'ferry')?.price
  expect(price(LONDON)).toBe(made.world.prices['ferry-abroad'])
  expect(price(EDINBURGH)).toBe(made.world.prices.ferry)
  expect(journeyTo(made, LONDON, MOMBASA, 'ferry')?.by).toEqual(['ferry', 'ferry'])
  // One that only turns on the way has no name there
  seeds.routeStops = [{ route: `${LONDON}-${MOMBASA}`, n: '1', town: '', lon: '-10', lat: '45' }]
  const round = journeyTo(guideTo(gameData(seeds)), LONDON, MOMBASA, 'ferry')
  expect(round?.places[1]).toEqual({ name: '', at: [-10, 45] })
  expect(journeyTo(made, EDINBURGH, 'GB-SCT-T2', 'ferry')?.by).toEqual(['ferry'])

  const trips = newTrips(LONDON)
  travelled(trips, MOMBASA, 'ferry')
  const [line] = drawnFrom(made.world, trips, [LONDON, MOMBASA]).lines
  expect(line).toMatchObject({ by: 's', via: [{ name: 'Algiers' }] })
})

test('every ferry goes from one harbour to another', () => {
  const harbour = (id: string) =>
    world.plans[guide.towns.get(id)?.plan ?? '']?.buildings.some(([each]) => each === 'harbour')
  expect(harbour(LONDON)).toBe(true)
  for (const { from, to, kind } of world.routes)
    if (kind === 'ferry')
      expect([harbour(from), harbour(to)], `${from} to ${to}`).toEqual([true, true])
})
