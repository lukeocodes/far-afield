import type { Going, Journey } from '@far-afield/game/ways'
import { el } from '@far-afield/ui/dom'
import type { Context } from './context.ts'
import { fromAbove } from './from-above.ts'
import type { Leg } from './legs.ts'
import { meter } from './loading.ts'

/** How close to the end of what's come they start to slow down, as a share of the way */
const SLOWS = 0.15

const WORDS: Record<Going, [going: string, doing: string]> = {
  flight: ['Flying to', 'Flight in progress'],
  train: ['Taking the train to', 'Train journey in progress'],
  road: ['Driving to', 'Drive in progress'],
  ferry: ['Sailing to', 'Crossing in progress'],
  walk: ['Walking to', 'Walk in progress'],
}

/**
 * A journey, seen from above. If they're going somewhere new, what's in that country comes to the
 * device on the way, and they get as far as there is of it.
 */
export function travel(
  context: Pick<Context, 'guide' | 'outlines' | 'me' | 'now'>,
  journey: Journey,
) {
  const { map, move, lasts } = fromAbove(context, journey)
  const heading = el('h2')
  const words = el('p')
  const bar = el('div', { className: 'way' }, map, words)
  bar.setAttribute('role', 'progressbar')
  bar.setAttribute('aria-valuemin', '0')
  bar.setAttribute('aria-valuemax', '100')
  const screen = el('dialog', { className: 'crossing' }, heading, bar)
  let on: Leg | undefined
  const show = (part: number) => {
    const leg = move(part)
    const percent = Math.floor(part * 100)
    const [going, doing] = WORDS[leg.by]
    words.textContent = `${doing} (${percent}%)`
    bar.setAttribute('aria-valuenow', `${percent}`)
    if (leg === on) return
    on = leg
    heading.textContent = `${going} ${leg.to}`
    screen.setAttribute('aria-label', heading.textContent)
    bar.setAttribute('aria-label', doing)
  }
  show(0)
  // They've set off, so there's no getting off
  screen.addEventListener('cancel', (event) => event.preventDefault())
  screen.addEventListener('keydown', (event) => event.stopPropagation())
  document.body.append(screen)
  screen.showModal()

  /** How much has come, and how far along they are. The trip always lasts as long as it should, and
   * takes longer if what it needs is slower */
  let come = 0
  let at = 0
  let land = () => {}
  const landed = new Promise<void>((resolve) => (land = resolve))
  let last = performance.now()
  const step = (now: number) => {
    if (!screen.isConnected) return land()
    const pace = come < 1 ? Math.min(1, (come - at) / SLOWS) : 1
    at = Math.min(come, at + (Math.max(0, now - last) / lasts) * pace)
    last = now
    show(at)
    if (at >= 1) return land()
    requestAnimationFrame(step)
  }
  requestAnimationFrame(step)

  const reach = (part: number) => {
    come = part
  }
  let bytes = meter(1, reach)
  return {
    start(total: number) {
      bytes = meter(total, reach)
    },
    came: (many: number) => bytes.came(many),
    /** Arrive, once they're there */
    async done(worked: boolean) {
      if (worked) {
        bytes.done()
        // Frames stop while nobody's looking at the page, and the game shouldn't wait for them
        await Promise.race([landed, new Promise((done) => setTimeout(done, lasts * 1.5))])
      }
      screen.close()
      screen.remove()
    },
  }
}
