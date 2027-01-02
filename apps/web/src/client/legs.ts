import { MODES, type Mode } from '@far-afield/game/trips'
import type { Going, Journey } from '@far-afield/game/ways'
import type { LonLat } from '@far-afield/world-data/types'
import { along, flatAt, kmAlong, type Point, rounded } from './projection.ts'

/**
 * One part of a journey. Its line is on a flat map, in degrees at the equator, with north at the
 * top. It begins and ends at a share of the whole, from 0 to 1.
 */
export type Leg = {
  to: string
  by: Going
  line: Point[]
  /** How far along the line each point is */
  reach: number[]
  /** How high up they look from */
  feet: number
  /** How long it takes, in milliseconds */
  lasts: number
  begins: number
  ends: number
}

/** Whether each way of travelling is by air, by sea or by land */
export const MODE: Record<Going, Mode> = MODES

/** The lowest and the highest they look from, in feet, and how many kilometres away is highest */
const HEIGHTS: Record<Going | 'abroad', [low: number, high: number, km: number]> = {
  abroad: [10_000, 20_000, 8000],
  flight: [5000, 10_000, 1000],
  ferry: [2500, 5000, 800],
  train: [1000, 2500, 700],
  road: [1000, 2500, 500],
  walk: [500, 1000, 150],
}
/** How wide a degree is, in pixels, from a foot up. Twice as high is half as wide */
const FROM_A_FOOT = 1_725_000
export const scaleAt = (feet: number) => FROM_A_FOOT / feet

/** How many pixels of ground go by each millisecond, if that takes neither too long nor too little */
const SPEED = 0.8
const LONGEST = 6500
const SHORTEST: Record<Going, number> = {
  flight: 3200,
  train: 3200,
  ferry: 2800,
  road: 2400,
  walk: 1800,
}
/** The longest a whole journey takes */
const ALL = 11_000

/** How much of a journey the view takes to get closer or further away at a change */
const EASE = 0.1
/** How much of one a vehicle takes to shrink away there, and the next one to grow */
const SWAP = 0.025

export function feetFor(by: Going, km: number, isAbroad = false): number {
  const [low, high, far] = HEIGHTS[by === 'flight' && isAbroad ? 'abroad' : by]
  return low + (high - low) * Math.min(1, km / far)
}

/** The legs of a journey, from each stop to the next. Places without a name are only where it turns. */
export function legsOf({ places, by, abroad }: Journey): Leg[] {
  const legs: Omit<Leg, 'begins' | 'ends'>[] = []
  let points = places.slice(0, 1).map(({ at }) => at)
  places.slice(1).forEach(({ name, at }, i) => {
    points.push(at)
    if (!name && i < by.length - 1) return
    legs.push(legOf(name, by[i] as Going, points, abroad))
    points = [at]
  })
  const long = legs.reduce((sum, { lasts }) => sum + lasts, 0)
  const quicker = Math.min(1, ALL / long)
  let at = 0
  return legs.map((leg, i) => {
    const begins = at
    at = i === legs.length - 1 ? 1 : at + leg.lasts / long
    return { ...leg, lasts: leg.lasts * quicker, begins, ends: at }
  })
}

function legOf(to: string, by: Going, points: LonLat[], isAbroad?: boolean) {
  const line = by === 'flight' ? flatLine(along(points)) : rounded(flatLine(points))
  const reach = [0]
  line.slice(1).forEach(([x, y], i) => {
    const [ax, ay] = line[i] as Point
    reach.push((reach[i] as number) + Math.hypot(x - ax, y - ay))
  })
  const feet = feetFor(by, kmAlong(points), isAbroad)
  const wide = (reach.at(-1) as number) * scaleAt(feet)
  const lasts = Math.min(LONGEST, Math.max(SHORTEST[by], wide / SPEED))
  return { to, by, line, reach, feet, lasts }
}

/** A way on the flat map, in one piece if it goes over the edge of it */
function flatLine(way: LonLat[]): Point[] {
  let last = way[0]?.[0] ?? 0
  return way.map(([lon, lat]) => {
    last += ((lon - last + 540) % 360) - 180
    return flatAt(last, lat)
  })
}

/** Somewhere along a leg's line, from 0 to 1 */
export function pointAt({ line, reach }: Pick<Leg, 'line' | 'reach'>, part: number): Point {
  const far = Math.max(0, Math.min(1, part)) * (reach.at(-1) as number)
  const next = Math.max(
    1,
    reach.findIndex((each) => each >= far),
  )
  const [a, b] = [line[next - 1] as Point, line[next] ?? (line.at(-1) as Point)]
  const [from, to] = [reach[next - 1] as number, reach[next] ?? far]
  const t = to > from ? (far - from) / (to - from) : 0
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
}

/** As much of a leg's line as they've come, ending exactly where they are */
export function comeAlong(leg: Pick<Leg, 'line' | 'reach'>, part: number): Point[] {
  const far = Math.max(0, Math.min(1, part)) * (leg.reach.at(-1) as number)
  return [...leg.line.filter((_, i) => (leg.reach[i] as number) < far), pointAt(leg, part)]
}

/** Which way they're going: how far right and how far down, over some of a leg round where they are */
export function headingAt(leg: Pick<Leg, 'line' | 'reach'>, part: number, over = 0.02): Point {
  const middle = Math.max(over, Math.min(1 - over, part))
  const [a, b] = [pointAt(leg, middle - over), pointAt(leg, middle + over)]
  return [b[0] - a[0], b[1] - a[1]]
}

/** The leg they're on some of the way there, and how much of it they've come */
export function whereAt(legs: Leg[], part: number): { leg: Leg; come: number } {
  const leg = legs.find(({ ends }) => part < ends) ?? (legs.at(-1) as Leg)
  return { leg, come: Math.min(1, (part - leg.begins) / (leg.ends - leg.begins)) }
}

/** How wide a degree is some of the way there. It changes smoothly from one leg to the next */
export function closeAt(legs: Leg[], part: number): number {
  const sizes = legs.map(({ feet }) => Math.log(scaleAt(feet)))
  let size = sizes[0] ?? 0
  legs.slice(1).forEach(({ begins }, i) => {
    const t = Math.max(0, Math.min(1, (part - begins) / EASE + 0.5))
    size += ((sizes[i + 1] as number) - (sizes[i] as number)) * smooth(t)
  })
  return Math.exp(size)
}

export const smooth = (t: number) => t * t * (3 - 2 * t)

/** How big the vehicle is, from 0 to 1. At a change it shrinks away, and the next one grows */
export function shownAt(legs: Leg[], part: number): number {
  let shown = 1
  legs.slice(1).forEach(({ by, begins }, i) => {
    if (by !== legs[i]?.by) shown = Math.min(shown, Math.abs(part - begins) / SWAP)
  })
  return shown
}
