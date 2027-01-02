import type { Guide } from '@far-afield/game/data'
import { button, el } from '@far-afield/ui/dom'
import { drawArea } from './area-scene.ts'
import type { Context } from './context.ts'
import { cutOut } from './cut-out.ts'
import { icon } from './icons.ts'
import { keyed } from './reach.ts'
import { isCalm } from './settings.ts'

/** How long the next town takes to slide in, in milliseconds */
const SLIDE = 320
/** The dark of an animal nobody's photographed yet */
const SHAPE = '#1c2a22'

/**
 * Where someone looks round each country before they pick one to start in: its town as it is in the
 * game, and a few of the animals there. The arrows go to the next, and so do a swipe and the keys
 * that turn a page.
 */
export function startPicker(
  { guide, drawings }: Pick<Context, 'guide' | 'drawings'>,
  /** Start there. What it throws is for them to read */
  choose: (town: string) => Promise<void>,
  /** What went wrong, in words */
  problemOf: (error: unknown) => string,
) {
  const { starts } = guide
  let at = 0
  let busy = false
  let frame = 0
  const view = el('div', { className: 'view' })
  const town = el('h3')
  const country = el('p', { className: 'country' })
  const about = el('p', { className: 'about' })
  const problem = el('p', { className: 'problem' })
  problem.setAttribute('role', 'status')
  const dots = el('div', { className: 'dots' }, ...starts.map(() => el('span')))
  dots.setAttribute('aria-hidden', 'true')
  const lives = el('ul', { className: 'lives-there', ariaLabel: 'Some of the animals there' })
  const words = el('div', { className: 'which' }, town, country)
  words.setAttribute('aria-live', 'polite')

  const arrow = (name: string, by: number, action: string) => {
    const made = button('', () => turn(by), by < 0 ? 'before' : 'after')
    made.append(icon('back'))
    made.ariaLabel = name
    return keyed(made, action)
  }
  const before = arrow('Previous country', -1, 'pageup')
  const after = arrow('Next country', 1, 'pagedown')
  const start = button('', () => void go(), 'main')
  const panel = el(
    'div',
    { className: 'panel-over' },
    before,
    words,
    after,
    dots,
    el('div', { className: 'about-there' }, about, problem),
    lives,
    start,
    el('p', { className: 'later', textContent: 'You can travel to the others later.' }),
  )
  const element = el('div', { className: 'starting' }, view, panel)

  /** The town's landmark, in whatever the heading and the panel leave clear */
  function picture(): HTMLCanvasElement {
    const canvas = el('canvas')
    const name = starts[at]?.town.name ?? ''
    canvas.setAttribute('role', 'img')
    canvas.setAttribute('aria-label', `${name}, as it is in the game`)
    const sharp = Math.min(2, devicePixelRatio || 1)
    const box = view.getBoundingClientRect()
    canvas.width = Math.round(box.width * sharp)
    canvas.height = Math.round(box.height * sharp)
    const heading = element.closest('.sheet')?.querySelector('header')?.getBoundingClientRect()
    const top = Math.max(0, (heading?.bottom ?? box.top) - box.top)
    const bottom = Math.max(0, box.bottom - panel.getBoundingClientRect().top)
    const id = starts[at]?.town.id
    if (id) drawArea(canvas, guide, id, true, { top: top * sharp, bottom: bottom * sharp })
    return canvas
  }

  function animals() {
    lives.replaceChildren(
      ...(starts[at]?.animals ?? []).map((animal) => {
        const canvas = el('canvas', { width: 128, height: 128 })
        canvas.setAttribute('aria-hidden', 'true')
        cutOut(canvas, animal, drawings, SHAPE)
        return el('li', {}, canvas, animal.name)
      }),
    )
    lives.hidden = !lives.childElementCount
  }

  function fill() {
    const now = starts[at]
    if (!now) return
    town.textContent = now.town.name
    country.textContent = now.country
    about.textContent = aboutOf(guide, now.town.id)
    problem.textContent = ''
    start.textContent = `Start in ${now.town.name}`
    ;[...dots.children].forEach((dot, i) => {
      dot.classList.toggle('on', i === at)
    })
    animals()
  }

  /** Go round to the next one, which comes in from the side it's on */
  function turn(by: number) {
    if (busy || starts.length < 2) return
    at = (at + by + starts.length) % starts.length
    fill()
    // Drawing a town takes a moment, so its words come first
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => show(by))
    })
  }

  function show(by: number) {
    if (!view.clientWidth) return
    const [old, next] = [view.lastElementChild, picture()]
    view.replaceChildren(...(old ? [old] : []), next)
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
  }

  async function go() {
    const now = starts[at]
    if (!now || busy) return
    busy = true
    for (const each of [before, after, start]) each.disabled = true
    problem.textContent = `Loading ${guide.say.place(now.town.name)}…`
    try {
      await choose(now.town.id)
    } catch (error) {
      problem.textContent = problemOf(error)
      for (const each of [before, after, start]) each.disabled = false
      start.focus()
    }
    busy = false
  }

  let drawn = ''
  new ResizeObserver(() => {
    const size = `${view.clientWidth}x${view.clientHeight}`
    if (!view.clientWidth || !view.clientHeight || size === drawn) return
    drawn = size
    view.replaceChildren(picture())
  }).observe(view)

  let from: { x: number; y: number } | undefined
  element.addEventListener('pointerdown', ({ pointerType, clientX: x, clientY: y }) => {
    from = pointerType === 'mouse' ? undefined : { x, y }
  })
  element.addEventListener('pointercancel', () => {
    from = undefined
  })
  element.addEventListener('pointerup', ({ clientX, clientY }) => {
    if (!from) return
    const [dx, dy] = [clientX - from.x, clientY - from.y]
    from = undefined
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) turn(dx < 0 ? 1 : -1)
  })

  fill()
  return {
    element,
    /** Going on past an arrow goes to the next one too, for anyone holding a walking key */
    onAction(action: string): boolean {
      const on = document.activeElement
      const by = { left: on === before && -1, right: on === after && 1, pageup: -1, pagedown: 1 }[
        action
      ]
      if (!by) return false
      turn(by)
      return true
    },
  }
}

const aboutOf = ({ world }: Guide, id: string) =>
  world.views.find((view) => view.id === id)?.about ?? ''
