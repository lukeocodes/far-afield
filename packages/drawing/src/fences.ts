import type { Thing } from '@far-afield/world/land'
import type { Fence } from '@far-afield/world-data/types'
import { box } from './built.ts'
import { dice, line, type Mark, shade } from './pen.ts'

/**
 * What's round a field out in the country, at any slant, so that it can follow a path. Each length
 * is centred across 0, and its near end stands on 0. Streets have their own, in `local.ts`.
 */

type Run = NonNullable<Thing['run']>
type Point = readonly [x: number, y: number]

export function drawRun({ dx, dy, gate }: Run, fence: Fence): Mark[] {
  const near = [-dx / 2, 0] as const
  const far = [dx / 2, dy] as const
  if (gate) return openGate(near, far, fence.wood)
  return fence.kind === 'stones' ? wall(near, far, fence) : rails(near, far, fence)
}

/** How far a length reaches from its foot: left, up, right and down */
export function runReach({ dx, dy, gate }: Run): [number, number, number, number] {
  const side = Math.abs(dx) / 2 + (gate ? 66 : 14)
  return [side, 54 - dy + (gate ? 30 : 0), side, 6]
}

const post = ([x, y]: Point, wood: string, high = 40): Mark[] => [
  box(x - 4, y - high, 8, high + 1, wood, 2),
  box(x - 4, y - high, 4, high + 1, shade(wood, 0.22), 2),
]
const bar = ([ax, ay]: Point, [bx, by]: Point, up: number, colour: string, width: number) =>
  line(`M${ax} ${ay - up}L${bx} ${by - up}`, colour, width)

function rails(near: Point, far: Point, { wood, rails }: Extract<Fence, { rails: unknown }>) {
  const pale = shade(wood, 0.22)
  return [
    ...post(far, wood),
    ...rails.flatMap(([up]) => [
      bar(near, far, up - 4, wood, 7),
      bar(near, far, up - 2.5, pale, 4.5),
    ]),
    ...post(near, wood),
  ]
}

/** Columns of stones, from the far end to the near one, so that each covers the one behind it */
function wall(near: Point, far: Point, { gap, stones }: Extract<Fence, { kind: 'stones' }>) {
  const [dx, dy] = [near[0] - far[0], near[1] - far[1]]
  const long = Math.hypot(dx, dy) || 1
  const roll = dice(Math.abs(dx) * 64 + dy + 1)
  const wide = (12 * Math.abs(dx) + 18 * Math.abs(dy)) / long
  const steps = Math.max(1, Math.round(long / 11))
  const colour = () => stones[Math.floor(roll() * stones.length)] ?? gap
  return Array.from({ length: steps + 1 }, (_, i) => {
    const [x, y] = [far[0] + (dx * i) / steps, far[1] + (dy * i) / steps]
    return [
      box(x - wide / 2 - 0.5, y - 32, wide + 1, 33, gap, 2),
      ...[0, 1, 2].map((row) =>
        box(x - wide / 2 + 0.6, y - 9 - row * 10, wide - 1.2, 8.8, colour(), 3),
      ),
      box(x - wide / 2 + 0.3, y - 39 + roll() * 3, wide - 0.6, 11, colour(), 3),
    ]
  }).flat()
}

/** Swung back into the field, so there's a way in */
function openGate(near: Point, far: Point, wood: string): Mark[] {
  const long = Math.hypot(far[0] - near[0], far[1] - near[1])
  const across = Math.abs(far[0] - near[0]) > Math.abs(far[1] - near[1])
  const hinge = across ? near : far
  const end: Point = across
    ? [hinge[0] + long * 0.34, hinge[1] - long * 0.42]
    : [hinge[0] + long * 0.8, hinge[1] - long * 0.16]
  const [dark, pale] = [shade(wood, -0.12), shade(wood, 0.22)]
  const leaf = [
    ...[34, 25, 16, 7].map((up) => bar(hinge, end, up, pale, 4)),
    line(`M${hinge[0]} ${hinge[1] - 6}L${end[0]} ${end[1] - 34}`, dark, 3),
    line(`M${end[0]} ${end[1] - 4}V${end[1] - 37}`, wood, 5),
  ]
  return [...post(far, wood, 48), ...leaf, ...post(near, wood, 48)]
}
