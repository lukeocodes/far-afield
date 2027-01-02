import type { Season } from '@far-afield/world/season'
import { readSeeds } from '@far-afield/world-data/read'
import { expect, it } from 'vitest'
import { gameData } from './files.ts'
import { paletteFor, snowyFor } from './palette.ts'

const { landscapes, scenery, towns, townLooks } = gameData(readSeeds()).world
const SEASONS: Season[] = ['dry', 'rains', 'spring', 'summer', 'autumn', 'winter', 'snow']
/** Those with a season have been painted. The rest are for places that aren't open yet */
const painted = Object.entries(landscapes).filter(
  ([, { colours }]) => colours.all?.g1 || Object.keys(colours).length > 1,
)

it('gives every landscape its streets, bridges, signs and deep water, in every season', () => {
  expect(painted.length).toBeGreaterThan(towns.length)
  for (const [id, landscape] of painted)
    for (const season of SEASONS) {
      const palette = paletteFor(landscape, season)
      for (const part of [
        'g1',
        'water',
        'deep',
        'pave',
        'paveL',
        'paveS',
        'plank',
        'plankS',
        'sign',
        'ivory',
        'bark',
        'barkS',
      ])
        expect(palette[part], `${id} ${season} ${part}`).toMatch(/^#[0-9a-f]{6}$/)
    }
})

it('gives every landscape the colours of rocks and signposts', () => {
  const named = Object.values(scenery).flatMap(({ looks }) =>
    looks
      .flat()
      .flatMap((each) =>
        'stroke' in each ? [each.stroke] : 'body' in each ? [each.fill, each.shade] : [each.fill],
      ),
  )
  expect(named).toContain('rock')
  for (const [id, landscape] of painted)
    for (const season of SEASONS)
      for (const part of named)
        expect(paletteFor(landscape, season)[part], `${id} ${season} ${part}`).toMatch(
          /^#[0-9a-f]{6}$/,
        )
})

it('turns streets white under deep snow, and leaves water alone', () => {
  for (const [id, landscape] of painted) {
    const palette = paletteFor(landscape, 'winter')
    const snowy = snowyFor(landscape, palette, 1)
    expect(snowy.pave, id).toBe(landscape.colours.snow?.pave ?? palette.paveW)
    expect(snowy.water, id).toBe(palette.water)
  }
})

it('gives every town a fence that’s ready to draw', () => {
  for (const [id, { fence }] of Object.entries(townLooks))
    expect(fence.kind === 'stones' ? fence.stones.length : fence.rails.length, id).toBeGreaterThan(
      0,
    )
})
