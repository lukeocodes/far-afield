import { BUILD } from '@far-afield/api-spec/build'
import type { CloudGame, Restored, SignedIn } from '@far-afield/api-spec/types'
import {
  type Base,
  countriesIn,
  dataOf,
  isDrawing,
  openBase,
  openSome,
  wildOf,
} from '@far-afield/game/base'
import { NUMBERS, saveIdOf } from '@far-afield/game/games'
import { createPlay, type Me, type Playing } from '@far-afield/game/play'
import { Refusal } from '@far-afield/game/refusal'
import type { Save } from '@far-afield/game/save'
import { drawingFileName, placeFileName } from '@far-afield/world-data/files'
import type { Latest, Watch } from '../device/base.ts'
import type { Disk } from '../device/disk.ts'
import { type Acted, createSaves } from '../device/saves.ts'
import type { Api } from './api.ts'
import { profile } from './profile.ts'
import type { Provider } from './providers/provider.ts'

type Actions = Playing['actions']
export type Action = keyof Actions
/** What comes back after each action */
export type Answer<Name extends Action> = Awaited<ReturnType<Actions[Name]>> & Acted

/** How often to send a copy to the cloud while they play */
const EVERY = 10 * 60_000
/** How soon after they begin, so that a new game is safe before long */
const FIRST = 60_000
/** Leaving the page sends one too, unless the last was this recent */
const LATELY = 60_000
/** Having just signed in to list their games, they needn't again to open one */
const JUST_NOW = 60_000
const CLOCK = 'clock'
const DEVICE = 'device'
/** Which game someone had open last */
const lastOf = (player: string) => `last/${player}`

export type Person = { id: string; displayName: string }
/** Who's here, and their game if they have one */
export type Arrival = {
  player: Person
  me: Me | undefined
  /** They've played here and on another device, and can only keep one */
  other?: { me: Me; keep: () => Promise<Me>; bring: () => Promise<Me> }
}

/** One of their games, with enough about it to pick it from a list */
export type Listed = {
  id: string
  /** Who they are in it, or which one it is if they're the same person in them all */
  name: string
  /** Unless it's in the cloud, and this browser doesn't know any more */
  about?: { animals: number; coins: number; at: number }
}
/** Which game to play: one of those, or a new one. Otherwise it's the last */
export type Which = { id: string } | 'new' | undefined

/** When they last did anything in a game, as near as its save can say */
export const lastPlayed = (me: Me) => me.spot[2] || me.last || me.began
const aboutOf = (me: Me) => ({
  animals: Object.keys(me.best).length,
  coins: me.coins,
  at: lastPlayed(me),
})

export type Options = {
  provider: Omit<Partial<Provider>, 'signIn'>
  api: Pick<Api, 'signIn' | 'call'>
  disk: Disk
  base: Latest
  /** A zone is on its way, for someone who's going there or a game that's in it */
  onGetting?: (going?: string) => Watch & { done: (worked: boolean) => Promise<void> | void }
  /** There's another country to play in, or more animals to draw */
  onMore?: (more: Pick<Base, 'places' | 'drawings'>) => void
  /** They've left some animals behind, so these drawings aren't needed any more */
  onLess?: (drawings: string[]) => void
  /** The cloud has a newer build or newer base data than this page */
  onNewer?: () => void
  /** Another device has taken over, so copies have stopped */
  onClash?: () => void
}

export type Home = Awaited<ReturnType<typeof createHome>>

/** Someone's game on this device, and the copy of it in the cloud. */
export async function createHome(options: Options) {
  const { provider, api, disk, onGetting, onMore, onLess, onNewer, onClash } = options
  let base = options.base
  // How far our server's clock is from this one's, from the last time we heard
  let ahead = (await disk.get<number>(CLOCK)) ?? 0
  const now = () => Date.now() + ahead
  const whole = openBase(base.files)
  const play = createPlay(dataOf(whole))
  let glimpsed = new Set(Object.keys(whole.drawings))
  /** The countries and drawings that are in the game, and which edition of each */
  const held = new Map<string, string | undefined>()
  const hold = (names: string[]) => {
    for (const name of names) held.set(name, base.edition(name))
  }
  /** What each file of drawings has in it, while it's in the game */
  const drawn = new Map<string, string[]>()
  const holds = (country: string) => held.has(placeFileName(country))
  hold(Object.keys(whole.places).map(placeFileName))
  const open = new Set(whole.world.places.flatMap((place) => (place.open ? [place.id] : [])))

  const coming = new Map<string, Promise<void>>()

  /** Get some files, and put what's in them in the game. Each only comes once. */
  function bringHere(names: string[], watch?: Watch): Promise<unknown> {
    const fresh = names.filter((name) => !held.has(name) && !coming.has(name))
    if (fresh.length) {
      const from = base
      const arriving = from.more(fresh, watch).then((files) => {
        // They've moved to a newer release since, and this may not be the same in it
        if (from !== base) return
        const more = openSome(files)
        play.open(wildOf(more.places))
        hold(fresh)
        for (const name of fresh)
          if (isDrawing(name))
            drawn.set(name, Object.keys(openSome({ [name]: files[name] as string }).drawings))
        onMore?.(more)
      })
      for (const name of fresh) coming.set(name, arriving)
      const over = () => {
        for (const name of fresh) coming.delete(name)
      }
      arriving.then(over, over)
    }
    return Promise.all(names.map((name) => coming.get(name)))
  }
  const without = (countries: string[]) =>
    countries.filter((id) => open.has(id) && !holds(id)).map(placeFileName)
  /** The drawings of the animals in a zone */
  const drawingsIn = (zone: string) =>
    play
      .livingIn(zone)
      .map(drawingFileName)
      .filter((name) => base.edition(name))
  /** Those that aren't in the game yet */
  const undrawnIn = (zone: string) => drawingsIn(zone).filter((name) => !held.has(name))

  let inside = ''
  /**
   * They've come into a zone, so let go of the animals they've left. Those stay on the device. Then
   * keep what's in the zones beside it there too, so that the next walk needs no connection.
   */
  async function moveIn(zone: string): Promise<void> {
    inside = zone
    const wanted = new Set(drawingsIn(zone))
    const gone = [...drawn].filter(([name]) => !wanted.has(name))
    for (const [name] of gone) {
      drawn.delete(name)
      held.delete(name)
    }
    // Two animals can share a drawing, and every device has those in the glimpses
    const still = new Set([...drawn.values()].flat())
    const keys = gone.flatMap(([, keys]) => keys)
    onLess?.(keys.filter((key) => !still.has(key) && !glimpsed.has(key)))
    for (const beside of play.zonesBeside(zone)) {
      if (inside !== zone) return
      // Without a connection or any room, it can wait until they go there
      await base.save(drawingsIn(beside)).catch(() => {})
    }
  }

  /**
   * Make sure that a zone is here, with any countries that are needed too, then do something in it.
   * Its country comes first, because that says which animals are there.
   */
  async function within<T>(
    place: string,
    countries: string[],
    run: () => Promise<T>,
    going?: string,
  ): Promise<T> {
    const lacking = without([...new Set([place.slice(0, 2), ...countries])])
    if (!lacking.length && !undrawnIn(place).length) return run()
    const getting = onGetting?.(going)
    // What's in a zone isn't known until its country's here, so each has its own share of the way
    getting?.start(1, true)
    const share = (part: number): Watch => {
      let all = 1
      return {
        start: (bytes) => {
          all = bytes || 1
        },
        came: (bytes) => getting?.came((part * bytes) / all),
      }
    }
    let worked = false
    try {
      try {
        if (lacking.length) await bringHere(lacking, share(0.5))
        await bringHere(undrawnIn(place), share(lacking.length ? 0.5 : 1))
      } catch {
        throw new Refusal(0, going ? 'no_zone' : 'no_game_zone')
      }
      const ran = await run()
      worked = true
      return ran
    } finally {
      await getting?.done(worked)
    }
  }
  let triedRest = false
  /** Get the other countries they've been to while they play, for their album and guidebook. */
  function getRest({ stamps }: Me) {
    const rest = without(stamps)
    if (triedRest || !rest.length) return
    triedRest = true
    bringHere(rest).catch(() => {})
  }
  const prepare = (save: Save) => within(save.place, play.countriesFor(save), async () => {})
  const saves = createSaves(disk, play, () => base.name, now, prepare)

  let next: Latest | undefined
  let looking: Promise<void> | undefined
  /** See whether the world data has changed, and get what has. It's put in the game by `renew`. */
  function look(): Promise<void> {
    looking ??= (next ?? base)
      .next()
      .then(
        (newer) => {
          next = newer ?? next
        },
        // There's no connection, so what's here will do
        () => {},
      )
      .finally(() => {
        looking = undefined
      })
    return looking
  }
  /** Move to world data that `look` found, as they come into a zone. */
  async function renew(place: string): Promise<Base | undefined> {
    const country = placeFileName(place.slice(0, 2))
    // Their country could only be missing if there was no room to keep it
    if (!next?.files[country]) return
    base = next
    next = undefined
    const now = openBase(base.files)
    glimpsed = new Set(Object.keys(now.drawings))
    Object.assign(play, createPlay(dataOf(now)))
    for (const [name, edition] of held) if (edition !== base.edition(name)) held.delete(name)
    for (const name of drawn.keys()) if (!held.has(name)) drawn.delete(name)
    for (const id of countriesIn(base.files)) hold([placeFileName(id)])
    await bringHere(undrawnIn(place)).catch(() => {})
    return now
  }
  let device = (await disk.get<string>(DEVICE)) ?? ''
  if (!device) {
    device = crypto.randomUUID()
    await disk.write({ [DEVICE]: device })
  }

  let player: Person = { id: '', displayName: '' }
  /** Which of this player's games is open, and what it's kept under */
  let game = 1
  let mine = ''
  let timer: ReturnType<typeof setTimeout> | undefined
  let sentAt = 0
  let clashed = false

  function heard(at: number) {
    ahead = at - Date.now()
    void disk.write({ [CLOCK]: ahead }).catch(() => {})
  }

  /** Get their game from the cloud, and put it here. */
  async function bring(first?: Restored): Promise<Me> {
    let page = first ?? (await api.call('restore', { game }))
    const { save, rev, at, checked, name } = page
    const photos = [...page.photos]
    let before = save.counts.photos + 1
    while (page.more) {
      before -= page.most
      page = await api.call('restore', { game, before })
      if (page.rev !== rev) return bring()
      photos.push(...page.photos)
    }
    await saves.bring(mine, save, photos, { rev, at, checked })
    if (!player.displayName && !profile.name && name) profile.name = name
    return meNow()
  }

  async function meNow(): Promise<Me> {
    const here = await saves.load(mine)
    if (!here) throw new Refusal(409, 'no_save')
    return here.me
  }

  let lately: { signedIn: SignedIn; at: number } | undefined
  /** What's here of the games of someone who can have several, and what's in the cloud */
  async function listOf(id: string, there: CloudGame[]) {
    const all = NUMBERS.map(async (game) => {
      const copy = there.find((each) => each.game === game)
      const here = await saves.load(saveIdOf(id, game))
      if (!copy && !here) return []
      const mine = here && aboutOf(here.me)
      // Whichever's newer is most likely the one they'd get
      const about = mine && !(copy && copy.at > mine.at && !here?.isNew) ? mine : copy
      return [{ id: saveIdOf(id, game), game, name: `Game ${game}`, about: about ?? mine }]
    })
    return (await Promise.all(all)).flat() as (Listed & { game: number })[]
  }
  const byLast = (a: Listed, b: Listed) => (b.about?.at ?? 0) - (a.about?.at ?? 0)

  /** All their games, the last one played first. Only asks the cloud if it's where the list is. */
  async function games(): Promise<Listed[]> {
    if (!provider.games) {
      const signedIn = await api.signIn()
      const { player, games, now } = signedIn
      heard(now)
      lately = { signedIn, at: Date.now() }
      return (await listOf(player.id, games)).sort(byLast)
    }
    const all = (await provider.games.list()).map(async ({ id, name, isNew }) => {
      const here = await saves.load(id)
      return here ? [{ id, name, about: aboutOf(here.me) }] : isNew ? [] : [{ id, name }]
    })
    return (await Promise.all(all)).flat().sort(byLast)
  }

  /** Settle which of their games this is about. */
  async function settle(pick: Which, there: CloudGame[]) {
    if (provider.games) {
      game = 1
      mine = player.id
      return
    }
    const all = await listOf(player.id, there)
    const last = (await disk.get<string>(lastOf(player.id))) ?? ''
    const wanted = pick === 'new' ? undefined : (pick?.id ?? last)
    const found = all.find(({ id }) => id === wanted)
    if (pick === 'new') {
      const free = NUMBERS.find((n) => !all.some((each) => each.game === n))
      if (!free) throw new Refusal(409, 'too_many_games')
      game = free
    } else game = (found ?? all.sort(byLast)[0])?.game ?? 1
    mine = saveIdOf(player.id, game)
  }

  /** There's a game open, so it's the one to come back to. */
  async function remember() {
    if (provider.games) await provider.games.begun()
    else await disk.write({ [lastOf(player.id)]: mine })
  }

  /** Find out who they are, and which copy of their game to play. */
  async function arrive(pick?: Which): Promise<Arrival> {
    if (pick === 'new') provider.games?.fresh()
    else if (pick) provider.games?.use(pick.id)
    const arrival = await find(pick)
    if (arrival.me) await remember()
    return arrival
  }

  async function find(pick: Which): Promise<Arrival> {
    const known = await provider.whoHere?.()
    let copy: CloudGame | undefined
    try {
      const isFresh = lately && Date.now() - lately.at < JUST_NOW
      const signedIn = isFresh && lately ? lately.signedIn : await api.signIn()
      if (!isFresh) heard(signedIn.now)
      lately = undefined
      player = signedIn.player
      await settle(pick, signedIn.games)
      copy = signedIn.games.find((each) => each.game === game)
    } catch (error) {
      // Nobody has to be online to play the game that's here
      if (!known || !(error instanceof Refusal)) throw error
      player = known
      await settle(pick, [])
      const here = await saves.load(mine)
      if (here?.isNew) soon(FIRST)
      return { player, me: here?.me }
    }
    const here = await saves.load(mine)
    // A page that closes can't always send its last backup, so catch up before long
    if (here?.isNew) soon(FIRST)
    if (!copy) return { player, me: here?.me }
    if (!here) return { player, me: await bring() }
    // The copy came from here, or it's the one that this was last the same as
    if (copy.device === device || copy.rev === here.backed?.rev) return { player, me: here.me }
    if (!here.isNew) return { player, me: await bring() }

    const there = await api.call('restore', { game })
    await prepare(there.save)
    play.ready(there.save, mine, now())
    return {
      player,
      me: here.me,
      other: {
        me: play.view(there.save),
        bring: () => bring(there),
        async keep() {
          await saves.prefer(mine, there.rev)
          return here.me
        },
      },
    }
  }

  let sending: Promise<void> | undefined
  /** Send a copy of whatever's new to the cloud. Only one goes at a time. */
  function backUp(): Promise<void> {
    sending ??= send().finally(() => {
      sending = undefined
    })
    return sending
  }

  async function send() {
    clearTimeout(timer)
    timer = undefined
    if (clashed) throw new Refusal(409, 'newer_copy')
    for (let more = true; more; ) {
      const bundle = await saves.bundle(mine)
      if (!bundle) return
      sentAt = Date.now()
      const { save, photos, proofs, backed } = bundle
      try {
        const done = await api.call('backup', {
          game,
          rev: backed?.rev ?? '',
          device,
          // The leaderboard asks anyone who signed in for theirs, and the server keeps it
          name: player.displayName ? '' : profile.name,
          base: base.name,
          build: BUILD,
          save,
          photos,
          proofs,
        })
        heard(done.at)
        await saves.backedUp(mine, bundle, done)
        if (done.newer) onNewer?.()
      } catch (error) {
        if (error instanceof Refusal && error.code === 'newer_copy') {
          clashed = true
          onClash?.()
        } else soon(EVERY)
        throw error
      }
      more = bundle.more
    }
  }

  const soon = (wait: number) => {
    if (clashed) return
    timer ??= setTimeout(() => void backUp().catch(() => {}), wait)
  }

  const act = async <Name extends Action>(name: Name, body?: object): Promise<Answer<Name>> => {
    const run = () => saves.act(mine, name, body as Record<string, unknown>)
    const to = name === 'go' ? (body as { to?: string } | undefined)?.to : undefined
    const answer = await (to ? within(to, [], run, to) : run())
    soon(EVERY)
    getRest(answer.me)
    return answer as Answer<Name>
  }

  return {
    now,
    games,
    arrive,
    /** What the server calls the one that's open, out of this player's */
    game: () => game,
    /** What it's kept under here */
    id: () => mine,
    act,
    backUp,
    look,
    renew,
    moveIn,
    /** Whether they've got a country, which they have once they've been there */
    holds,
    /** Whether some animals can be drawn yet */
    canDraw: (animals: string[]) => animals.every((id) => held.has(drawingFileName(id))),
    /** Get the drawings of some animals, wherever they live */
    draw: async (animals: string[]) =>
      void (await Promise.all(animals.map((id) => bringHere([drawingFileName(id)])))),
    /** Get one they've been to, if it isn't here yet */
    fetch: async (country: string) => void (await bringHere(without([country]))),
    /**
     * Get some towns ready that they could begin in, one after another. What's in each only goes as
     * far as the device, and into the game when they're there.
     */
    async ready(towns: string[]): Promise<void> {
      for (const town of towns) {
        await bringHere(without([town.slice(0, 2)]))
        await base.save(drawingsIn(town))
      }
    },
    async begin(body: { town: string; looks?: object; waited?: number }): Promise<Acted> {
      const { town } = body
      const begun = await within(town, [], () => saves.begin(mine, body))
      await remember()
      soon(FIRST)
      return begun
    },
    photos: (which: { before?: number | undefined; only?: number[] } = {}) =>
      saves.photos(mine, which),
    photosOn: (map: string) => saves.photosOn(mine, map),
    /** They're leaving, and may not be back, so send what there is. */
    leaving() {
      if (timer && Date.now() - sentAt > LATELY) void backUp().catch(() => {})
    },
    /** There's a connection again, so send whatever's been waiting for one. */
    reached() {
      triedRest = false
      if (timer) void backUp().catch(() => {})
    },
    /** When the cloud last had a copy from here, by its clock, and whether there's more since */
    async backup(): Promise<{ at: number; isNew: boolean }> {
      const here = await saves.load(mine)
      return { at: here?.backed?.at ?? 0, isNew: here?.isNew ?? false }
    },
    /** Put the copy in the cloud here, whatever's been done since. The page has to load again. */
    async restore() {
      clearTimeout(timer)
      timer = undefined
      await sending?.catch(() => {})
      await bring()
    },
    /** Delete their game here and in the cloud. */
    async remove() {
      clearTimeout(timer)
      await sending?.catch(() => {})
      await api.call('delete', { game, sure: true })
      await saves.remove(mine)
    },
  }
}
