import { gameData } from '@far-afield/drawing/files'
import { guideTo } from '@far-afield/game/data'
import { journeyTo } from '@far-afield/game/ways'
import { placeFile, readSeeds } from '@far-afield/world-data/read'
import { expect, it } from 'vitest'
import { legsOf, pointAt } from './legs'
import { overLand } from './overland'
import { fromFlat } from './projection'
import { contains, shapesOf } from './shapes'

const seeds = readSeeds()
const guide = guideTo(gameData(seeds))
const shapes = ['GB', 'KE'].flatMap((id) => shapesOf(placeFile(seeds, id).outline))

// Some cross a sea loch, as there’s no data for where its bridges are
it('walks from one map to the next over the border between them', () => {
  for (const { id, nextTo } of [...guide.maps.values()].slice(0, 60))
    for (const { to } of nextTo) {
      const journey = journeyTo(guide, id, to, 'walk')
      if (!journey) throw new Error(`There's no way from ${id} to ${to}`)
      const legs = legsOf(overLand(journey, shapes))
      expect(legs).toHaveLength(1)
      const [leg] = legs
      const on = Array.from({ length: 41 }, (_, i) => {
        const at = fromFlat(pointAt(leg as (typeof legs)[0], i / 40))
        return shapes.some((shape) => contains(shape, at))
      })
      expect(on.filter(Boolean).length, `${id} to ${to}`).toBeGreaterThan(20)
    }
})

it('keeps a drive on the land, and only names where it stops', () => {
  const journey = journeyTo(guide, 'GB-ENG-T1', 'GB-WLS-T1', 'bus')
  if (!journey) throw new Error('There’s no drive to Cardiff')
  const way = overLand(journey, shapes)
  expect(way.by).toHaveLength(way.places.length - 1)
  expect(way.places.filter(({ name }) => name)).toHaveLength(2)
  const on = way.places.filter(({ at }) => shapes.some((shape) => contains(shape, at)))
  expect(on.length / way.places.length).toBeGreaterThan(0.8)
})
