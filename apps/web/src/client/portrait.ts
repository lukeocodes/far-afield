import { paint } from '@far-afield/drawing/pen'
import type { Looks } from '@far-afield/drawing/person'
import { type Facing, person } from '@far-afield/drawing/person'
import { el } from '@far-afield/ui/dom'
import type { People } from '@far-afield/world-data/types'

/** Someone's portrait, to show how they look */
export function portrait(
  people: People,
  looks: Looks,
  { size = 220, facing = 'SE' as Facing, close = false } = {},
): HTMLCanvasElement {
  const canvas = el('canvas', { width: size * 2, height: size * 2, className: 'portrait' })
  const context = canvas.getContext('2d') as CanvasRenderingContext2D
  const { marks, palette } = person(people, looks, { facing })
  const k = (size * 2) / (close ? 74 : 146)
  context.setTransform(k, 0, 0, k, size, size * (close ? 3.7 : 1.88))
  paint(context, marks, palette)
  canvas.setAttribute('aria-hidden', 'true')
  return canvas
}
