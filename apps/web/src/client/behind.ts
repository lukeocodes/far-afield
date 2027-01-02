import type { Facing, Looks } from '@far-afield/drawing/person'
import { beginsAt } from '@far-afield/game/beginning'
import { untilMorning } from '@far-afield/game/play'
import { el } from '@far-afield/ui/dom'
import { momentAt } from '@far-afield/world/clock'
import { between, closeView, type Edges, gameView, townView } from './camera.ts'
import type { Surface } from './canvas.ts'
import type { Context } from './context.ts'
import { isCold, sceneOf } from './photo.ts'
import { quality } from './quality.ts'
import { personItem, type View } from './scene.ts'
import { isCalm } from './settings.ts'

/** How long the next town takes to slide in, in milliseconds */
const SLIDE = 320
/** How long it takes to go all the way in to someone or back out, and to look at another part of them */
const ZOOM = 1100
const GLANCE = 320
/** The pieces of ground to keep, so that going back out finds the town as it was left */
const PIECES = 36

/** What to look at close up: how high up someone is, and how much shows, in the units they're drawn in */
export type Shot = { up: number; tall: number; across: number }
type Close = { shot: Shot; stage: HTMLElement }
/** What was in view when they pressed Start, and how long it is since the clock everyone shares */
export type Beginning = { view: View; waited: number }

/**
 * The town behind each step of starting, with them in it. It's the same map as in the game, drawn in
 * the same place and with its own time and weather going by, and one camera goes from step to step.
 */
export function townBehind(
  context: Pick<Context, 'guide' | 'now'>,
  surface: Surface,
  looks: Looks,
  /** The first in the list is the one that everybody sees, and it changes with each release */
  first = context.guide.starts[0]?.town.id ?? '',
) {
  const { guide, now } = context
  const { world } = guide
  /** The styles give this the edges that the heading and the panels cover */
  const element = el('div', { className: 'view' })
  let at = first
  let close: Close | undefined
  let facing: Facing = 'S'
  let hatless = false

  // It's morning in each of them when they first look, and the day goes on from there
  const opened = now()
  const momentIn = (town: string, time: number, waited: number) =>
    momentAt(time, waited, world.minutesPerGameDay, sceneOf(guide, town).where.at)
  const waitedIn = (town: string) => untilMorning(momentIn(town, opened, 0).hour)

  let view: View | undefined
  let move: { from: View; began: number | undefined; long: number } | undefined
  let slide: { old: HTMLCanvasElement; by: number; began: number | undefined } | undefined
  let size = ''
  /** There's a new step, and nobody knows yet how much of the screen it leaves */
  let waiting = false

  function covered(): Edges {
    if (!close) {
      const { paddingTop, paddingRight, paddingBottom, paddingLeft } = getComputedStyle(element)
      const [top = 0, right = 0, bottom = 0, left = 0] = [
        ...[paddingTop, paddingRight, paddingBottom, paddingLeft],
      ].map((edge) => Number.parseFloat(edge) || 0)
      return { top, right, bottom, left }
    }
    const all = surface.canvas.getBoundingClientRect()
    const clear = close.stage.getBoundingClientRect()
    return {
      top: clear.top - all.top,
      right: all.right - clear.right,
      bottom: all.bottom - clear.bottom,
      left: clear.left - all.left,
    }
  }
  let edges: Edges = { top: 0, right: 0, bottom: 0, left: 0 }
  const target = (): View => {
    const { land } = sceneOf(guide, at)
    const me = beginsAt(land)
    return close ? closeView(me, close.shot, surface, edges) : townView(land, me, surface, edges)
  }

  /** Go to wherever this step looks from, or be there already if there's nothing to go from. */
  function go(long: number) {
    waiting = false
    edges = covered()
    size = `${surface.width}x${surface.height}`
    move = view && !isCalm() && long ? { from: view, began: undefined, long } : undefined
    if (!move) view = undefined
    surface.redraw(true)
  }

  function draw() {
    const time = performance.now()
    // A window that's a new size has no old view to come from
    if (size !== `${surface.width}x${surface.height}`) go(0)
    const to = waiting && view ? view : target()
    if (move) {
      move.began ??= time
      const part = Math.min(1, (time - move.began) / move.long)
      view = part < 1 ? between(move.from, to, part) : to
      if (part === 1) move = undefined
    } else view = to
    const scene = sceneOf(guide, at)
    scene.most = PIECES
    const me = beginsAt(scene.land)
    const moment = momentIn(at, now(), waitedIn(at))
    const { context: brush, canvas } = surface
    const dots = canvas.width / view.wide
    // The same pictures as the game's, so that it has them already when they start
    const game = gameView(scene.land, me, surface)
    const along = slide?.began === undefined ? 0 : Math.min(1, (time - slide.began) / SLIDE)
    const eased = 1 - (1 - along) ** 3
    const aside = slide ? slide.by * (1 - eased) * canvas.width : 0
    brush.save()
    brush.setTransform(dots, 0, 0, dots, aside - view.x * dots, -view.y * dots)
    const worn = hatless ? { ...looks, hat: 'none' } : looks
    const cold = isCold(scene, moment.day)
    scene.draw(
      brush,
      view,
      dots,
      moment,
      [personItem(world.people, worn, me.x, me.y, facing, { cold })],
      {
        me,
        still: isCalm(),
        live: true,
        beyond: true,
        quality: quality(),
        sharp: close && !move ? undefined : canvas.width / game.wide,
      },
    )
    brush.restore()
    if (!slide) return surface.redraw()
    brush.save()
    brush.setTransform(1, 0, 0, 1, 0, 0)
    brush.drawImage(slide.old, aside - slide.by * canvas.width, 0)
    brush.restore()
    // Drawing a town for the first time takes a moment, and it only sets off once that's done
    slide.began ??= performance.now()
    if (along === 1) slide = undefined
    surface.redraw()
  }

  let drawn = 0
  surface.draw = draw
  surface.due = (time) => {
    const { busy, quiet } = quality()
    if (time - drawn < 1000 / (move || slide ? busy : quiet) - 4) return false
    drawn = time
    return true
  }
  surface.sharpest = quality().dots
  surface.fit()
  // The panels are laid out again when there's a new step, and when the window or the words change
  let seen: HTMLElement | undefined
  new ResizeObserver(() => {
    if (!element.isConnected || close) return
    const next = covered()
    if (Object.entries(next).some(([edge, far]) => far !== edges[edge as keyof Edges])) go(0)
  }).observe(element)
  const stages = new ResizeObserver(() => {
    if (!close?.stage.isConnected) return
    const isNew = seen !== close.stage
    seen = close.stage
    go(isNew ? ZOOM : 0)
  })

  return {
    element,
    get town() {
      return at
    },
    /** All of the town, with them beside its landmark */
    far() {
      if (!close && view) return
      if (close) stages.disconnect()
      const had = Boolean(close)
      close = undefined
      seen = undefined
      facing = 'S'
      hatless = false
      go(had ? ZOOM : 0)
    },
    /** Close up on them, in the part of the screen that a stage leaves clear */
    near(next: Close, look: { facing: Facing; hatless: boolean }) {
      const isNew = close?.stage !== next.stage
      close = next
      facing = look.facing
      hatless = look.hatless
      // It has no size until it's on the page
      waiting = isNew
      if (!isNew) return go(GLANCE)
      stages.disconnect()
      stages.observe(next.stage)
    },
    /** They look different, or have turned */
    changed(now = facing) {
      facing = now
      surface.redraw(true)
    },
    /** Go to another town, which comes in from the side it's on */
    show(town: string, by: number) {
      if (!isCalm()) {
        const { canvas } = surface
        const old = el('canvas', { width: canvas.width, height: canvas.height })
        old.getContext('2d')?.drawImage(canvas, 0, 0)
        slide = { old, by, began: undefined }
      }
      at = town
      go(0)
    },
    /** Where the camera is, for the game to go on from, and how far the day's got */
    begin(): Beginning {
      return { view: view ?? target(), waited: waitedIn(at) }
    },
  }
}
export type TownBehind = ReturnType<typeof townBehind>
