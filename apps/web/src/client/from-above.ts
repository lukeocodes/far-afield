import { painted } from '@far-afield/drawing/built'
import { dice, paint } from '@far-afield/drawing/pen'
import { type Facing, person } from '@far-afield/drawing/person'
import type { Going, Journey } from '@far-afield/game/ways'
import { el } from '@far-afield/ui/dom'
import { momentAt } from '@far-afield/world/clock'
import { Surface, wayColour } from './canvas.ts'
import type { Context } from './context.ts'
import { cornerMap } from './corner-map.ts'
import {
  closeAt,
  comeAlong,
  headingAt,
  type Leg,
  legsOf,
  MODE,
  pointAt,
  shownAt,
  smooth,
  whereAt,
} from './legs.ts'
import { lieOf } from './lie.ts'
import { overLand } from './overland.ts'
import { flatAt, type Point } from './projection.ts'
import { isCalm } from './settings.ts'
import { shapesIn } from './shapes.ts'
import { pathOf, Terrain } from './terrain.ts'

/** How big a vehicle is on the screen, on a phone. It's bigger where there's more room */
const SIZES: Record<Going, number> = { flight: 150, road: 135, train: 150, ferry: 165, walk: 140 }
const BIGGER = 1.26
/** How big its picture is, and how tall someone walking is in theirs */
const PICTURE = 64
const TALL = 142
/** How long each step takes, in milliseconds */
const STEP = 150
/** Where the vehicle is, down the screen. It's lower than the middle, out from under the words */
const DOWN = 0.56
/** How much of a flight goes on climbing, and on landing, and how much closer the ground is then */
const CLIMB = 0.12
const LOW = 1.45
/** How high the lowest cloud is, and where it gets thicker, in feet */
const CLOUD = 5000
const THICK = 10_000

type Shared = Pick<Context, 'guide' | 'outlines' | 'me' | 'now'>

/**
 * The land below them as they travel, with whatever they're in over the middle of it, and all of
 * the way on a small map in the corner. The higher up they are, the less there is to see. For
 * anyone who wants things still, only the small map changes.
 */
export function fromAbove({ guide, outlines, me, now }: Shared, to: Journey) {
  const here = outlines()
  const close = Object.values(here.places).flatMap(({ outline }) => shapesIn(outline))
  const journey = overLand(to, close)
  const legs = legsOf(journey)
  const { world } = guide
  const { day } = momentAt(now(), me.waited, world.minutesPerGameDay, to.places[0]?.at ?? [0, 0])
  const lie = lieOf({ guide, outlines }, day)
  const stops = to.places.filter(({ name }) => name)
  const open = new Set(world.places.filter((each) => each.open).map(({ id }) => id))
  const small = cornerMap(lie, legs, (id) => open.has(id) || guide.maps.has(id))
  const canvas = el('canvas')
  canvas.setAttribute('role', 'img')
  canvas.setAttribute(
    'aria-label',
    `The land on the way from ${stops[0]?.name} to ${stops.at(-1)?.name}, from above`,
  )
  const map = el('div', { className: 'chart' }, canvas, small.canvas)
  const surface = new Surface(canvas)
  surface.sharpest = 2
  // Legs at one height share their ground
  const grounds = new Map<number, Terrain>()
  const groundOf = ({ feet }: Leg): Terrain => {
    const ground = grounds.get(feet) ?? new Terrain(lie, feet, legs)
    grounds.set(feet, ground)
    return ground
  }
  let part = 0

  surface.draw = () => {
    const { context, width, height } = surface
    const calm = isCalm()
    const { leg, come: reached } = whereAt(legs, part)
    small.move(leg, reached)
    const shown = calm ? (leg.begins + leg.ends) / 2 : part
    const come = calm ? 0.5 : reached
    const at = pointAt(leg, come)
    const lift = leg.by === 'flight' ? liftAt(come) : 1
    const scale = closeAt(legs, shown) * (LOW - (LOW - 1) * lift)
    const middle: Point = [width / 2, height * DOWN]
    const put = ([x, y]: Point): Point => [
      middle[0] + (x - at[0]) * scale,
      middle[1] + (y - at[1]) * scale,
    ]
    const ground = (each: Leg, alpha: number) => {
      const terrain = groundOf(each)
      const zoom = scale / terrain.scale
      context.save()
      context.globalAlpha = alpha
      context.translate(...middle)
      context.scale(zoom, zoom)
      terrain.draw(context, terrain.put(at), width / 2 / zoom + 8, (height * DOWN) / zoom)
      context.restore()
    }
    ground(leg, 1)
    // The last leg's ground fades into this one's
    const last = legs[legs.indexOf(leg) - 1]
    const fade = last ? 1 - (shown - leg.begins) / FADE : 0
    if (last && fade > 0) ground(last, fade)
    drawWays(leg, come, put)
    const near = stops
      .map(({ name, at }) => ({ name, at: put(beside(flatAt(...at), legs)) }))
      .filter(({ at: [x, y] }) => x > -200 && x < width + 200 && y > -60 && y < height + 60)
    for (const { at } of near) surface.dot(...at, 8, surface.colours.ink)
    if (leg.by !== 'flight') drawVehicle(leg, come, shown, middle, calm)
    const big = width > height
    for (const { name, at } of near) surface.label(name, at[0], at[1] + 40, big ? 24 : 20, 750)
    drawCloud(leg, groundOf(leg).put(at), middle, lift)
    if (leg.by === 'flight') drawVehicle(leg, come, shown, middle, calm)
    if (calm) return
    const ahead = pointAt(leg, come + 0.06)
    const next = groundOf(leg)
    next.ready(next.put(ahead), width / 2, height * DOWN)
    // Have the ground at the next stop ready too, a piece at a time
    const after = legs[legs.indexOf(leg) + 1]
    if (after && come > 0.5)
      groundOf(after).ready(groundOf(after).put(pointAt(after, 0)), width / 2, height * DOWN)
  }

  /** All of the way, dotted, with what they've come along drawn in */
  function drawWays(leg: Leg, come: number, put: (point: Point) => Point) {
    const { context, colours } = surface
    context.save()
    context.lineCap = context.lineJoin = 'round'
    const stroke = (path: Path2D, colour: string, width: number, dashes: number[] = []) => {
      context.setLineDash(dashes)
      context.strokeStyle = colour
      context.lineWidth = width
      context.stroke(path)
    }
    const dots = [0.1, 17]
    for (const { line } of legs) {
      const path = pathOf(line.map(put))
      stroke(path, 'rgb(34 51 43 / 0.5)', 10, dots)
      stroke(path, colours.halo, 7, dots)
    }
    for (const each of legs.slice(0, legs.indexOf(leg) + 1)) {
      const path = pathOf(comeAlong(each, each === leg ? come : 1).map(put))
      const isWalk = each.by === 'walk'
      stroke(path, colours.halo, isWalk ? 13 : 10, isWalk ? dots : [])
      stroke(path, colours[wayColour(MODE[each.by])], isWalk ? 9 : 5.5, isWalk ? dots : [])
    }
    context.restore()
  }

  function drawVehicle(leg: Leg, come: number, shown: number, [x, y]: Point, calm: boolean) {
    const { context, colours, width, height } = surface
    const { by } = leg
    const lift = by === 'flight' ? 0.6 + 0.4 * liftAt(come) : 1
    const size = SIZES[by] * (width > height ? BIGGER : 1) * lift * shownAt(legs, shown)
    if (size < 1) return
    const vehicle = by === 'walk' ? undefined : world.vehicles?.[by]
    const marks = vehicle && world.pictures[vehicle.picture]
    context.save()
    context.translate(x, y)
    if (by === 'walk') drawWalker(leg, come, size / TALL, calm)
    // Older world data has no pictures of them
    else if (!marks) surface.dot(0, 0, 9, colours[wayColour(MODE[by])])
    else if (vehicle.faces === 'up') {
      const [right, down] = headingAt(leg, come)
      const turn = Math.atan2(down, right) + Math.PI / 2
      // Its shadow is on the ground, which is further off the higher it is
      for (const isShadow of [true, false]) {
        context.save()
        if (isShadow) {
          context.translate(size * 0.16, size * 0.22)
          context.globalAlpha = 0.22
          context.filter = 'brightness(0)'
        }
        context.rotate(turn)
        context.scale(size / PICTURE, size / PICTURE)
        context.translate(-PICTURE / 2, -PICTURE / 2)
        paint(context, painted(marks, {}), {})
        context.restore()
      }
    } else {
      if (headingAt(leg, come, 0.04)[0] < 0) context.scale(-1, 1)
      shadow(size * 0.5, size * 0.09, size * 0.3)
      context.scale(size / PICTURE, size / PICTURE)
      context.translate(-PICTURE / 2, -PICTURE / 2)
      paint(context, painted(marks, {}), {})
    }
    context.restore()
  }

  /** Them, as they look now, with their feet on the way */
  function drawWalker(leg: Leg, come: number, size: number, calm: boolean) {
    const [right, down] = headingAt(leg, come, 0.04)
    const sideways = Math.abs(right) > Math.abs(down)
    const facing: Facing = sideways ? (right < 0 ? 'W' : 'E') : down < 0 ? 'N' : 'S'
    const isStill = calm || part <= 0 || part >= 1
    const step = isStill ? 0 : 1 + (Math.floor((part * lasts) / STEP) % 4)
    const { marks, palette } = person(world.people, me.looks, { facing, step })
    shadow(34 * size, 10 * size, 2 * size)
    surface.context.scale(size, size)
    paint(surface.context, marks, palette)
  }

  function shadow(wide: number, tall: number, down: number) {
    const { context } = surface
    context.fillStyle = 'rgb(34 51 43 / 0.28)'
    context.beginPath()
    context.ellipse(0, down, wide, tall, 0, 0, 2 * Math.PI)
    context.fill()
  }

  /** Cloud between them and the ground, which goes by a little faster than it */
  function drawCloud({ feet }: Leg, at: Point, middle: Point, lift: number) {
    if (feet <= CLOUD) return
    const { context, colours, width, height } = surface
    const thick = Math.min(1, (feet - CLOUD) / (THICK * 2 - CLOUD))
    const cell = 430 - 130 * thick
    const [x, y] = [at[0] * 1.3, at[1] * 1.3]
    context.save()
    context.fillStyle = colours.halo
    for (let i = Math.floor((x - width) / cell); i * cell < x + width; i++)
      for (let j = Math.floor((y - height) / cell); j * cell < y + height; j++) {
        const random = dice(i * 613 + j * 7919)
        if (random() > 0.35 + 0.4 * thick) continue
        const left = middle[0] + i * cell - x + random() * cell
        const top = middle[1] + j * cell - y + random() * cell
        const size = 85 + random() * 120
        context.globalAlpha = (0.24 + 0.26 * thick + random() * 0.18) * lift
        context.beginPath()
        for (const [across, down, wide] of PUFFS) {
          const [px, py, r] = [left + across * size, top + down * size, wide * size]
          context.moveTo(px + r, py)
          context.ellipse(px, py, r, r * 0.7, 0, 0, 2 * Math.PI)
        }
        context.fill()
      }
    context.restore()
  }

  const lasts = legs.reduce((sum, leg) => sum + leg.lasts, 0)
  return {
    map,
    /** How long it takes to go all the way, in milliseconds */
    lasts,
    /** Go as far along the way as this, from 0 to 1. Gives back the leg that's on */
    move(come: number) {
      part = come
      surface.redraw(true)
      return whereAt(legs, part).leg
    },
  }
}

/** How much of a journey one leg's ground takes to fade into the next one's */
const FADE = 0.05
/** The round parts of a cloud: how far across, how far down and how big */
const PUFFS = [
  [-0.7, 0.1, 0.42],
  [-0.2, -0.14, 0.58],
  [0.4, 0, 0.5],
  [0.9, 0.14, 0.34],
] as const

/** How high a plane is some of the way there, from 0 on the ground to 1 */
const liftAt = (come: number) =>
  smooth(Math.min(1, come / CLIMB)) * smooth(Math.min(1, (1 - come) / CLIMB))

/** The same place, on the side of the world that the way goes over */
function beside([x, y]: Point, legs: Leg[]): Point {
  const near = legs.flatMap(({ line }) => [line[0] as Point, line.at(-1) as Point])
  const turns = near.map(([to]) => 360 * Math.round((to - x) / 360))
  const turn = turns.find((each, i) => Math.abs(x + each - (near[i] as Point)[0]) < 0.001)
  return [x + (turn ?? 0), y]
}
