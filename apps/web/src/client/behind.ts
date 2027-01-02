import type { Guide } from '@far-afield/game/data'
import { el } from '@far-afield/ui/dom'
import { drawArea } from './area-scene.ts'
import { isCalm } from './settings.ts'

/** How long the next town takes to slide in, in milliseconds */
const SLIDE = 320

/**
 * The town behind each step of starting, as it is in the game. It fills the screen, and stays just as
 * it is from one step to the next until someone picks another.
 */
export function townBehind(
  guide: Guide,
  /** The first in the list is the one that everybody sees, and it changes with each release */
  first = guide.starts[0]?.town.id ?? '',
) {
  const element = el('div', { className: 'view' })
  let at = first

  function picture(): HTMLCanvasElement {
    const canvas = el('canvas')
    canvas.setAttribute('role', 'img')
    canvas.setAttribute('aria-label', `${guide.say.place(at)}, as it is in the game`)
    const sharp = Math.min(2, devicePixelRatio || 1)
    const { width, height } = element.getBoundingClientRect()
    canvas.width = Math.round(width * sharp)
    canvas.height = Math.round(height * sharp)
    // The styles know how much of it the heading and the panel for picking a town cover
    const { paddingTop, paddingBottom } = getComputedStyle(element)
    const covered = (edge: string) => (Number.parseFloat(edge) || 0) * sharp
    drawArea(canvas, guide, at, true, {
      top: covered(paddingTop),
      bottom: covered(paddingBottom),
    })
    return canvas
  }

  let drawn = ''
  const now = () => `${at} ${element.clientWidth}x${element.clientHeight}`
  new ResizeObserver(() => {
    // It's taken out and put back at each step, which isn't a reason to draw it again
    if (!element.clientWidth || !element.clientHeight || now() === drawn) return
    drawn = now()
    element.replaceChildren(picture())
  }).observe(element)

  return {
    element,
    get town() {
      return at
    },
    /** Go to another town, which comes in from the side it's on */
    show(town: string, by: number) {
      at = town
      if (!element.clientWidth) return
      drawn = now()
      const [old, next] = [element.lastElementChild, picture()]
      element.replaceChildren(...(old ? [old] : []), next)
      if (isCalm() || !old) return old?.remove()
      const slide = (each: Element, from: number, to: number) =>
        each.animate([{ transform: `translateX(${from}%)` }, { transform: `translateX(${to}%)` }], {
          duration: SLIDE,
          easing: 'cubic-bezier(0.3, 0, 0.2, 1)',
          fill: 'both',
        })
      slide(old, 0, -100 * by)
      slide(next, 100 * by, 0).finished.then(
        () => old.remove(),
        () => {},
      )
    },
  }
}
export type TownBehind = ReturnType<typeof townBehind>
