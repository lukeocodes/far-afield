import type { Journey } from '@far-afield/game/ways'
import type { LonLat, Travel } from '@far-afield/world-data/types'
import { along, Globe, kmAlong, midst, soFar } from './projection.ts'

/** One part of a journey. It begins and ends at a share of the whole, from 0 to 1 */
export type Leg = { way: LonLat[]; by: Travel; begins: number; ends: number }

/** The biggest the globe gets, because the edges of countries are only so detailed */
const CLOSEST = 20000
/** The least of a journey that a leg gets, next to an even share, so a short one isn't missed */
const LEAST = 0.6
/** How much of a journey the view takes to get closer or further away at a stop */
const EASE = 0.16

/** The legs of a journey. Longer ones take longer, up to a point. */
export function legsOf({ places, by }: Journey): Leg[] {
  const ways = by.map((_, i) => along([places[i]?.at as LonLat, places[i + 1]?.at as LonLat]))
  const far = ways.map(kmAlong)
  const whole = far.reduce((sum, km) => sum + km, 0) || 1
  const shares = far.map((km) => Math.max(km / whole, LEAST / ways.length))
  const all = shares.reduce((sum, share) => sum + share, 0)
  let at = 0
  return ways.map((way, i) => {
    const begins = at
    at = i === ways.length - 1 ? 1 : at + (shares[i] as number) / all
    return { way, by: by[i] as Travel, begins, ends: at }
  })
}

/** Where they are some of the way there: the leg they're on, and the way they've come on it */
export function whereAt(legs: Leg[], part: number): { leg: Leg; come: LonLat[] } {
  const leg = legs.find(({ ends }) => part < ends) ?? (legs.at(-1) as Leg)
  return { leg, come: soFar(leg.way, (part - leg.begins) / (leg.ends - leg.begins)) }
}

/** How big the globe is when the whole of a way fills a window, with room round it for words */
export function fitting(way: LonLat[], width: number, height: number): number {
  const globe = new Globe()
  globe.centre = midst([way[0] as LonLat, way.at(-1) as LonLat])
  let [across, down] = [0, 0]
  for (const at of way) {
    const [x, y] = globe.project(...at)
    across = Math.max(across, Math.abs(x))
    down = Math.max(down, Math.abs(y))
  }
  const [wide, tall] = [
    width / 2 - Math.min(90, width * 0.2),
    height / 2 - Math.min(130, height * 0.24),
  ]
  return Math.min(wide / (across || 1e-9), tall / (down || 1e-9), CLOSEST)
}

/**
 * How big the globe is some of the way there, when each leg fits the window on its own. However
 * far they're going, it covers the window, so nobody's looking at the whole world from space.
 */
export function sizeAt(legs: Leg[], part: number, width: number, height: number): number {
  const cover = Math.hypot(width, height) / 2
  const sizes = legs.map(({ way }) => Math.log(Math.max(cover, fitting(way, width, height))))
  let size = sizes[0] ?? 0
  legs.slice(1).forEach(({ begins }, i) => {
    const t = Math.max(0, Math.min(1, (part - begins) / easeAt(legs, i) + 0.5))
    size += ((sizes[i + 1] as number) - (sizes[i] as number)) * t * t * (3 - 2 * t)
  })
  return Math.exp(size)
}

/** Never so long that the changes at two stops run into each other */
function easeAt(legs: Leg[], stop: number): number {
  const long = [legs[stop], legs[stop + 1]].map((leg) => (leg ? leg.ends - leg.begins : 1))
  return Math.min(EASE, ...long)
}

/** How big the vehicle is, from 0 to 1. At a change it shrinks away, and the next one grows */
export function shownAt(legs: Leg[], part: number): number {
  let shown = 1
  legs.slice(1).forEach(({ by, begins }, i) => {
    if (by === legs[i]?.by) return
    shown = Math.min(shown, Math.abs(part - begins) / (easeAt(legs, i) / 2))
  })
  return shown
}
