import { el } from '@far-afield/ui/dom'
import type { LonLat } from '@far-afield/world-data/types'
import { Surface } from './canvas.ts'
import type { Context } from './context.ts'
import { GlobeView } from './globe.ts'
import { along, Globe, kmAlong, midst, soFar } from './projection.ts'
import { isCalm } from './settings.ts'
import { shapesOf } from './shapes.ts'

type Place = { name: string; at: LonLat }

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

/** The biggest the globe gets, because the edges of countries are only so detailed */
const CLOSEST = 6000

/** How much of a flight the view takes to get closer or further away at a stop */
const EASE = 0.16

/**
 * How big the globe is some of the way there, when each leg fits the window on its own. However
 * far they're going, it covers the window, so nobody's looking at the whole world from space.
 */
export function sizeAt(part: number, stops: LonLat[], width: number, height: number): number {
  const whole = kmAlong(stops) || 1
  const cover = Math.hypot(width, height) / 2
  const sizes = stops
    .slice(1)
    .map((to, i) => Math.max(cover, fitting(along([stops[i] as LonLat, to]), width, height)))
  let size = Math.log(sizes[0] ?? 1)
  for (let i = 1; i < sizes.length; i++) {
    const stop = kmAlong(stops.slice(0, i + 1)) / whole
    const t = Math.max(0, Math.min(1, (part - stop) / EASE + 0.5))
    size += (Math.log(sizes[i] as number) - Math.log(sizes[i - 1] as number)) * t * t * (3 - 2 * t)
  }
  return Math.exp(size)
}

/**
 * The world turning beneath them as they fly through some places, with a dot in the middle for
 * where they are. It's as close as it can be with the leg they're on in the window. For anyone who wants things still, the world stays put and the dot moves.
 */
export function flightGlobe(
  { guide, outlines }: Pick<Context, 'guide' | 'outlines'>,
  places: Place[],
) {
  const names = places.map(({ name }) => name)
  const canvas = el('canvas')
  canvas.setAttribute('role', 'img')
  canvas.setAttribute('aria-label', `A map of the flight from ${names[0]} to ${names.at(-1)}`)
  const map = el('div', { className: 'chart' }, canvas)
  const surface = new Surface(canvas)
  const view = new GlobeView(surface, guide.world, shapesOf(outlines().world))
  const stops = places.map(({ at }) => at)
  const way = along(stops)
  let part = 0

  surface.draw = () => {
    const { globe } = view
    const { width, height } = surface
    const come = soFar(way, part)
    const here = come.at(-1) as LonLat
    const still = isCalm()
    globe.centre = still ? midst([way[0] as LonLat, way.at(-1) as LonLat]) : here
    view.fit(still ? fitting(way, width, height) : sizeAt(part, stops, width, height))
    view.draw()
    const { context } = surface
    context.globalAlpha = 0.5
    surface.lines([{ path: globe.line(way), by: 'a' }], 2)
    context.globalAlpha = 1
    surface.lines([{ path: globe.line(come), by: 'a' }], 4.5)
    const near = places.flatMap(({ name, at }) => {
      const [x, y, z] = globe.project(...at)
      return z > 0 ? [{ name, x, y }] : []
    })
    for (const { x, y } of near) surface.dot(x, y, 5, surface.colours.ink)
    const [x, y] = globe.project(...here)
    surface.dot(x, y, 9, surface.colours['by-air'])
    for (const { name, x, y } of near) surface.label(name, x, y + 27, 16, 700)
  }

  return {
    map,
    /** Go as far along the way as this, from 0 to 1 */
    fly(come: number) {
      part = come
      surface.redraw(true)
    },
  }
}
