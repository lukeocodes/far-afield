import type { Guide } from '@far-afield/game/data'
import { button, el } from '@far-afield/ui/dom'
import type { TownBehind } from './behind.ts'
import type { Context } from './context.ts'
import { cutOut } from './cut-out.ts'
import { icon } from './icons.ts'
import { keyed } from './reach.ts'

/** How long getting a town can take before they're told about it, in milliseconds */
const SLOW = 400
/** The dark of an animal nobody's photographed yet */
const SHAPE = '#1c2a22'

/**
 * Where someone looks round each country before they pick one to start in: its town as it is in the
 * game, and a few of the animals there. The arrows go to the next, and so do a swipe and the keys
 * that turn a page.
 */
export function startPicker(
  { guide, drawings }: Pick<Context, 'guide' | 'drawings'>,
  behind: TownBehind,
  /** Start there. What it throws is for them to read */
  choose: (town: string) => Promise<void>,
  /** What went wrong, in words */
  problemOf: (error: unknown) => string,
) {
  const { starts } = guide
  let at = Math.max(
    0,
    starts.findIndex(({ town }) => town.id === behind.town),
  )
  let busy = false
  let frame = 0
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
  const element = el('div', { className: 'starting' }, behind.element, panel)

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
      frame = requestAnimationFrame(() => behind.show(starts[at]?.town.id ?? '', by))
    })
  }

  async function go() {
    const now = starts[at]
    if (!now || busy) return
    busy = true
    for (const each of [before, after, start]) each.disabled = true
    // It's usually here already, and then there's no time to read this
    const slow = setTimeout(() => {
      problem.textContent = `Loading ${guide.say.place(now.town.name)}…`
    }, SLOW)
    try {
      await choose(now.town.id)
      clearTimeout(slow)
    } catch (error) {
      clearTimeout(slow)
      problem.textContent = problemOf(error)
      for (const each of [before, after, start]) each.disabled = false
      start.focus()
    }
    busy = false
  }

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
