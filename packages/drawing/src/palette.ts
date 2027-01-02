import type { Season } from '@far-afield/world/season'
import type { Palette } from './pen.ts'
import { mix } from './plants.ts'

/** Things that look the same everywhere */
const ALWAYS: Palette = {
  barkS: '#4a3a38',
  ink: '#241f2b',
  ivory: '#f6eedb',
  sign: '#2f7a68',
  pack: '#2f7a68',
  packS: '#215648',
  shirt: '#e8553b',
  shirtS: '#bb3a2b',
  trou: '#46586b',
  trouS: '#33414f',
  skin: '#8d5a3c',
  hat: '#f3e2b8',
  lens: '#1f7f9e',
  plank: '#a27a52',
  plankS: '#6f5138',
  pave: '#d9c9ae',
  paveL: '#e3d6be',
  paveS: '#b7a589',
}

/** Somewhere's colours in each season, and in `all` of them */
type Coloured = { colours: Record<string, Palette> }

/** A landscape's colours in a season. If it never has that one, it's in its first. */
export function paletteFor({ colours }: Coloured, season: Season): Palette {
  const { all, ...seasons } = colours
  const palette = { ...ALWAYS, ...all, ...(seasons[season] ?? Object.values(seasons)[0]) }
  // Darker where it's too deep to wade
  return { ...palette, deep: palette.deep ?? mix(palette.water ?? '#5f9fb8', '#1d4a63', 0.3) }
}

/** The ground with some snow on it, from 0 to 1. Water doesn't freeze. */
export function snowyFor({ colours }: Coloured, palette: Palette, deep: number): Palette {
  const white = colours.snow ?? {}
  const snowy: Palette = { ...palette }
  for (const [name, colour] of Object.entries(palette)) {
    if (name.startsWith('water') || name === 'deep') continue
    const to = white[name] ?? (name.startsWith('pave') ? '#eef2f5' : undefined)
    if (to) snowy[name] = mix(colour, to, deep)
  }
  return snowy
}
