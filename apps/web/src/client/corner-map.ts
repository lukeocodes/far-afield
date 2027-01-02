import { el } from '@far-afield/ui/dom'
import { type Colours, wayColour } from './canvas.ts'
import { comeAlong, type Leg, MODE, pointAt } from './legs.ts'
import type { Lie } from './lie.ts'
import { flatAt, type Point } from './projection.ts'
import { boundsOf } from './shapes.ts'
import { pathOf } from './terrain.ts'

/** How much room there is round the way, next to how long it is, and the least, in degrees */
const ROOM = 0.35
const LEAST = 0.25
/** How wide somewhere has to be to have a border, in pixels */
const SMALL = 8

/** All of the way on a small map, with a dot where they've got to */
export function cornerMap(lie: Lie, legs: Leg[], isOpen: (id: string) => boolean) {
  const canvas = el('canvas', { className: 'whole-way' })
  canvas.setAttribute('aria-hidden', 'true')
  let sheet: HTMLCanvasElement | undefined
  let put = (point: Point): Point => point
  let dots = 1

  const print = () => {
    const [wide, tall] = [canvas.clientWidth, canvas.clientHeight]
    dots = Math.min(3, devicePixelRatio || 1)
    canvas.width = Math.round(wide * dots)
    canvas.height = Math.round(tall * dots)
    put = fitted(
      legs.flatMap(({ line }) => line),
      wide,
      tall,
    )
    sheet = document.createElement('canvas')
    sheet.width = canvas.width
    sheet.height = canvas.height
    const context = sheet.getContext('2d') as CanvasRenderingContext2D
    context.scale(dots, dots)
    const colour = coloursOf(canvas)
    context.fillStyle = colour('sea')
    context.fillRect(0, 0, wide, tall)
    context.lineJoin = context.lineCap = 'round'
    context.lineWidth = 0.7
    const from = legs[0]?.line[0]?.[0] ?? 0
    for (const { id, rings, bounds } of lie.shapes) {
      context.beginPath()
      for (const ring of rings) {
        const [west, , east] = boundsOf([ring])
        const turn = 360 * Math.round((from - (west + east) / 2) / 360)
        for (let i = 0; i < ring.length; i += 2)
          context[i ? 'lineTo' : 'moveTo'](
            ...put(flatAt((ring[i] as number) + turn, ring[i + 1] as number)),
          )
        context.closePath()
      }
      const inside = colour(isOpen(id) ? 'open' : 'locked')
      context.fillStyle = inside
      // A border would cover most of somewhere this small
      const across = put([bounds[2], 0])[0] - put([bounds[0], 0])[0]
      context.strokeStyle = across < SMALL ? inside : colour('line')
      context.fill('evenodd')
      context.stroke()
    }
    for (const { line, by } of legs) {
      const path = pathOf(line.map(put))
      context.strokeStyle = colour('halo')
      context.lineWidth = 5
      context.stroke(path)
      context.setLineDash([0.1, 5])
      context.strokeStyle = colour(wayColour(MODE[by]))
      context.lineWidth = 2.6
      context.stroke(path)
      context.setLineDash([])
    }
    const stops = [legs[0]?.line[0], ...legs.map(({ line }) => line.at(-1))]
    for (const stop of stops) if (stop) spot(context, put(stop), 3.4, colour('ink'), colour('halo'))
  }

  return {
    canvas,
    /** Show that they've come this far along a leg, from 0 to 1 */
    move(leg: Leg, come: number) {
      if (!canvas.clientWidth) return
      if (canvas.width !== Math.round(canvas.clientWidth * dots) || !sheet) print()
      const context = canvas.getContext('2d') as CanvasRenderingContext2D
      context.setTransform(1, 0, 0, 1, 0, 0)
      context.drawImage(sheet as HTMLCanvasElement, 0, 0)
      context.scale(dots, dots)
      context.lineJoin = context.lineCap = 'round'
      const colour = coloursOf(canvas)
      for (const each of legs.slice(0, legs.indexOf(leg) + 1)) {
        context.strokeStyle = colour(wayColour(MODE[each.by]))
        context.lineWidth = 3.4
        context.stroke(pathOf(comeAlong(each, each === leg ? come : 1).map(put)))
      }
      spot(context, put(pointAt(leg, come)), 5.5, colour(wayColour(MODE[leg.by])), colour('halo'))
    },
  }
}

const coloursOf = (canvas: HTMLCanvasElement) => {
  const style = getComputedStyle(canvas)
  return (name: keyof Colours) => style.getPropertyValue(`--${name}`).trim()
}

function spot(
  context: CanvasRenderingContext2D,
  at: Point,
  radius: number,
  inside: string,
  edge: string,
) {
  context.beginPath()
  context.arc(...at, radius, 0, 2 * Math.PI)
  context.fillStyle = inside
  context.fill()
  context.lineWidth = 2
  context.strokeStyle = edge
  context.stroke()
}

/** What puts a whole way in the middle of a map this big, with room round it */
function fitted(points: Point[], wide: number, tall: number): (point: Point) => Point {
  const [left, top, right, bottom] = boundsOf([Float32Array.from(points.flat())])
  const long = Math.max(right - left, bottom - top, LEAST)
  const room = long * ROOM
  const k = Math.min(wide / (right - left + room), tall / (bottom - top + room))
  const [x, y] = [(left + right) / 2, (top + bottom) / 2]
  return (point) => [wide / 2 + (point[0] - x) * k, tall / 2 + (point[1] - y) * k]
}
