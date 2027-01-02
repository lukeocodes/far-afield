import type { Land } from '@far-afield/world/land'
import { TILE } from '@far-afield/world/land'
import { landmarkSize } from '@far-afield/world/town'
import { follow } from './follow.ts'
import { PERSON, type View } from './scene.ts'

export type Size = { width: number; height: number }
/** How much of each edge of the screen something else covers, in pixels */
export type Edges = { top: number; right: number; bottom: number; left: number }
type At = { x: number; y: number }

/** How much wider the view of a whole town is than the game's own, so that going in to play is closer */
const FURTHER = 1.45
/** How much of the view of a town can be past the edge of its map, if the landmark's in the clear anyway */
const PAST = 0.1
/** The most of the screen that someone fills close up, in pixels, however big the screen is */
const MOST = 400

/** What's in view while they play: wide enough to see about, and never wider than the map. */
export function gameView(land: Pick<Land, 'size'>, me: At, { width, height }: Size): View {
  const long = land.size * TILE
  const wide = Math.min(1080, Math.max(560, width * 0.86), long, (long * width) / height)
  const tall = (wide * height) / width
  return { x: follow(me.x, wide, long), y: follow(me.y - 30, tall, long), wide, tall }
}

/** A town's landmark with someone beside it, in the middle of what nothing covers. */
export function townView(land: Land, me: At, size: Size, covered: Edges): View {
  const { width, height } = size
  const famous = land.things.find(({ landmark }) => landmark)
  const [high, half] = landmarkSize(famous)
  const foot = famous ?? me
  const [left, right] = [Math.min(foot.x - half, me.x - 40), Math.max(foot.x + half, me.x + 40)]
  const [top, bottom] = [foot.y - high - 20, Math.max(foot.y, me.y) + 24]
  const across = Math.max(1, width - covered.left - covered.right)
  const down = Math.max(1, height - covered.top - covered.bottom)
  const wide = Math.max(
    gameView(land, me, size).wide * FURTHER,
    ((right - left) * width) / across,
    ((bottom - top) * width) / down,
  )
  const k = width / wide
  const long = land.size * TILE
  /** Where the view starts along one side, for what's from `a` to `b` to be in the clear part of it */
  const place = (a: number, b: number, before: number, clear: number, seen: number) => {
    const middle = (a + b) / 2 - (before + clear / 2) / k
    const past = seen * PAST
    const inside = Math.max(-past, Math.min(long - seen + past, middle))
    return Math.max(b - (before + clear) / k, Math.min(a - before / k, inside))
  }
  return {
    x: place(left, right, covered.left, across, wide),
    y: place(top, bottom, covered.top, down, height / k),
    wide,
    tall: height / k,
  }
}

/**
 * Close up on someone, in the middle of what nothing covers. `up` is how high up them to look and
 * `tall` how much shows, in the units people are drawn in. `across` has to fit too.
 */
export function closeView(
  me: At,
  { up, tall, across }: { up: number; tall: number; across: number },
  { width, height }: Size,
  covered: Edges,
): View {
  const clear = Math.max(1, width - covered.left - covered.right)
  const down = Math.max(1, height - covered.top - covered.bottom)
  const k = Math.min(Math.min(down, MOST) / tall, clear / across) / PERSON
  return {
    x: me.x - (covered.left + clear / 2) / k,
    y: me.y - up * PERSON - (covered.top + down / 2) / k,
    wide: width / k,
    tall: height / k,
  }
}

/** Part of the way from one view to another, from 0 to 1, going straight in to where it's going. */
export function between(from: View, to: View, part: number): View {
  const t = part * part * part * (part * (part * 6 - 15) + 10)
  // Each moment is as much closer as the last, which looks steady
  const wide = from.wide * (to.wide / from.wide) ** t
  const gap = to.wide - from.wide
  // When it hardly gets closer, it only goes across
  const along = Math.abs(gap) < from.wide * 0.02 ? t : (wide - from.wide) / gap
  const mix = (a: number, b: number) => a + (b - a) * along
  return { x: mix(from.x, to.x), y: mix(from.y, to.y), wide, tall: wide * (to.tall / to.wide) }
}
