import { painted } from '@far-afield/drawing/built'
import { paint } from '@far-afield/drawing/pen'
import { type Facing, person } from '@far-afield/drawing/person'
import { MODES } from '@far-afield/game/trips'
import type { Journey } from '@far-afield/game/ways'
import { el } from '@far-afield/ui/dom'
import type { LonLat } from '@far-afield/world-data/types'
import { Surface, wayColour } from './canvas.ts'
import type { Context } from './context.ts'
import { GlobeView } from './globe.ts'
import { facing, fitting, type Leg, legsOf, shownAt, sizeAt, whereAt } from './legs.ts'
import { midst } from './projection.ts'
import { isCalm } from './settings.ts'
import { shapesIn } from './shapes.ts'

/** How big a vehicle is on the screen from above and from the side, and how big its picture is */
const SIZES = { up: 60, right: 84 }
const PICTURE = 64
/** How big they are when they walk, and how many steps they take */
const WALKER = 0.8
const STEPS = 16

/**
 * The world turning beneath them as they travel, with the plane, the 4x4 or the boat they're in
 * in the middle. It's as close as it can be with the leg they're on in the window. For anyone who
 * wants things still, the world stays put and the vehicle moves.
 */
export function crossingGlobe(
  { guide, outlines, me }: Pick<Context, 'guide' | 'outlines' | 'me'>,
  to: Journey,
) {
  const { places } = to
  const canvas = el('canvas')
  canvas.setAttribute('role', 'img')
  canvas.setAttribute(
    'aria-label',
    `A map of the way from ${places[0]?.name} to ${places.at(-1)?.name}`,
  )
  const map = el('div', { className: 'chart' }, canvas)
  const surface = new Surface(canvas)
  const here = outlines()
  const view = new GlobeView(surface, guide.world, shapesIn(here.world))
  view.closer = Object.fromEntries(
    Object.entries(here.places).map(([id, { outline }]) => [id, shapesIn(outline)]),
  )
  const legs = legsOf(to)
  const whole = legs.flatMap(({ way }) => way)
  let part = 0

  const draw = (path: LonLat[], { by }: Leg, width: number) =>
    surface.lines([{ path: view.globe.line(path), by: MODES[by] }], width)

  surface.draw = () => {
    const { globe } = view
    const { context, colours, width, height } = surface
    const { leg, come } = whereAt(legs, part)
    const at = come.at(-1) as LonLat
    const still = isCalm()
    globe.centre = still ? midst([whole[0] as LonLat, whole.at(-1) as LonLat]) : at
    view.fit(still ? fitting(whole, width, height) : sizeAt(legs, part, width, height))
    view.draw()
    context.globalAlpha = 0.5
    for (const each of legs) draw(each.way, each, 2)
    context.globalAlpha = 1
    for (const each of legs.slice(0, legs.indexOf(leg))) draw(each.way, each, 4.5)
    draw(come, leg, 4.5)
    const near = places.flatMap(({ name, at }) => {
      const [x, y, z] = globe.project(...at)
      return name && z > 0 ? [{ name, x, y }] : []
    })
    for (const { x, y } of near) surface.dot(x, y, 5, colours.ink)
    drawVehicle(leg, come)
    for (const { name, x, y } of near) surface.label(name, x, y + 27, 16, 700)
  }

  /** Them, as they look now, with their feet on the way */
  function drawWalker(x: number, y: number, east: number, north: number) {
    const { context } = surface
    const facing: Facing =
      Math.abs(east) > Math.abs(north) ? (east < 0 ? 'W' : 'E') : north > 0 ? 'N' : 'S'
    const step = isCalm() || part >= 1 ? 0 : 1 + (Math.floor(part * STEPS) % 4)
    const { marks, palette } = person(guide.world.people, me.looks, { facing, step })
    context.save()
    context.translate(x, y)
    context.scale(WALKER, WALKER)
    paint(context, marks, palette)
    context.restore()
  }

  function drawVehicle({ way, by }: Leg, come: LonLat[]) {
    const { context, colours } = surface
    const [x, y] = view.globe.project(...(come.at(-1) as LonLat))
    const [back, ahead] = facing(way, come)
    if (by === 'walk') return drawWalker(x, y, ahead[0] - back[0], ahead[1] - back[1])
    const vehicle = guide.world.vehicles?.[by]
    const marks = vehicle && guide.world.pictures[vehicle.picture]
    // Older world data has no pictures of them
    if (!marks) return surface.dot(x, y, 9, colours[wayColour(MODES[by])])
    const [ax = 0, ay = 0] = view.globe.project(...back)
    const [bx = 0, end = 0] = view.globe.project(...ahead)
    const size = (SIZES[vehicle.faces] / PICTURE) * shownAt(legs, part)
    context.save()
    context.translate(x, y)
    if (vehicle.faces === 'up') context.rotate(Math.atan2(end - ay, bx - ax) + Math.PI / 2)
    else if (bx < ax) context.scale(-1, 1)
    context.scale(size, size)
    context.translate(-PICTURE / 2, -PICTURE / 2)
    paint(context, painted(marks, {}), {})
    context.restore()
  }

  return {
    map,
    /** Go as far along the way as this, from 0 to 1. Gives back the leg that's on */
    move(come: number) {
      part = come
      surface.redraw(true)
      return whereAt(legs, part).leg
    },
  }
}
