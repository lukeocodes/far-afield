// First, so that anything with styles of its own comes after them
import '@fontsource-variable/national-park'
import '@far-afield/ui/styles.css'
import './styles.css'
import { type Base, guideOf, openBase, wildOf } from '@far-afield/game/base'
import { INVITES } from '@far-afield/game/invites'
import type { Me } from '@far-afield/game/play'
import { Refusal } from '@far-afield/game/refusal'
import type { News } from '@far-afield/game/save'
import { type Journey, journeyTo } from '@far-afield/game/ways'
import { button, el } from '@far-afield/ui/dom'
import { placeFileName } from '@far-afield/world-data/files'
import { type Latest, latestBase } from '../device/base.ts'
import { browserDisk, type Disk, memoryDisk } from '../device/disk.ts'
import { createApi, problemOf } from './api.ts'
import { createAtlas } from './atlas.ts'
import { badge } from './badge.ts'
import type { Beginning } from './behind.ts'
import { Surface } from './canvas.ts'
import type { Context } from './context.ts'
import { travel } from './crossing.ts'
import { canInstall, install, onOffer } from './full-screen.ts'
import { Game } from './game.ts'
import { holdKeys } from './grip.ts'
import {
  type Arrival,
  createHome,
  type Home,
  lastPlayed,
  type Options,
  type Which,
} from './home.ts'
import { readAbout } from './learn.ts'
import { loadingBar, meter } from './loading.ts'
import { Log } from './log.ts'
import { keepHere } from './offline.ts'
import { coins } from './panels.ts'
import { drawPoster, forgetScenes } from './photo.ts'
import { profile, whoIs } from './profile.ts'
import { providerHere } from './providers/here.ts'
import { keyed, label, reach } from './reach.ts'
import { reloadInto, returning, type Standing } from './return.ts'
import { aboutGame, savedGames } from './saved.ts'
import { isCalm, onSettings, settings } from './settings.ts'
import { Sheet } from './sheet.ts'
import { play as sound, wake, wakeWhenPressed } from './sound.ts'
import { begin } from './start.ts'
import { holdStill } from './touch.ts'

const find = <T extends HTMLElement>(selector: string) => document.querySelector(selector) as T

/** Text size and movement, for the styles to follow */
function dress() {
  document.documentElement.dataset.text = settings.text
  document.documentElement.classList.toggle('calm', isCalm())
}
dress()
onSettings(dress)
holdStill()
// An invite has done its job once the page is here, and a Home Screen would keep its address
if (location.pathname.startsWith(INVITES)) history.replaceState(null, '', '/')
// Anyone with a keyboard sees which keys do what
window.addEventListener('keydown', ({ code, target }) => {
  // A phone's own keyboard only comes up to type with
  if (code && !(target as HTMLElement).closest?.('input')) document.body.classList.add('typed')
})
void run()

/** How long to wait on the way for news of the world data. They're watching themselves get there */
const LOOKING = 1400

async function run() {
  const provider = providerHere()
  const api = createApi(provider)
  const view = find('#view')
  view.tabIndex = 0
  holdKeys(view)
  const sheet = new Sheet()
  const title = find('#title')
  const status = find('[role=status]')
  const say = (text: string) => {
    status.textContent = text
  }

  // Empty if someone else says who they are, such as Life
  if (profile.name && provider.id === 'direct')
    find('#title > p').textContent = `Welcome back, ${profile.name}.`

  const problem = el('p', { className: 'problem' })
  const play = button('Play', () => void start(), 'main')
  const pick = button('Your games', () => void showGames(), 'quiet')
  const full = button('Play full screen', () => install(sheet), 'quiet')
  onOffer((can) => {
    if (!can) full.remove()
    else if (play.isConnected && !play.disabled) play.after(full)
  })
  const again = button('Try again', () => void load(), 'main')
  title.append(problem)
  // The title has no panel to look after its keys
  window.addEventListener('keydown', (event) => {
    if (!title.checkVisibility() || sheet.isOpen || event.defaultPrevented) return
    if (reach(title, event)) event.preventDefault()
  })
  const bar = find('#loading')
  const loading = loadingBar(bar)

  let disk: Disk
  /** The base data, as it came and as it's used */
  let latest: Latest
  let base: Base
  // They pressed Reload in the middle of a game, so they go straight back to it
  const back = returning()
  /** There's a newer version on this device than this page. Nobody minds, until they've begun */
  let isNew = false
  let begun = false
  const offline = keepHere(() => {
    isNew = true
    if (begun) newer()
    else if (play.isConnected && !sheet.isOpen) location.reload()
  })
  void load()

  /** Make sure the game has the latest of everything it needs, then offer to play. */
  async function load() {
    problem.textContent = ''
    again.replaceWith(bar)
    let bytes = meter(1, loading.show)
    try {
      // A browser that won't keep anything can still play, and the cloud has a copy
      disk ??= await browserDisk().catch(memoryDisk)
      latest = await latestBase(disk, {
        start(total, isNew) {
          if (!isNew) loading.call('Updating')
          bytes = meter(total, loading.show)
        },
        came: (many) => bytes.came(many),
      })
      base = openBase(latest.files)
    } catch {
      problem.textContent = 'The game didn’t load. Check your connection, then try again.'
      bar.replaceWith(again)
      return
    }
    bytes.done()
    readAbout(base.articles)
    if (back) {
      wakeWhenPressed()
      loading.say('Going back to your game…')
      wanted = back.id ? { id: back.id } : undefined
      void offline.begin()
      return void start(false)
    }
    await offerPlay()
    void offline.begin()
    if (isNew && !begun && !sheet.isOpen) location.reload()
  }

  async function offerPlay() {
    drawPoster(find<HTMLCanvasElement>('#poster'), guideOf(base), base.drawings)
    bar.replaceWith(play)
    if (canInstall()) play.after(full)
    // So that a key starts it. A phone would only draw a ring round it, and a page that hasn't been
    // pressed in Life isn't allowed to
    if (matchMedia('(hover: hover)').matches && document.hasFocus())
      play.focus({ preventScroll: true })
    label(title)
    // Signing in says what there is, if that's who knows. Otherwise it's only offered if there's any
    const listed = async () => (await (await atHome()).games()).length > 0
    const some = !provider.games || (await listed().catch(() => false))
    if (some && play.isConnected) play.after(pick)
  }

  /** Which game to play, if they've chosen one */
  let wanted: Which
  let hasOthers = false
  /** Pick another game, or begin one, in place of the buttons. */
  async function showGames() {
    begun = true
    problem.textContent = ''
    play.disabled = true
    pick.disabled = true
    pick.textContent = provider.signingIn
    const reset = () => {
      play.disabled = false
      pick.disabled = false
      pick.textContent = 'Your games'
    }
    try {
      const games = await (await atHome()).games()
      hasOthers = games.length > 0
      const list = savedGames(games, !!provider.games, (which) => {
        list.replaceWith(play)
        title.classList.remove('picking')
        reset()
        if (!which) return play.after(pick)
        wanted = which
        void start()
      })
      pick.remove()
      full.remove()
      play.replaceWith(list)
      title.classList.add('picking')
      list.querySelector('button')?.focus()
    } catch (error) {
      failed(error)
      if (isNewerSave(error)) return offerReload()
      reset()
    }
  }

  const failed = (error: unknown) => {
    const denied = !(error instanceof Refusal) && (error as { code?: string }).code
    problem.textContent = (denied && provider.denied) || problemOf(error)
  }
  const isNewerSave = (error: unknown) => error instanceof Refusal && error.code === 'newer_save'
  /** This page is too old for their game, so the only thing to do is get the new one. */
  function offerReload() {
    const reload = button(
      'Reload',
      async () => {
        reload.disabled = true
        await offline.renew()
        location.reload()
      },
      'main',
    )
    pick.remove()
    ;(play.isConnected ? play : bar).replaceWith(reload)
    reload.focus()
  }
  const atHome = async () => {
    home ??= await createHome({
      provider,
      api,
      disk,
      base: latest,
      onGetting: (going) => getting(going),
      onMore(more) {
        Object.assign(base.places, more.places)
        Object.assign(base.drawings, more.drawings)
        arrived(wildOf(more.places))
      },
      onLess(gone) {
        for (const key of gone) delete base.drawings[key]
      },
      onNewer: () => newer(),
      onClash: () => clash(),
    })
    return home
  }

  /** Sign in, and make a character if it's their first time. */
  async function start(pressed = true) {
    begun = true
    play.disabled = true
    pick.remove()
    full.remove()
    problem.textContent = ''
    if (pressed) wake()
    play.textContent = provider.signingIn
    try {
      const home = await atHome()
      const arrival = await home.arrive(wanted)
      const me = arrival.other ? await choose(arrival, arrival.other) : arrival.me
      title.hidden = true
      open(home, { ...arrival, me }, back?.standing)
    } catch (error) {
      failed(error)
      if (isNewerSave(error)) return offerReload()
      play.textContent = 'Play'
      play.disabled = false
      // Pressing Play from here still goes back to where they were
      if (!pressed) await offerPlay()
      else if (play.isConnected) play.after(pick)
    }
  }

  /** They've played on two devices since either knew about the other, so they pick which to keep. */
  function choose(here: Arrival, other: NonNullable<Arrival['other']>): Promise<Me> {
    const about = (me: Me) =>
      aboutGame({ animals: Object.keys(me.best).length, coins: me.coins, at: lastPlayed(me) })
    return new Promise((resolve, reject) => {
      const pick = (keep: () => Promise<Me>) => () => {
        for (const each of ask.querySelectorAll('button')) each.disabled = true
        keep()
          .then(resolve, reject)
          .finally(() => ask.replaceWith(play))
      }
      const ask = el(
        'div',
        { className: 'two-games' },
        el('p', {
          textContent:
            'You’ve also played on another device. Choose which game to carry on with. The other one goes.',
        }),
        button('The game on this device', pick(other.keep), 'main'),
        el('p', { className: 'soft', textContent: here.me ? about(here.me) : '' }),
        button('The game from the other device', pick(other.bring), 'main'),
        el('p', { className: 'soft', textContent: about(other.me) }),
      )
      // After Reload there's a bar where the button would be
      ;(play.isConnected ? play : bar).replaceWith(ask)
    })
  }

  let home: Home | undefined
  // These need the game to be on the screen, so they're set once it is
  let newer = () => {}
  let clash = () => {}
  let arrived = (_countries: ReturnType<typeof wildOf>) => {}
  let getting: NonNullable<Options['onGetting']> = () => {
    const before = play.textContent
    const show = (part: number) => {
      play.textContent = `Loading (${Math.floor(part * 100)}%)`
    }
    let bytes = meter(1, show)
    return {
      start: (total) => {
        bytes = meter(total, show)
      },
      came: (many) => bytes.came(many),
      done: () => {
        play.textContent = before
      },
    }
  }

  async function open(home: Home, first: Arrival, standing?: Standing) {
    const guide = guideOf(base)
    const { world, drawings } = base
    arrived = (countries) => {
      for (const [id, place] of Object.entries(countries)) guide.add(id, place)
    }
    const surface = new Surface(find<HTMLCanvasElement>('#view canvas'))

    const messages = find('#messages')
    const log = new Log()
    const tell = (text: string, kind = '', act?: () => void, picture?: Node) => {
      const line = el(
        'p',
        { className: kind },
        picture,
        act ? keyed(button(text, act, 'words'), 'news') : text,
      )
      messages.append(line)
      for (const old of [...messages.querySelectorAll(':scope > p')].slice(0, -4)) old.remove()
      setTimeout(() => line.remove(), kind ? 7500 : 4600)
      say(text)
    }
    const announce = ({ kind, id, pay, gift }: News) => {
      const job = world.jobs.find((each) => each.id === id)
      const achievement = world.achievements.find((each) => each.id === id)
      const words = {
        job: `Job done: ${job?.text}. ${coins(pay)}`,
        achievement: `Achievement: ${achievement?.name}${gift ? `. New in your clothes: ${guide.kit.get(gift)?.name}` : ''}`,
        quest: `Quest finished: ${id}. ${coins(pay)}`,
        step: `Next: ${id}`,
        tenth: `${id} species photographed. ${coins(pay)}`,
      }[kind]
      const act = achievement && kind === 'achievement' ? () => game?.showAward(id) : undefined
      tell(words, 'good', act, act && badge(id, true))
      log.add(words, 'good', { act })
      if (kind !== 'step') sound('good')
    }

    /** There's a newer game than this page has, so say so until they load it again. */
    let offered = false
    const offerNew = () => {
      if (offered) return
      offered = true
      const words = 'There’s a new version of the game.'
      const reload = keyed(
        button('Reload', () => void renew(), 'main'),
        'renew',
      )
      const renew = async () => {
        reload.disabled = true
        // So that photos are checked by the rules they were taken by, but don't wait for ever
        const sent = home.backUp().catch(() => {})
        const saved = Promise.race([sent, new Promise((done) => setTimeout(done, 4000))])
        await Promise.all([saved, offline.renew()])
        reloadInto(home.id(), game?.standing())
      }
      messages.prepend(el('div', { className: 'newer' }, el('p', { textContent: words }), reload))
      say(words)
    }

    newer = offerNew
    if (isNew) offerNew()
    clash = () => tell(problemOf(new Refusal(409, 'newer_copy')), 'risk')

    let game: Game | undefined
    const shared = {
      provider,
      api,
      home,
      who: whoIs(first.player.displayName),
      guide,
      drawings,
      outlines: () => ({ world: world.outline, places: base.places }),
      now: home.now,
      say,
      tell,
      log,
    }
    const context = shared as unknown as Context
    const onTitle = getting
    /** The journey they're setting off on, until they've watched it */
    let journey: Journey | undefined
    const watch = (next: Journey) => {
      journey = undefined
      return travel(context, next)
    }
    getting = (going) => (going && journey ? watch(journey) : onTitle())
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') home.leaving()
    })
    addEventListener('online', () => home.reached())
    /** The world data changed while they played, so everything that holds some gets the new one. */
    const renew = (now: Base) => {
      Object.assign(world, now.world)
      Object.assign(base.places, now.places)
      Object.assign(drawings, now.drawings)
      base.glimpses = now.glimpses
      Object.assign(guide, guideOf(base))
      forgetScenes()
      readAbout(now.articles)
    }
    context.act = async (name, body, quiet = []) => {
      const { to, by } = (body ?? {}) as { to?: string; by?: string }
      journey = name === 'go' && to && by ? journeyTo(guide, context.me.place, to, by) : undefined
      const isLeaving = Boolean(journey)
      const looked = isLeaving ? home.look() : undefined
      try {
        const answer = await home.act(name, body)
        // If nothing had to come to the device, they haven't watched it yet
        const trip = journey && watch(journey)
        if (isLeaving) {
          // If it's slow, whatever's new goes in the next time they change zone
          const patience = new Promise((done) => setTimeout(done, trip ? LOOKING : 0))
          await Promise.race([looked, patience])
          const now = await home.renew(answer.me.place)
          if (now) renew(now)
        }
        await trip?.done(true)
        context.me = answer.me
        for (const each of (answer as { news?: News[] }).news ?? []) announce(each)
        game?.refresh()
        // Once the game has drawn where they are now
        if (isLeaving) setTimeout(() => void home.moveIn(answer.me.place))
        return answer
      } catch (error) {
        const code = error instanceof Refusal ? error.code : ''
        // Another tab has the new version, and has saved their game with it
        if (isNewerSave(error)) newer()
        if (!quiet.includes(code)) tell(problemOf(error))
        return
      }
    }

    const showAtlas = createAtlas({
      provider,
      world,
      places: base.places,
      look: async (id) => JSON.parse(await latest.look(placeFileName(id))),
      surface,
      say,
      been: () => context.me,
      close: () => game?.resume(),
    })

    let beginning: Beginning | undefined
    if (first.me) context.me = first.me
    else {
      const begun = await begin(context, sheet, surface, hasOthers)
      context.me = begun.me
      beginning = begun.beginning
    }
    const atlas = () => {
      game?.pause()
      showAtlas()
    }
    game = new Game(context, surface, view, sheet, atlas, standing, beginning)
    void home.moveIn(context.me.place)
  }
}
