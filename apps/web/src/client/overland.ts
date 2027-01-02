import type { Journey } from '@far-afield/game/ways'
import type { LonLat } from '@far-afield/world-data/types'
import type { Shape } from './shapes.ts'

/**
 * A journey by land that goes from one map to the next where they meet, so that it stays off the
 * water. Where they meet has no name, because it only turns there.
 */
export function overLand(journey: Journey, shapes: Shape[]): Journey {
  const { places, by, over = [] } = journey
  const [start, end] = [places[0], places.at(-1)]
  const maps = over.map((id) => shapes.find((shape) => shape.id === id))
  if (!start || !end || maps.length < 2) return journey
  const turns: LonLat[] = [start.at]
  maps.slice(1).forEach((to, i) => {
    const from = maps[i]
    if (from && to) turns.push(meeting(from, to, turns.at(-1) as LonLat, end.at))
  })
  const way = turns.slice(1)
  return {
    ...journey,
    places: [start, ...way.map((at) => ({ name: '', at })), end],
    by: [...way, end].map(() => by[0] ?? 'road'),
  }
}

/** How much worse it is to cross a gap between two maps than to go as far round */
const GAP = 40

/** The place where two maps meet that's least out of the way from one point to another */
export function meeting(a: Shape, b: Shape, from: LonLat, to: LonLat): LonLat {
  const narrow = Math.cos((from[1] * Math.PI) / 180)
  const far = (p: LonLat, q: LonLat) => Math.hypot((p[0] - q[0]) * narrow, p[1] - q[1])
  const edge = pointsOf(b)
  const known = new Set(edge.map(String))
  let best = Infinity
  let found: LonLat = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2]
  for (const point of pointsOf(a)) {
    const round = far(from, point) + far(point, to)
    if (round >= best) continue
    // Maps in one country share their borders exactly. Those in two can have a sliver between them
    const gap = known.has(String(point)) ? 0 : Math.min(...edge.map((each) => far(point, each)))
    if (round + gap * GAP >= best) continue
    best = round + gap * GAP
    found = point
  }
  return found
}

const pointsOf = ({ rings }: Shape): LonLat[] =>
  rings.flatMap((ring) =>
    Array.from(
      { length: ring.length / 2 },
      (_, i): LonLat => [ring[i * 2] as number, ring[i * 2 + 1] as number],
    ),
  )
