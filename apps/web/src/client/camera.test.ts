import { gameData } from '@far-afield/drawing/files'
import { beginsAt } from '@far-afield/game/beginning'
import { guideTo, landAt, type Where, whereIs } from '@far-afield/game/data'
import { landmarkSize } from '@far-afield/world/town'
import { readSeeds } from '@far-afield/world-data/read'
import { describe, expect, it } from 'vitest'
import { between, closeView, gameView, townView } from './camera.ts'

const guide = guideTo(gameData(readSeeds()))
const SCREENS = [
  { name: 'a phone', width: 390, height: 844, top: 67, right: 0, bottom: 392, left: 0 },
  {
    name: 'a phone on its side',
    width: 844,
    height: 390,
    top: 67,
    right: 0,
    bottom: 16,
    left: 506,
  },
  { name: 'a computer', width: 1280, height: 800, top: 67, right: 0, bottom: 48, left: 624 },
  { name: 'a big screen', width: 2560, height: 1300, top: 67, right: 0, bottom: 168, left: 0 },
]
const WHOLE = { up: 62, tall: 162, across: 68 }

describe.each(SCREENS)('the camera on $name', ({ width, height, ...edges }) => {
  const size = { width, height }
  it.each(guide.starts.map(({ town }) => [town.name, town.id]))(
    'shows the landmark in %s with them beside it, clear of the panels',
    (_, id) => {
      const land = landAt(guide, whereIs(guide, id) as Where)
      const me = beginsAt(land)
      const view = townView(land, me, size, edges)
      const k = width / view.wide
      const famous = land.things.find(({ landmark }) => landmark) ?? me
      const [high, half] = landmarkSize(land.things.find(({ landmark }) => landmark))
      const [x, y] = [(each: number) => (each - view.x) * k, (each: number) => (each - view.y) * k]
      expect(x(famous.x - half)).toBeGreaterThanOrEqual(edges.left)
      expect(x(famous.x + half)).toBeLessThanOrEqual(width - edges.right)
      expect(y(famous.y - high)).toBeGreaterThanOrEqual(edges.top)
      expect(y(me.y)).toBeLessThanOrEqual(height - edges.bottom)
      // Going in to play always gets closer
      expect(view.wide).toBeGreaterThan(gameView(land, me, size).wide * 1.2)
    },
  )

  it('is never so close that they fill a big screen', () => {
    const me = { x: 1000, y: 1000 }
    const view = closeView(me, WHOLE, size, edges)
    // Someone's about 125 units high, drawn on the map at 0.62
    const high = 125 * 0.62 * (width / view.wide)
    expect(high).toBeLessThan(320)
    expect(high).toBeGreaterThan(120)
    const middle = ((me.x - view.x) * width) / view.wide
    expect(middle).toBeCloseTo((edges.left + width - edges.right) / 2)
  })
})

describe('moving the camera', () => {
  const far = { x: 100, y: 50, wide: 1600, tall: 800 }
  const near = { x: 700, y: 400, wide: 200, tall: 100 }
  it('begins and ends where it should', () => {
    for (const [part, view] of [
      [0, far],
      [1, near],
    ] as const)
      for (const edge of ['x', 'y', 'wide', 'tall'] as const)
        expect(between(far, near, part)[edge]).toBeCloseTo(view[edge])
  })

  it('goes straight in, so that whatever it’s going to never leaves the screen', () => {
    let last = far.wide
    for (let part = 0.1; part <= 1; part += 0.1) {
      const view = between(far, near, part)
      expect(view.wide).toBeLessThanOrEqual(last)
      last = view.wide
      expect(view.x).toBeLessThanOrEqual(near.x + 0.001)
      expect(view.x + view.wide).toBeGreaterThanOrEqual(near.x + near.wide - 0.001)
    }
  })

  it('goes across when it isn’t getting any closer', () => {
    const beside = { ...far, x: 300 }
    expect(between(far, beside, 0.5).x).toBeCloseTo(200)
  })
})
