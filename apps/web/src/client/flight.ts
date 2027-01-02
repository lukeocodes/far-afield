import { el } from '@far-afield/ui/dom'
import type { Watch } from '../device/base.ts'
import type { Context } from './context.ts'
import { meter } from './loading.ts'
import { routeMap } from './stores/route-map.ts'

/** Long enough to see where they're going, however fast it comes */
const LEAST = 1800

/**
 * The flight to a country they haven't been to before. What's in that country comes to the device
 * while they look at the way there.
 */
export function flightTo({ guide, me, outlines }: Context, to: string) {
  const { places } = guide.world
  const there = guide.towns.get(to)
  const from = guide.towns.get(me.place)
  const country = places.find(({ id }) => id === guide.placeOf(to))?.name ?? ''
  const name = there?.name ?? country
  const fill = el('div', { className: 'fill' })
  const words = el('p', { textContent: `Getting ${guide.say.place(country)} ready…` })
  const bar = el('div', {}, el('div', { className: 'track' }, fill), words)
  bar.setAttribute('role', 'progressbar')
  bar.setAttribute('aria-label', `Getting ${guide.say.place(country)} ready`)
  bar.setAttribute('aria-valuemin', '0')
  bar.setAttribute('aria-valuemax', '100')
  const show = (part: number) => {
    fill.style.scale = `${part} 1`
    bar.setAttribute('aria-valuenow', `${Math.round(part * 100)}`)
  }
  show(0)

  const screen = el(
    'dialog',
    { className: 'flight', ariaLabel: `Flying to ${name}` },
    el('h2', { textContent: `Flying to ${name}` }),
    from &&
      there &&
      routeMap(
        { guide, outlines },
        {
          from,
          to: [{ ...there, chosen: true }],
          by: 'a',
          words: `A map of the flight from ${from.name} to ${name}`,
        },
      ),
    bar,
  )
  // They've taken off, so there's no getting off
  screen.addEventListener('cancel', (event) => event.preventDefault())
  screen.addEventListener('keydown', (event) => event.stopPropagation())
  document.body.append(screen)
  screen.showModal()
  const landed = new Promise((done) => setTimeout(done, LEAST))

  let bytes = meter(1, show)
  const watch: Watch = {
    start: (total) => {
      bytes = meter(total, show)
    },
    came: (many) => bytes.came(many),
  }
  return {
    ...watch,
    /** Land, once they've had time to see the map */
    async done(worked: boolean) {
      if (worked) {
        bytes.done()
        await landed
      }
      screen.close()
      screen.remove()
    },
  }
}
