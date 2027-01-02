import { paletteFor } from '@far-afield/drawing/palette'
import type { Palette } from '@far-afield/drawing/pen'
import { shade } from '@far-afield/drawing/pen'
import { seasonOf } from '@far-afield/world/season'
import type { Growth, LonLat } from '@far-afield/world-data/types'
import type { Context } from './context.ts'
import { contains, type Shape, shapesIn } from './shapes.ts'

/** What kind of land somewhere is, in the colours it has at this time of year */
export type Kind = { biome: string; grounds: string[]; palette: Palette; growth?: Growth }
/** The lie of the land: every shape on the map, and what's anywhere on it */
export type Lie = ReturnType<typeof lieOf>

/** The land as it is on a day of the year. Countries that are on the device are known map by map. */
export function lieOf({ guide, outlines }: Pick<Context, 'guide' | 'outlines'>, day: number) {
  const { world } = guide
  const here = outlines()
  const close = Object.values(here.places).flatMap(({ outline }) => shapesIn(outline))
  const shapes: Shape[] = [...close, ...shapesIn(here.world).filter(({ id }) => !here.places[id])]
  const spots = Object.entries(world.spots ?? {})
  const kinds = new Map<string, Kind>()

  /** The landscape of the closest map to somewhere, for land that isn't on the device */
  const nearest = ([lon, lat]: LonLat): string => {
    let [best, found] = [Infinity, 'grassland']
    for (const [biome, points] of spots)
      for (let i = 0; i < points.length; i += 2) {
        const far = ((points[i] as number) - lon) ** 2 + ((points[i + 1] as number) - lat) ** 2
        if (far < best) [best, found] = [far, biome]
      }
    return found
  }

  const kindOf = (biome: string, lat: number): Kind => {
    const season = seasonOf(day, lat)
    // Snow on the ground is up to the weather
    const painted = season === 'snow' ? 'winter' : season
    const key = `${biome}/${painted}`
    const known = kinds.get(key)
    if (known) return known
    const landscape = world.landscapes[biome]
    const palette = landscape ? paletteFor(landscape, painted) : {}
    const plain = world.biomes.find(({ id }) => id === biome)?.colour ?? '#9fbf66'
    const { g1 = shade(plain, 0.15), g2 = plain, g3 = shade(plain, -0.1) } = palette
    const growth = landscape?.growth
    const kind = { biome, grounds: [g2, g1, g3], palette, ...(growth && { growth }) }
    kinds.set(key, kind)
    return kind
  }

  return {
    shapes,
    towns: world.towns.map(({ at }) => at),
    roofs: Object.values(world.townLooks).map(({ roof }) => roof),
    sea: paletteFor(world.landscapes.inshore ?? { colours: {} }, 'summer'),
    /** What the land is like somewhere, or nothing if it's the sea */
    at(at: LonLat): Kind | undefined {
      const shape = shapes.find((each) => contains(each, at))
      return shape && kindOf(guide.maps.get(shape.id)?.biome ?? nearest(at), at[1])
    },
    /** What most of a shape is like */
    of: ({ id, bounds: [west, south, east, north] }: Shape): Kind => {
      const at: LonLat = [(west + east) / 2, (south + north) / 2]
      return kindOf(guide.maps.get(id)?.biome ?? nearest(at), at[1])
    },
  }
}
