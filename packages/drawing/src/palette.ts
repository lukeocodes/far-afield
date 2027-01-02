import type { Season } from '@far-afield/world/season'
import type { Palette } from './pen.ts'
import { mix } from './plants.ts'

/** Somewhere's colours in each season, and in `all` of them */
type Coloured = { colours: Record<string, Palette> }

/** A landscape's colours in a season. If it never has that one, it's in its first. */
export function paletteFor({ colours }: Coloured, season: Season): Palette {
  const { all, ...seasons } = colours
  const palette: Palette = { ...all, ...(seasons[season] ?? Object.values(seasons)[0]) }
  // Darker where it's too deep to wade
  return { ...palette, deep: palette.deep ?? mix(palette.water ?? '', palette.deepest ?? '', 0.3) }
}

/** The ground with some snow on it, from 0 to 1. Water doesn't freeze. */
export function snowyFor({ colours }: Coloured, palette: Palette, deep: number): Palette {
  const white = colours.snow ?? {}
  const snowy: Palette = { ...palette }
  for (const [name, colour] of Object.entries(palette)) {
    if (name.startsWith('water') || name === 'deep') continue
    const to = white[name] ?? (name.startsWith('pave') ? palette.paveW : undefined)
    if (to) snowy[name] = mix(colour, to, deep)
  }
  return snowy
}
