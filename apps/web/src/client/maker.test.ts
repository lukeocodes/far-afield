import { gameData } from '@far-afield/drawing/files'
import { startersIn } from '@far-afield/game/clothes'
import { guideTo } from '@far-afield/game/data'
import { readSeeds } from '@far-afield/world-data/read'
import { describe, expect, it } from 'vitest'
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
})
