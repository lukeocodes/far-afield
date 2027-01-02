import { dice } from '@far-afield/drawing/pen'
import { mix } from '@far-afield/drawing/plants'
import type { Going } from '@far-afield/game/ways'
import { type Leg, scaleAt } from './legs.ts'
import type { Kind, Lie } from './lie.ts'
import { flatAt, fromFlat, type Point } from './projection.ts'
import { boundsOf, type Shape } from './shapes.ts'

/** How big each piece of the ground is, and how many are kept, in pixels */
const TILE = 512
const KEPT = 36

/** What there is to see from each height, in feet. There's less of it higher up */
const WITH_FIELDS = 10_000
const WITH_THINGS = 5000
const WITH_HOUSES = 2500

/** One bit of land, which is the same whichever piece of ground it's drawn on */
type Bit = Kind & { x: number; y: number; town: boolean; fields: boolean; n: number[] }
type Placed = { shape: Shape; path: Path2D }

/** The ground from one height, drawn a piece at a time as it comes into view */
export class Terrain {
  /** How wide a degree is */
  readonly scale: number
  private readonly feet: number
  private readonly lie: Lie
  private readonly from: Point
  private readonly cell: number
  private readonly beach: number
  private readonly tree: number
  private readonly placed = new Map<Shape, Placed>()
  private readonly bits = new Map<string, Bit | undefined>()
  private readonly tiles = new Map<string, HTMLCanvasElement>()
  private readonly towns: Point[]
  private readonly mine: { by: Going; path: Path2D; points: Point[] }[]
  /** What the sea and the streets are drawn in */
  private readonly colours: Record<'deep' | 'mid' | 'shallow' | 'foam' | 'sand', string>

  constructor(lie: Lie, feet: number, legs: Leg[]) {
    this.lie = lie
    this.feet = feet
    this.scale = scaleAt(feet)
    this.from = legs[0]?.line[0] ?? [0, 0]
    this.cell = Math.max(52, 4.2 * Math.sqrt(this.scale))
    this.beach = 1.2 * this.scale ** 0.42
    this.tree = 0.56 * Math.sqrt(this.scale)
    this.towns = lie.towns.map((at) => this.put(flatAt(...at)))
    this.mine = legs
      .filter(({ by }) => by !== 'flight' && by !== 'ferry')
      .map(({ by, line }) => {
        const points = line.map((point) => this.put(point))
        return { by, points, path: pathOf(points) }
      })
    const { water = '', waterL = '', deep = '', g1 = '' } = lie.sea
    this.colours = {
      deep,
      mid: water,
      shallow: mix(water, waterL, 0.35),
      foam: waterL,
      sand: g1,
    }
  }

  /** Where a point on the flat map is on the ground, in pixels from where the journey starts */
  put = ([x, y]: Point): Point => [(x - this.from[0]) * this.scale, (y - this.from[1]) * this.scale]

  /** Draw what's round a point on the ground, which goes to 0, 0 */
  draw(context: CanvasRenderingContext2D, [x, y]: Point, wide: number, tall: number) {
    // A little over the edge, or there'd be a thin line between them
    for (const [tx, ty] of inView(x, y, wide, tall))
      context.drawImage(this.tile(tx, ty), tx * TILE - x, ty * TILE - y, TILE + 0.6, TILE + 0.6)
  }

  /** Draw one more piece of the ground that they'll come to, so that there's never much to do at once */
  ready([x, y]: Point, wide: number, tall: number) {
    const next = inView(x, y, wide, tall).find(([tx, ty]) => !this.tiles.has(`${tx},${ty}`))
    if (next) this.tile(...next)
  }

  private tile(tx: number, ty: number): HTMLCanvasElement {
    const key = `${tx},${ty}`
    const tile = this.tiles.get(key) ?? this.render(tx * TILE, ty * TILE)
    this.tiles.delete(key)
    this.tiles.set(key, tile)
    if (this.tiles.size > KEPT) this.tiles.delete(this.tiles.keys().next().value as string)
    return tile
  }

  private render(x: number, y: number): HTMLCanvasElement {
    const tile = document.createElement('canvas')
    tile.width = tile.height = TILE
    const context = tile.getContext('2d') as CanvasRenderingContext2D
    context.translate(-x, -y)
    context.lineJoin = context.lineCap = 'round'
    const near = this.near(x, y)
    this.drawSea(context, x, y, near)
    const land = new Path2D()
    for (const { path, shape } of near) {
      land.addPath(path)
      const [ground = ''] = this.lie.of(shape).grounds
      context.fillStyle = context.strokeStyle = ground
      context.lineWidth = 2
      context.fill(path, 'evenodd')
      context.stroke(path)
    }
    const bits = this.bitsOn(x, y)
    context.save()
    context.clip(land)
    for (const bit of bits) this.drawBit(context, bit)
    context.restore()
    for (const { by, path } of this.mine) this.drawWay(context, by, path)
    if (this.feet < WITH_THINGS)
      for (const thing of this.thingsOn(bits))
        if (context.isPointInPath(land, thing.x - x, thing.y - y)) this.drawThing(context, thing)
    return tile
  }

  /** The land that's on a piece of ground, or close enough for its beach to be */
  private near(x: number, y: number): Placed[] {
    const edge = this.beach * 6
    return this.lie.shapes.flatMap((shape) => {
      const [west, south, east, north] = shape.bounds
      const turn = this.turnFor((west + east) / 2)
      const [left, top] = this.put(flatAt(west + turn, north))
      const [right, bottom] = this.put(flatAt(east + turn, south))
      if (left > x + TILE + edge || right < x - edge) return []
      if (top > y + TILE + edge || bottom < y - edge) return []
      return [this.place(shape)]
    })
  }

  /** Whole turns of the world that bring a place to the side of it they're on */
  private turnFor = (lon: number) => 360 * Math.round((this.from[0] - lon) / 360)

  private place(shape: Shape): Placed {
    const known = this.placed.get(shape)
    if (known) return known
    const path = new Path2D()
    for (const ring of shape.rings) {
      const [west, , east] = boundsOf([ring])
      const turn = this.turnFor((west + east) / 2)
      for (let i = 0; i < ring.length; i += 2) {
        const at = this.put(flatAt((ring[i] as number) + turn, ring[i + 1] as number))
        if (i) path.lineTo(...at)
        else path.moveTo(...at)
      }
      path.closePath()
    }
    const placed: Placed = { shape, path }
    this.placed.set(shape, placed)
    return placed
  }

  private drawSea(context: CanvasRenderingContext2D, x: number, y: number, near: Placed[]) {
    const { deep, mid, shallow, foam, sand } = this.colours
    context.fillStyle = deep
    context.fillRect(x, y, TILE, TILE)
    for (const [wide, colour] of [
      [5.6, mid],
      [3, shallow],
      [1, sand],
    ] as const) {
      context.strokeStyle = colour
      context.lineWidth = wide * this.beach
      for (const { path } of near) context.stroke(path)
    }
    if (this.feet >= WITH_THINGS) return
    context.strokeStyle = foam
    context.globalAlpha = 0.4
    context.lineWidth = 2.5
    for (const [i, j] of cells(x, y, 70, 50)) {
      const random = dice(i * 31 + j * 977)
      if (random() > 0.45) continue
      const [left, top] = [i * 70 + random() * 60, j * 50 + random() * 40]
      context.beginPath()
      context.moveTo(left - 14, top)
      context.quadraticCurveTo(left - 7, top - 7, left, top)
      context.quadraticCurveTo(left + 7, top - 7, left + 14, top)
      context.stroke()
    }
    context.globalAlpha = 1
  }

  private bitsOn(x: number, y: number): Bit[] {
    return cells(x, y, this.cell, this.cell).flatMap(([i, j]) => this.bit(i, j) ?? [])
  }

  private bit(i: number, j: number): Bit | undefined {
    const key = `${i},${j}`
    if (this.bits.has(key)) return this.bits.get(key)
    const { cell, from, scale } = this
    const random = dice(i * 7919 + j * 104729)
    const x = (i + 0.5 + (random() - 0.5) * 0.5) * cell
    const y = (j + 0.5 + (random() - 0.5) * 0.5) * cell
    const kind = this.lie.at(fromFlat([from[0] + x / scale, from[1] + y / scale]))
    const reach = cell * (this.feet < 1000 ? 1.1 : 1.75)
    const town =
      this.feet < WITH_FIELDS &&
      this.towns.some(([left, top]) => Math.hypot(left - x, top - y) < reach)
    const { cover = 255, bushes = 0, crags = 0 } = kind?.growth ?? {}
    const bit = kind && {
      ...kind,
      x,
      y,
      town,
      fields: town || (cover < 70 && bushes < 20 && crags < 50),
      n: Array.from({ length: 24 }, random),
    }
    this.bits.set(key, bit)
    return bit
  }

  private drawBit(context: CanvasRenderingContext2D, bit: Bit) {
    const { x, y, n, palette, town, fields, growth } = bit
    const { cell, feet } = this
    const [one = 0, two = 0, three = 0, four = 0, five = 0, six = 0] = n
    const { pave = '', paveS = '', paveL = '', g4 = '', leaf = '' } = palette
    const grounds = town ? [pave, paveS, paveL] : bit.grounds
    context.fillStyle = grounds[Math.floor(one * grounds.length)] ?? ''
    if (fields && feet < WITH_FIELDS) {
      const [wide, tall] = [cell * (0.72 + two * 0.4), cell * (0.6 + three * 0.4)]
      context.save()
      context.translate(x, y)
      context.rotate(0.14 + Math.sin((x + y) / (cell * 5)) * 0.22)
      context.fillRect(-wide / 2, -tall / 2, wide, tall)
      if (feet < WITH_HOUSES && four < 0.45 && !town) {
        context.strokeStyle = g4
        context.globalAlpha = 0.18
        context.lineWidth = 3
        context.beginPath()
        for (let down = 10 - tall / 2; down < tall / 2; down += 12) {
          context.moveTo(4 - wide / 2, down)
          context.lineTo(wide / 2 - 4, down)
        }
        context.stroke()
        context.globalAlpha = 1
      }
      if (feet < WITH_THINGS) {
        context.strokeStyle = town ? paveS : leaf
        context.lineWidth = this.tree * 0.36
        context.strokeRect(-wide / 2, -tall / 2, wide, tall)
      }
      context.restore()
    } else blob(context, x, y, cell * (0.5 + two * 0.45), n)
    if (town || !growth) return
    if ((growth.crags ?? 0) > 50 && three < (growth.crags ?? 0) / 130) this.drawHill(context, bit)
    // From too high up to see a tree, woods are only a darker patch
    const woods = feet >= WITH_THINGS && feet < WITH_FIELDS && six < growth.cover / 260
    if (!woods) return
    context.fillStyle = leaf
    blob(context, x, y, cell * (0.3 + five * 0.35), n)
  }

  /** The dark side of a hill, and the light one */
  private drawHill(context: CanvasRenderingContext2D, { x, y, n: [, , , tall = 0] }: Bit) {
    const size = this.cell * (0.3 + tall * 0.35)
    for (const [colour, across, down] of [
      ['rgb(42 48 36 / 0.19)', 1, 0.5],
      ['rgb(255 255 255 / 0.14)', -0.7, 0.45],
    ] as const) {
      context.fillStyle = colour
      context.beginPath()
      context.moveTo(x, y - size * 0.6)
      context.lineTo(x + size * across, y + size * down)
      context.lineTo(x + size * 0.1, y + size * 0.35)
      context.fill()
    }
  }

  /** The road, the railway or the path they go along, drawn on the ground */
  private drawWay(context: CanvasRenderingContext2D, by: Going, path: Path2D) {
    const { bark = '', path: dust = '', rock = '', rockS = '' } = this.waysIn
    const stroke = (colour: string, width: number, dashes: number[] = []) => {
      context.setLineDash(dashes)
      context.strokeStyle = colour
      context.lineWidth = width
      context.stroke(path)
      context.setLineDash([])
    }
    if (by === 'walk') {
      stroke(mix(dust, rockS, 0.5), 30)
      return stroke(dust, 23)
    }
    if (by === 'road') {
      stroke(rockS, 30)
      stroke(rock, 23)
      return stroke('#fffdf7', 3, [16, 18])
    }
    context.lineCap = 'butt'
    stroke(dust, 34)
    stroke(bark, 26, [5, 9])
    stroke(mix(rockS, '#22332b', 0.6), 17)
    stroke(dust, 11)
    stroke(bark, 11, [5, 9])
    context.lineCap = 'round'
  }

  private get waysIn() {
    return this.lie.at(fromFlat(this.from))?.palette ?? this.lie.sea
  }

  /** The trees and houses on some bits of land, from the back to the front */
  private thingsOn(bits: Bit[]): Thing[] {
    // Fewer of them the higher up they look from
    const many = Math.max(0.25, Math.min(1, 1.2 - this.feet / WITH_THINGS))
    const things = bits.flatMap(({ x, y, n, town, growth, palette }): Thing[] => {
      const at = (k: number, over: number) => ({
        x: x + ((n[(8 + k * 2) % 24] as number) - 0.5) * this.cell * over,
        y: y + ((n[(9 + k * 2) % 24] as number) - 0.5) * this.cell * over,
      })
      const [crags, chance] = [growth?.crags ?? 0, n[7] as number]
      const lived = town || (crags < 50 && chance < 0.1)
      const houses = this.feet < WITH_HOUSES && lived ? (town ? 5 : 2) : 0
      const trees = town ? 1 : ((growth?.cover ?? 0) / 24) * (0.4 + chance)
      return [
        ...Array.from({ length: houses }, (_, k) => ({
          ...at(k + 3, 0.8),
          roof: this.lie.roofs[Math.floor((n[k] as number) * this.lie.roofs.length)],
          turn: ((n[k + 5] as number) - 0.5) * 1.1,
        })),
        ...Array.from({ length: Math.round(trees * many) }, (_, k) => ({
          ...at(k, 1.1),
          size: this.tree * (0.75 + (n[(k + 3) % 24] as number) * 0.6),
          palette,
        })),
      ]
    })
    return things
      .filter((thing) => this.isClear(thing.x, thing.y))
      .toSorted((one, other) => one.y - other.y)
  }

  /** Whether something could stand here, without being in the way they're going */
  private isClear(x: number, y: number): boolean {
    const clear = 22 + this.tree
    return !this.mine.some(({ points }) =>
      points.some((to, i) => i && fromLine([x, y], points[i - 1] as Point, to) < clear),
    )
  }

  private drawThing(context: CanvasRenderingContext2D, thing: Thing) {
    const { x, y } = thing
    context.fillStyle = 'rgb(28 44 28 / 0.25)'
    if ('size' in thing) {
      const { size, palette } = thing
      disc(context, x + size * 0.5, y + size * 0.55, size)
      context.fillStyle = palette.leafS ?? ''
      disc(context, x, y, size)
      context.fillStyle = palette.leaf ?? ''
      disc(context, x - size * 0.22, y - size * 0.24, size * 0.66)
      return
    }
    const wide = this.tree * 1.8
    const tall = wide * 0.66
    const [light = '', dark = ''] = thing.roof ?? []
    context.save()
    context.translate(x, y)
    context.rotate(thing.turn)
    context.fillRect(5 - wide / 2, 6 - tall / 2, wide, tall)
    context.fillStyle = dark
    context.fillRect(-wide / 2, -tall / 2, wide, tall)
    context.fillStyle = light
    context.fillRect(-wide / 2, -tall / 2, wide, tall / 2)
    context.restore()
  }
}

type Thing = { x: number; y: number } & (
  | { size: number; palette: Kind['palette'] }
  | { roof: [string, string] | undefined; turn: number }
)

/** The squares of a grid that are on a piece of ground, and a few round it that could reach in */
function cells(x: number, y: number, wide: number, tall: number): [number, number][] {
  const all: [number, number][] = []
  for (let j = Math.floor(y / tall) - 2; j * tall < y + TILE + 2 * tall; j++)
    for (let i = Math.floor(x / wide) - 2; i * wide < x + TILE + 2 * wide; i++) all.push([i, j])
  return all
}

/** The pieces of ground round a point */
function inView(x: number, y: number, wide: number, tall: number): [number, number][] {
  const all: [number, number][] = []
  for (let ty = Math.floor((y - tall) / TILE); ty * TILE < y + tall; ty++)
    for (let tx = Math.floor((x - wide) / TILE); tx * TILE < x + wide; tx++) all.push([tx, ty])
  return all
}

export function pathOf(points: Point[]): Path2D {
  const path = new Path2D()
  points.forEach((point, i) => {
    if (i) path.lineTo(...point)
    else path.moveTo(...point)
  })
  return path
}

function disc(context: CanvasRenderingContext2D, x: number, y: number, radius: number) {
  context.beginPath()
  context.arc(x, y, radius, 0, 2 * Math.PI)
  context.fill()
}

/** A rough patch of ground */
function blob(context: CanvasRenderingContext2D, x: number, y: number, size: number, n: number[]) {
  context.beginPath()
  for (let i = 0; i < 8; i++) {
    const far = size * (0.7 + (n[10 + i] as number) * 0.5)
    const turn = (i / 8) * 2 * Math.PI
    context.lineTo(x + Math.cos(turn) * far, y + Math.sin(turn) * far * 0.8)
  }
  context.fill()
}

/** How far a point is from the line between two others */
function fromLine([x, y]: Point, [ax, ay]: Point, [bx, by]: Point): number {
  const long = (bx - ax) ** 2 + (by - ay) ** 2
  const t = long
    ? Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / long))
    : 0
  return Math.hypot(ax + (bx - ax) * t - x, ay + (by - ay) * t - y)
}
