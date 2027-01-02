import type { Box } from './box.ts'
import type { Mark, Palette } from './pen.ts'

/** Everything needed to draw one thing that's alive */
export type Picture = { marks: Mark[]; box: Box; palette: Palette }

/** Every animal in some places, drawn when the game was built. `drawnAs` names each one */
export type Drawings = Record<string, Picture>

export const drawnAs = (look: string, colours: string[]) => `${look}|${colours}`

/** How big an animal is on the map. Small ones are drawn bigger than life, so they can be seen. */
export const reachOf = (cm: number) => Math.max(9, 84 * (cm / 175) ** 0.6)

/** How many times bigger than its drawing an animal is on the map. */
export const scaleOf = ([left, top, right, bottom]: Box, cm: number): number =>
  reachOf(cm) / Math.max(right - left, bottom - top)
