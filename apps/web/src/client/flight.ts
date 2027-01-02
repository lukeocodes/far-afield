import { el } from '@far-afield/ui/dom'
import type { Context } from './context.ts'
import { meter } from './loading.ts'
import { flightMap } from './stores/route-map.ts'

/** Long enough to watch them get there, however fast it comes */
const LEAST = 2200

/**
 * The flight to a country they haven't been to before. What's in that country comes to the device
 * on the way, and a dot goes as far along the map as there is of it.
 */
export function flightTo({ guide, me, outlines }: Context, to: string) {
  const there = guide.towns.get(to)
  const from = guide.towns.get(me.place)
  if (!from || !there) throw new Error(`There are no flights from ${me.place} to ${to}`)
  const id = guide.placeOf(to)
  const country = guide.say.place(guide.world.places.find((place) => place.id === id)?.name ?? '')
  const words = el('p', { textContent: `Getting ${country} ready…` })
  const { map, fly } = flightMap(
    { guide, outlines },
    {
      from,
      to: [{ ...there, chosen: true }],
      by: 'a',
      words: `A map of the flight from ${from.name} to ${there.name}`,
    },
  )
  const bar = el('div', { className: 'way' }, map, words)
  bar.setAttribute('role', 'progressbar')
  bar.setAttribute('aria-label', `Getting ${country} ready`)
  bar.setAttribute('aria-valuemin', '0')
  bar.setAttribute('aria-valuemax', '100')
  const screen = el(
    'dialog',
    { className: 'flight', ariaLabel: `Flying to ${there.name}` },
    el('h2', { textContent: `Flying to ${there.name}` }),
    bar,
  )
  // They've taken off, so there's no getting off
  screen.addEventListener('cancel', (event) => event.preventDefault())
  screen.addEventListener('keydown', (event) => event.stopPropagation())
  document.body.append(screen)
  screen.showModal()

  /** How much has come, and how far along the dot is. It never goes faster than LEAST takes */
  let come = 0
  let at = 0
  let land = () => {}
  const landed = new Promise<void>((resolve) => (land = resolve))
  let last = performance.now()
  const move = (now: number) => {
    if (!screen.isConnected) return land()
    at = Math.min(come, at + Math.max(0, now - last) / LEAST)
    last = now
    fly(at)
    bar.setAttribute('aria-valuenow', `${Math.round(at * 100)}`)
    if (at >= 1) return land()
    requestAnimationFrame(move)
  }
  requestAnimationFrame(move)

  const show = (part: number) => {
    come = part
  }
  let bytes = meter(1, show)
  return {
    start(total: number) {
      bytes = meter(total, show)
    },
    came: (many: number) => bytes.came(many),
    /** Land, once the dot's there */
    async done(worked: boolean) {
      if (worked) {
        bytes.done()
        // Frames stop while nobody's looking at the page, and the game shouldn't wait for them
        await Promise.race([landed, new Promise((done) => setTimeout(done, LEAST * 1.5))])
      }
      screen.close()
      screen.remove()
    },
  }
}
