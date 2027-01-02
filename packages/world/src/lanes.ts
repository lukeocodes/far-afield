import type { MapSeed } from '@far-afield/world-data/types'
import { roll } from './random.ts'

/**
 * What's round each field: along both sides of a path, following its bends, and between one field
 * and the next, with a gate into each.
 */

/** A length of fence or wall, or an open gate, and where its far end is from its near one. Nobody sees through a wall */
export type Run = { fence: string; dx: number; dy: number; gate?: true; wall?: true }
type Point = [x: number, y: number]
type Edge = NonNullable<MapSeed['edges']>[0]

export type Lanes = {
  /** The tiles with an edge on them. Nobody walks through a wall, but a hedge lets them push */
  tiles: Map<number, { hedge: boolean; at: Point }>
  /** What to stand up besides hedges, by its middle and its nearest foot */
  runs: { x: number; y: number; run: Run }[]
  /** The grass beside each path, where nothing's sown or planted */
  verge: Uint8Array
  /** The tiles that a gate's open across */
  open: Set<number>
  /** Which piece of land each tile's in, from 1. Edges go all round one, so it has one crop */
  parcel: Int32Array
}

/** Any land smaller than this is left as a corner that nobody farms */
const PARCEL = 12
/** And any edge shorter than this isn't worth putting up */
const SCRAP = 6
/** Everything's moved by this many units at a time, so that few lengths of fence need drawing */
const STEP = 4

export function lanesOn(
  seed: number,
  size: number,
  tile: number,
  path: Uint8Array,
  /** Tiles that are too wet for an edge, or too near the edge of the map */
  out: (x: number, y: number) => boolean,
  /** Which field a tile's in, and whether it's on the line round it */
  field: (x: number, y: number) => { row: number; column: number; right: number; down: number },
  /** Where people arrive. The bus stops there, so it's kept open */
  start: number,
  edges: Edge[],
): Lanes {
  const at = (x: number, y: number) =>
    x < 0 || y < 0 || x >= size || y >= size ? -1 : y * size + x
  const AROUND = [-1, 0, 1].flatMap((dy) => [-1, 0, 1].map((dx) => [dx, dy] as const))
  const each = function* () {
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) yield [x, y, at(x, y)] as const
  }

  const verge = new Uint8Array(size * size)
  for (const [x, y, here] of each())
    if (path[here])
      for (const [dx, dy] of AROUND) if (at(x + dx, y + dy) >= 0) verge[at(x + dx, y + dy)] = 1
  // All round every path, just past the grass beside it
  const edge = new Uint8Array(size * size)
  const [sx, sy] = [start % size, Math.trunc(start / size)]
  const stop = (x: number, y: number) => x >= sx && x < sx + 6 && y > sy - 4 && y < sy + 2
  for (const [x, y, here] of each())
    if (
      !verge[here] &&
      !out(x, y) &&
      !stop(x, y) &&
      AROUND.some(([dx, dy]) => verge[at(x + dx, y + dy)])
    )
      edge[here] = 1
  // And between fields, unless that's right beside the edge of a path
  const roadside = edge.slice()
  const beside = (x: number, y: number, dx: number, dy: number) =>
    [-4, -3, -2, -1, 1, 2, 3, 4].some((n) => roadside[at(x + dx * n, y + dy * n)])
  for (const [x, y, here] of each()) {
    if (verge[here] || edge[here] || out(x, y) || stop(x, y)) continue
    const { right, down } = field(x, y)
    if ((!right && !beside(x, y, 1, 0)) || (!down && !beside(x, y, 0, 1))) edge[here] = 1
  }

  // A few left on their own go round nothing
  const seen = new Uint8Array(size * size)
  for (const [, , first] of each()) {
    if (!edge[first] || seen[first]) continue
    const line = [first]
    seen[first] = 1
    for (const here of line)
      for (const next of [here - size, here + size, here - 1, here + 1])
        if (edge[next] && !seen[next]) {
          seen[next] = 1
          line.push(next)
        }
    if (line.length < SCRAP) for (const here of line) edge[here] = 0
  }

  // The land between edges, in pieces
  const parcel = new Int32Array(size * size)
  const sizes = [0]
  for (const [x, y, first] of each()) {
    if (parcel[first] || edge[first] || verge[first] || out(x, y)) continue
    const n = sizes.length
    const piece = [first]
    parcel[first] = n
    for (const here of piece)
      for (const next of [here - size, here + size, here - 1, here + 1])
        if (
          !parcel[next] &&
          !edge[next] &&
          !verge[next] &&
          !out(next % size, Math.trunc(next / size))
        ) {
          parcel[next] = n
          piece.push(next)
        }
    sizes.push(piece.length)
  }

  // Everywhere that a gate two tiles wide could go: somewhere straight, with an edge at each end
  type Gate = { tiles: [number, number]; from: number; to: number; along: 1 | 0 }
  const gates: Gate[] = []
  for (const [, , here] of each())
    for (const along of [1, 0] as const) {
      const [on, over] = along ? [1, size] : [size, 1]
      const tiles: [number, number] = [here, here + on]
      if (![here - on, ...tiles, here + 2 * on].every((each) => edge[each])) continue
      const side = (by: number) => {
        const [a = 0, b = 0] = tiles.map((each) =>
          verge[each + by] ? -1 : (parcel[each + by] ?? 0),
        )
        return a === b ? a : 0
      }
      const [from, to] = [side(-over), side(over)]
      if (from && to && from !== to) gates.push({ tiles, from, to, along })
    }
  const open = new Set<number>()
  const chosen: Gate[] = []
  const reached = new Set([-1])
  const choose = (list: Gate[], n: number) => {
    const free = list.filter(({ tiles: [a, b], along }) => {
      const on = along ? 1 : size
      return [a - 2 * on, a - on, a, b, b + on, b + 2 * on].every((each) => !open.has(each))
    })
    const gate = free[roll(seed + 97, n, 0, Math.max(1, free.length))]
    if (!gate) return false
    chosen.push(gate)
    for (const each of gate.tiles) open.add(each)
    return true
  }
  // One from the path into each piece beside it
  for (let n = 1; n < sizes.length; n++)
    if (
      (sizes[n] as number) >= PARCEL &&
      choose(
        gates.filter(
          (each) => [each.from, each.to].includes(-1) && [each.from, each.to].includes(n),
        ),
        n,
      )
    )
      reached.add(n)
  // Then through those into the rest
  for (let more = true; more; ) {
    more = false
    for (let n = 1; n < sizes.length; n++) {
      if (reached.has(n) || (sizes[n] as number) < PARCEL) continue
      const ways = gates.filter(
        ({ from, to }) => (from === n && reached.has(to)) || (to === n && reached.has(from)),
      )
      if (!choose(ways, n)) continue
      reached.add(n)
      more = true
    }
  }
  for (const each of open) edge[each] = 0

  // Round off the corners in the same way as the path, so that one follows the other
  const middle = (n: number): Point => [
    (n % size) * tile + tile / 2,
    Math.trunc(n / size) * tile + tile / 2 + 4,
  ]
  const joined = (n: number) => [n - size, n - 1, n + 1, n + size].filter((each) => edge[each])
  let spots = new Map<number, Point>()
  for (const [, , here] of each()) if (edge[here]) spots.set(here, middle(here))
  for (let pass = 0; pass < 3; pass++)
    spots = new Map(
      [...spots].map(([here, point]) => {
        const [a, b, c] = joined(here).map((each) => spots.get(each))
        if (!a || !b || c) return [here, point]
        return [
          here,
          [0, 1].map((i) =>
            Math.trunc(((a[i] as number) + 2 * (point[i] as number) + (b[i] as number)) / 4),
          ) as Point,
        ]
      }),
    )
  for (const point of spots.values())
    for (const i of [0, 1] as const) point[i] = Math.round(point[i] / STEP) * STEP

  const many = edges.reduce((sum, each) => sum + each.many, 0)
  const kindAt = (here: number): Edge => {
    const { row, column } = field(here % size, Math.trunc(here / size))
    let luck = roll(seed + 96, row, column, many)
    return edges.find((each) => {
      luck -= each.many
      return luck < 0
    }) as Edge
  }
  const tiles: Lanes['tiles'] = new Map()
  const runs: Lanes['runs'] = []
  const run = (fence: string, a: Point, b: Point, gate?: true) => {
    const [far, near] = a[1] < b[1] || (a[1] === b[1] && a[0] < b[0]) ? [a, b] : [b, a]
    runs.push({
      x: (far[0] + near[0]) / 2,
      y: near[1],
      run: { fence, dx: far[0] - near[0], dy: far[1] - near[1], ...(gate && { gate }) },
    })
  }
  for (const [here, point] of spots) {
    const { hedge, fence } = kindAt(here)
    tiles.set(here, { hedge, at: point })
    for (const next of [here - size, here - 1]) {
      const other = spots.get(next)
      // Where two kinds meet, the one that isn't a hedge goes up to it
      const kinds = [kindAt(here), kindAt(next)]
      const wall = hedge ? kinds.find((each) => !each.hedge)?.fence : fence
      if (other && wall) run(wall, point, other)
    }
  }
  for (const {
    tiles: [a, b],
    along,
  } of chosen) {
    const { hedge, fence } = kindAt(a)
    const on = along ? 1 : size
    const [p, q] = [middle(a), middle(b)]
    const half = tile / 2
    const posts: [Point, Point] = along
      ? [
          [p[0] - half, p[1]],
          [q[0] + half, q[1]],
        ]
      : [
          [p[0], p[1] - half],
          [q[0], q[1] + half],
        ]
    run(fence, ...posts, true)
    if (hedge) continue
    for (const [n, post] of [
      [a - on, posts[0]],
      [b + on, posts[1]],
    ] as const) {
      const end = spots.get(n)
      if (end) run(fence, end, post)
    }
  }
  // Where the edge bends off its tile, so does the grass
  for (const [here, [x, y]] of spots) {
    const [mx, my] = middle(here)
    if (roadside[here] && Math.hypot(x - mx, y - my) > STEP) verge[here] = 1
  }
  return { tiles, runs, verge, open, parcel }
}
