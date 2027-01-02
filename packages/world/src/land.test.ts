import { placeFile, readSeeds, worldFile } from '@far-afield/world-data/read'
import type { Growth, MapSeed } from '@far-afield/world-data/types'
import { describe, expect, it } from 'vitest'
import {
  blocked,
  CLIFF,
  DEEP,
  depthAt,
  grow,
  type Land,
  seaTiles,
  TILE,
  underfoot,
  wetPast,
} from './land'
import { hashOf } from './random'
import { seasonOf } from './season'

const seeds = readSeeds()
const { landscapes } = worldFile(seeds)
const growthOf = ({ biome, growth }: MapSeed) =>
  (landscapes[biome]?.growthBefore?.[growth ?? ''] ?? landscapes[biome]?.growth) as Growth
const maps = seeds.places
  .filter((place) => place.released === 'yes')
  .flatMap((place) => {
    const file = placeFile(seeds, place.id ?? '')
    return file.open ? file.maps.map((map) => ({ ...map, plants: file.plants })) : []
  })
/** The maps as they were at the very start, which the first photos were taken on */
const first = seeds.places
  .filter((place) => place.released === 'yes')
  .flatMap((place) => {
    const file = placeFile(seeds, place.id ?? '')
    if (!file.open) return []
    const before = (file.before ?? []).filter(({ edition = 1 }) => edition === 1)
    const same = file.maps.filter(({ id }) => !before.some((map) => map.id === id))
    return [...before, ...same].map((map) => ({ ...map, plants: file.plants }))
  })
const lands = new Map(maps.map((map) => [map.id, grow(map, growthOf(map), map.plants)]))
const landOf = (map: MapSeed) => lands.get(map.id) as Land

/** Every tile someone can walk to from the middle. */
function reached(land: Land): Set<number> {
  const { size, solid, start } = land
  const seen = new Set([Math.trunc(start.y / 32) * size + Math.trunc(start.x / 32)])
  for (const tile of seen) {
    const x = tile % size
    for (const next of [
      tile - size,
      tile + size,
      x > 0 ? tile - 1 : -1,
      x < size - 1 ? tile + 1 : -1,
    ])
      if (next >= 0 && next < size * size && !solid[next]) seen.add(next)
  }
  return seen
}

it('knows how to grow every landscape that’s open', () => {
  expect(maps).toHaveLength(72)
  for (const map of maps) expect(growthOf(map), map.id).toBeDefined()
})

it('has colours for every season that each open map gets', () => {
  for (const { id, biome, at } of maps)
    for (let day = 1; day <= 365; day += 5) {
      const season = seasonOf(day, at[1])
      expect(Object.keys(landscapes[biome]?.colours[season] ?? {}), `${id} ${season}`).toContain(
        'g1',
      )
    }
})

it('grows the same map every time', () => {
  const print = (land: Land) =>
    hashOf([land.wet, land.path, land.solid, JSON.stringify(land.things)].join())
  const [one] = maps
  if (!one) throw new Error('No maps')
  expect(print(grow(one, growthOf(one), one.plants))).toBe(print(landOf(one)))
  // If this changes, everything in old photos would move. Put the old growth in an edition instead.
  const bare = (land: Land) => ({ ...land, things: land.things.map(({ plant, ...rest }) => rest) })
  expect(
    hashOf(first.map((map) => print(bare(grow(map, growthOf(map), map.plants)))).join()),
  ).toMatchInlineSnapshot(`525777914`)
})

describe('farmland', () => {
  const farms = maps.filter(({ edges }) => edges)
  it('has something round its fields wherever there are any', () => {
    expect(farms.map(({ id }) => id)).toEqual(
      maps.filter(({ biome }) => biome === 'farmland').map(({ id }) => id),
    )
  })

  it('has a gate into nearly every field, by a path or through the next', () => {
    for (const map of farms) {
      const land = landOf(map)
      const all = reached(land)
      const sown = [...(land.fields ?? [])].flatMap((crop, tile) =>
        crop && !land.solid[tile] ? [tile] : [],
      )
      expect(sown.length / land.size ** 2, map.id).toBeGreaterThan(0.2)
      expect(sown.filter((tile) => all.has(tile)).length / sown.length, map.id).toBeGreaterThan(0.9)
      expect(land.things.filter(({ kind }) => kind === 'gate').length, map.id).toBeGreaterThan(5)
    }
  })

  it('has an edge along most of each path, and no crops in between', () => {
    let [edged, all] = [0, 0]
    for (const map of farms) {
      const { size, path, solid, fields, wet, start } = landOf(map)
      for (let y = 6; y < size - 6; y++)
        for (let x = 6; x < size - 6; x++) {
          const tile = y * size + x
          if (!path[tile]) continue
          for (const next of [1, -1, size, -size]) expect(fields?.[tile + next]).toBe(0)
          // Where the path goes straight on, look to each side of it
          const across =
            path[tile + 1] && path[tile - 1] && !path[tile + size] && !path[tile - size]
          if (!across || Math.hypot(x * TILE - start.x, y * TILE - start.y) < 300) continue
          for (const by of [-2, 2]) {
            if ((wet[(y + by) * (size + 1) + x] ?? 0) > -20) continue
            all++
            edged += solid[tile + by * size] ?? 0
          }
        }
    }
    expect(edged / all).toBeGreaterThan(0.6)
  })
})

it('stands cliffs over the sea, which nobody walks off, with coves between them', () => {
  for (const id of ['GB-ENG-10', 'GB-ENG-16']) {
    const land = landOf(maps.find((map) => map.id === id) as MapSeed)
    const { cliff, size, solid, path } = land
    const all = reached(land)
    const face = [...(cliff ?? [])].filter((near) => near > CLIFF).length
    expect(face, id).toBeGreaterThan(40)
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const tile = y * size + x
        if ((cliff?.[tile + y + 1] ?? 0) > CLIFF && !path[tile]) expect(solid[tile]).toBe(1)
      }
    const beach = [...seaTiles(land)].some(
      (wet, tile) => wet && [1, -1, 2, -2, size, -size].some((by) => all.has(tile + by)),
    )
    expect(beach, id).toBe(true)
  }
})

describe('every open map', () => {
  it('can be walked from the middle to every way out', () => {
    for (const map of maps) {
      const land = landOf(map)
      const all = reached(land)
      expect(land.ways, map.id).toHaveLength(map.nextTo.length)
      for (const way of land.ways)
        expect(all.has(way.y * land.size + way.x), `${map.id} to ${way.to}`).toBe(true)
    }
  })

  it('has plenty of room to walk about', () => {
    for (const map of maps) {
      const land = landOf(map)
      expect(reached(land).size / land.size ** 2, map.id).toBeGreaterThan(0.35)
    }
  })

  it('has sea along the right sides, and only there', () => {
    for (const map of maps) {
      const { size, wet } = landOf(map)
      const row = size + 1
      const edges = {
        N: (i: number) => i,
        S: (i: number) => size * row + i,
        W: (i: number) => i * row,
        E: (i: number) => i * row + size,
      }
      for (const [side, corner] of Object.entries(edges)) {
        // Leave out the ends, which belong to the next side round
        const middle = Array.from(
          { length: size >> 1 },
          (_, i) => wet[corner(i + (size >> 2))] ?? 0,
        )
        const wettest = middle.filter((depth) => depth > 0).length / middle.length
        if (map.sea.includes(side)) expect(wettest, `${map.id} ${side}`).toBe(1)
        else expect(wettest, `${map.id} ${side}`).toBe(0)
      }
    }
  })

  it('lets nobody off the edge except at a way out', () => {
    for (const map of maps) {
      const { size, solid, ways } = landOf(map)
      const doors = new Set(ways.map((way) => way.y * size + way.x))
      for (let i = 0; i < size; i++)
        for (const tile of [i, (size - 1) * size + i, i * size, i * size + size - 1])
          if (!doors.has(tile)) expect(solid[tile], `${map.id} ${tile}`).toBe(1)
    }
  })

  it('has shrubs to push through and trees to go round', () => {
    for (const map of maps) {
      const land = landOf(map)
      const middle = (n: number) => (Math.floor(n / TILE) + 0.5) * TILE
      for (const { kind, x, y, run } of land.things) {
        // A fence stands between tiles, and nobody's stopped by an open gate
        if (run) continue
        const [cx, cy] = [middle(x), middle(y)]
        const edge = Math.min(cx, cy, land.size * TILE - cx, land.size * TILE - cy) / TILE
        // The thick growth round the edge still keeps everyone in
        const through = kind === 'bush' && edge > 2
        expect(blocked(land, cx, cy), `${map.id} ${kind} ${x},${y}`).toBe(!through)
        if (through) expect(underfoot(land, cx, cy)).toBe('shrub')
      }
    }
  })

  it('has shallows to wade in, and deep water nobody can enter', () => {
    for (const map of maps) {
      const land = landOf(map)
      let wading = 0
      for (let y = 2; y < land.size - 2; y++)
        for (let x = 2; x < land.size - 2; x++) {
          const at = [(x + 0.5) * TILE, (y + 0.5) * TILE] as const
          // Bridges go over whatever's there
          if (land.path[y * land.size + x]) expect(underfoot(land, ...at)).toBeUndefined()
          else if (depthAt(land, ...at) > DEEP + 8) expect(blocked(land, ...at), map.id).toBe(true)
          else if (!blocked(land, ...at) && underfoot(land, ...at) === 'water') wading++
        }
      expect(wading, map.id).toBeGreaterThan(8)
    }
  })

  it('has nowhere to push through onto the very edge', () => {
    for (const map of maps) {
      const { size, soft } = landOf(map)
      for (let i = 0; i < size; i++)
        for (const tile of [i, (size - 1) * size + i, i * size, i * size + size - 1])
          expect(soft?.[tile], `${map.id} ${tile}`).toBe(0)
    }
  })
})

it('past the edge, sea goes on and everything else is the map again', () => {
  const size = 4
  const wet = new Int16Array(25).fill(-50)
  // Sea down the left, and a pond one corner in from the right
  for (let y = 0; y <= size; y++) wet[y * 5] = 80
  wet[2 * 5 + 3] = 20
  const at = (x: number, y: number) => wetPast({ size, wet }, x, y)
  expect([at(-1, 2), at(-3, 2)]).toEqual([80, 80])
  expect([at(5, 2), at(6, 2)]).toEqual([20, -50])
  expect(at(3, 2)).toBe(20)
})
