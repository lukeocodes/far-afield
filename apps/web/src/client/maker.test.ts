import { gameData } from '@far-afield/drawing/files'
import { startersIn } from '@far-afield/game/clothes'
import { guideTo, landAt, type Where, whereIs } from '@far-afield/game/data'
import { readSeeds } from '@far-afield/world-data/read'
import { describe, expect, it } from 'vitest'
import { clearing } from './backdrop.ts'
import { surprise } from './maker.ts'

describe('making a character', () => {
  it('only surprises people with what anyone can have', () => {
    const { world, wardrobe } = guideTo(gameData(readSeeds()))
    const { piecesIn, looksFrom } = wardrobe
    const starters = startersIn(world.kit)
    expect(starters).toHaveLength(4)
    const pieces = starters.flatMap(({ wear }) => piecesIn(wear))
    const glasses = piecesIn({ glasses: 'glasses' })
    for (let i = 0; i < 200; i++) {
      const looks = surprise(world.people, starters)
      const kept = looksFrom(looks, [...pieces, ...glasses])
      for (const [part, id] of Object.entries(looks))
        expect(kept[part]?.split(' ').sort()).toEqual(id.split(' ').sort())
    }
  })

  it('stands them somewhere dry, with nothing in front of them', () => {
    const guide = guideTo(gameData(readSeeds()))
    const land = landAt(guide, whereIs(guide, guide.view('maker').map) as Where)
    const { x, y } = clearing(land)
    const over = land.things.filter(
      (each) => Math.abs(each.x - x) < 40 && each.y > y && each.y < y + 60,
    )
    expect(over).toEqual([])
  })
})
