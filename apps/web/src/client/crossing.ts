import type { Going, Journey } from '@far-afield/game/ways'
import { el } from '@far-afield/ui/dom'
import type { Context } from './context.ts'
import { crossingGlobe } from './crossing-globe.ts'
import type { Leg } from './legs.ts'
import { meter } from './loading.ts'

/** Long enough to watch them get there, however fast it comes, and a bit more for each change */
const LEAST = 2200
const MORE = 1100
/** For going next door, which people do a lot */
const SHORT = 1500

const WORDS: Record<Going, [going: string, doing: string]> = {
  flight: ['Flying to', 'Flight in progress'],
  train: ['Taking the train to', 'Train journey in progress'],
  road: ['Driving to', 'Drive in progress'],
  ferry: ['Sailing to', 'Crossing in progress'],
  walk: ['Walking to', 'Walk in progress'],
}

/**
 * A journey on the map. If they're going somewhere new, what's in that country comes to the
 * device on the way, and they get as far as there is of it.
 */
export function travel(context: Pick<Context, 'guide' | 'outlines' | 'me'>, journey: Journey) {
  const isFar = journey.by.some((by) => by === 'flight' || by === 'train')
  const least =
    (isFar ? LEAST : SHORT) + MORE * journey.places.slice(1, -1).filter(({ name }) => name).length
  const { map, move } = crossingGlobe(context, journey)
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

  /** How much has come, and how far along they are. They never go faster than `least` takes */
  let come = 0
  let at = 0
  let land = () => {}
  const landed = new Promise<void>((resolve) => (land = resolve))
  let last = performance.now()
  const step = (now: number) => {
    if (!screen.isConnected) return land()
    at = Math.min(come, at + Math.max(0, now - last) / least)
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
        await Promise.race([landed, new Promise((done) => setTimeout(done, least * 1.5))])
      }
      screen.close()
      screen.remove()
    },
  }
}
