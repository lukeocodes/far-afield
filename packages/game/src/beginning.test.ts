import { gameData } from '@far-afield/drawing/files'
import { momentAt } from '@far-afield/world/clock'
import { blocked } from '@far-afield/world/land'
import { landmarkSize } from '@far-afield/world/town'
import { readSeeds } from '@far-afield/world-data/read'
import { describe, expect, it } from 'vitest'
import { beginsAt } from './beginning.ts'
import { isOver } from './cover.ts'
import { guideTo, landAt, type Where, whereIs } from './data.ts'
import { createPlay } from './play.ts'
import { canReach } from './spots.ts'

const data = gameData(readSeeds())
const guide = guideTo(data)
const play = createPlay(data)
const NOW = Date.UTC(2027, 0, 2, 12)
const landOf = (town: string) => landAt(guide, whereIs(guide, town) as Where)

describe('beginning a game', () => {
  it.each(guide.starts.map(({ town }) => [town.name, town.id]))(
    'stands them by the landmark in %s, with room to walk off',
    (_, town) => {
      const land = landOf(town)
      const { x, y } = beginsAt(land)
      const famous = land.things.find(({ landmark }) => landmark)
      const [, half] = landmarkSize(famous)
      expect(Math.abs(x - (famous?.x ?? NaN))).toBeLessThan(half + 60)
      expect(Math.abs(y - (famous?.y ?? NaN))).toBeLessThan(90)
      expect(blocked(land, x, y)).toBe(false)
      expect(canReach(land, x, y)).toBe(true)
      expect(land.things.some((each) => isOver(each, { x, y }))).toBe(false)
      expect(play.begin({ town }, 'sam', NOW).spot).toEqual([x, y, NOW])
    },
  )

  const town = guide.starts[0]?.town.id ?? ''
  const { at } = whereIs(guide, town) as Where
  const hourOf = (waited: number) => momentAt(NOW, waited, guide.world.minutesPerGameDay, at).hour
  const began = play.begin({ town }, 'sam', NOW).waited

  it('begins on a bright morning', () => {
    expect(hourOf(began)).toBeCloseTo(9, 1)
  })

  it('carries on with the day they’ve been watching', () => {
    for (const hours of [0, 2, 6.5])
      expect(play.begin({ town, waited: began + hours }, 'sam', NOW).waited).toBe(began + hours)
  })

  it('goes on to the next morning if it’s late, and never back', () => {
    const { waited } = play.begin({ town, waited: began + 9 }, 'sam', NOW)
    expect(waited).toBeCloseTo(began + 24, 1)
    for (const waited of [-1, 1000, Number.NaN, 'noon'])
      expect(play.begin({ town, waited }, 'sam', NOW).waited).toBe(began)
  })
})
