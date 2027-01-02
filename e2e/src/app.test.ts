import { baseFiles } from '@far-afield/drawing/files'
// @vitest-environment node

import { readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { createApp } from '@far-afield/api/app'
import { addRelease, bundledBases, completed, postgresBases } from '@far-afield/api/bases'
import { createPostgresStore, makingTables, type Query } from '@far-afield/api/postgres'
import { createMemoryStore, type Store } from '@far-afield/api/store'
import * as spec from '@far-afield/api-spec/generated/zod.gen'
import { pretendLife } from '@far-afield/dev/pretend-life'
import { dataOf, FORMAT, isDrawing, openBase, releaseOf } from '@far-afield/game/base'
import { livingIn, zonesBeside } from '@far-afield/game/chapters'
import { idOf, makeKey } from '@far-afield/game/key'
import { boxAt, membersOf } from '@far-afield/game/meet'
import { createNature } from '@far-afield/game/nature'
import type { Proof } from '@far-afield/game/proof'
import type { Save } from '@far-afield/game/save'
import { challengeFor } from '@far-afield/life/frame'
import { createSealer } from '@far-afield/life/seal'
import { createApi } from '@far-afield/web/client/api'
import { type Arrival, createHome, type Which } from '@far-afield/web/client/home'
import { latestBase } from '@far-afield/web/device/base'
import { type Disk, memoryDisk } from '@far-afield/web/device/disk'
import type { Files } from '@far-afield/world-data/files'
import { readSeeds } from '@far-afield/world-data/read'
import type { AnimalSeed } from '@far-afield/world-data/types'
import { afterEach, beforeAll, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest'
import * as z from 'zod'

const SETTINGS = {
  LIFE_API: 'https://api.life.test',
  LIFE_CLIENT_ID: 'far-afield',
  LIFE_CLIENT_SECRET: 'shh: %40',
  SESSION_SECRET: 'a secret that is at least 32 characters',
}
const VERIFIER = 'a-verifier-that-is-long-enough-for-the-standard'
const MINE = '7KQ2M-XW4RT-9BHCE-0ZNVA'
const files = baseFiles(readSeeds())
/** Drawings only come when they're needed, so this is what there is to play with without any */
const undrawn = Object.fromEntries(Object.entries(files).filter(([name]) => !isDrawing(name)))
const nature = createNature(dataOf(openBase(files)))
const START = Date.UTC(2026, 5, 1, 12)

let life: ReturnType<typeof pretendLife>
let store: Store
let app: ReturnType<typeof createApp>

const appWith = (store: Store, bases = bundledBases(files)) =>
  createApp(SETTINGS, {
    bases,
    store,
    fetch: async (input, init) => life.handle(new Request(input as string, init)),
  })

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: START })
  life = pretendLife({
    slug: 'far-afield',
    name: 'Far Afield',
    url: 'https://far-afield.test',
    clientId: SETTINGS.LIFE_CLIENT_ID,
    clientSecret: SETTINGS.LIFE_CLIENT_SECRET,
  })
  store = createMemoryStore()
  app = appWith(store)
})
afterEach(() => vi.useRealTimers())
const later = (ms: number) => vi.setSystemTime(Date.now() + ms)

/** In a page, a Request knows which site it's from */
vi.stubGlobal(
  'Request',
  class extends Request {
    constructor(what: RequestInfo | URL, init?: RequestInit) {
      super(typeof what === 'string' ? new URL(what, 'https://far-afield.test') : what, init)
    }
  },
)

const send: typeof fetch = async (what, init) => {
  const request = new Request(what, init)
  const response = await app(request)
  await fitsSpec(new URL(request.url).pathname, response.clone())
  return response
}

/** What `openapi.yaml` says each can be asked, and what it answers */
const SPEC: Record<string, { body?: z.ZodType; answer: z.ZodType }> = {
  '/api/session': { body: spec.zSignInBody, answer: spec.zSignInResponse },
  '/api/backup': { body: spec.zBackUpBody, answer: spec.zBackUpResponse },
  '/api/restore': { body: spec.zRestoreBody, answer: spec.zRestoreResponse },
  '/api/delete': { body: spec.zDeleteGameBody, answer: spec.zDeleteGameResponse },
  '/api/board': { body: spec.zGetBoardBody, answer: spec.zGetBoardResponse },
  '/api/base': { answer: spec.zGetLatestDataResponse },
  '/api/health': { answer: spec.zGetHealthResponse },
}

/** Every answer in these tests has to be what the spec says, with nothing that it doesn't mention */
async function fitsSpec(path: string, response: Response) {
  const says = SPEC[path]?.answer
  if (!says || response.status === 304) return
  const answer = await response.json()
  if (!response.ok) spec.zProblem.parse(answer)
  else (says instanceof z.ZodObject ? z.strictObject(says.shape) : says).parse(answer)
}

/** And so does everything that the real page sends */
async function asksAsSpec(sent: Request) {
  const says = SPEC[new URL(sent.url).pathname]?.body
  if (!says) return
  const packed = sent.headers.get('x-packed') === 'gzip'
  const body = await new Response(
    packed ? sent.body?.pipeThrough(new DecompressionStream('gzip')) : sent.body,
  ).json()
  ;(says instanceof z.ZodObject ? z.strictObject(says.shape) : says).parse(body)
}

// biome-ignore lint/suspicious/noExplicitAny: tests look at whatever comes back
type Answer = { status: number; error?: string; [name: string]: any }
const post = async (name: string, body: unknown = {}, as = ''): Promise<Answer> => {
  const response = await send(`/api/${name}`, {
    method: 'POST',
    headers: { authorization: `Bearer ${as}` },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })
  return { status: response.status, ...(await response.json()) }
}

async function codeFor() {
  const allowed = await life.handle(
    new Request('https://life.test/pretend/authorize', {
      method: 'POST',
      body: JSON.stringify({
        scope: 'player:read scores:write',
        codeChallenge: await challengeFor(VERIFIER),
        codeChallengeMethod: 'S256',
        allowed: true,
      }),
    }),
  )
  return { code: (await allowed.json()).code, codeVerifier: VERIFIER }
}

/** Someone playing on a device, with the page's own code and the real server. */
async function playingOn(
  disk: Disk,
  key: string,
  online = { is: true },
  id = 'direct',
  which?: Which,
) {
  const asked: string[] = []
  const ask: typeof fetch = async (what, init) => {
    if (!online.is) throw new TypeError('Offline')
    const request = new Request(what, init)
    if (request.url.includes('/api/base')) asked.push(request.url)
    await asksAsSpec(request.clone())
    return send(request)
  }
  const provider = {
    id,
    platform: id === 'life' ? ('life' as const) : ('browser' as const),
    signIn: async () => (id === 'life' ? codeFor() : { key }),
    whoHere: async () => (id === 'life' ? undefined : { id: await idOf(key), displayName: '' }),
  }
  const api = createApi(provider, ask)
  const base = await latestBase(disk, { start: () => {}, came: () => {} }, ask)
  const clash = vi.fn()
  const home = await createHome({ provider, api, disk, base, onClash: clash })
  const arrival = await home.arrive(which)
  return { home, api, arrival, online, asked, clash, disk, id: home.id() }
}
type Playing = Awaited<ReturnType<typeof playingOn>>

/** Walk up to something on a map and photograph it. */
async function shoot({ home, id }: Pick<Playing, 'home' | 'id'>, place: string, n = 0) {
  const { where, land, spots } = nature.placeOf(place)
  const { spots: busy } = await home.act('signs')
  const taken = []
  for (const spot of spots.filter(({ i, kind }) => busy.includes(i) && kind === 'grass')) {
    if (taken.length > n) break
    later(20_000)
    const x = spot.x - 60
    const found = await home.act('find', { spot: spot.i, x, y: spot.y })
    const animal = nature.guide.animals.get(found.animal)
    const member = animal && membersOf(animal, spot, found.seed, land)[0]
    if (!member) continue
    const [left, top, right, bottom] = boxAt(member)
    const aim = { x, y: spot.y, away: 60, mm: 50, cx: (left + right) / 2, cy: (top + bottom) / 2 }
    later(1000)
    const { photo } = await home.act('photo', { ...aim, portrait: false, notes: [found.note] })
    if (photo) taken.push(photo)
  }
  expect(where.id, id).toBe(place)
  expect(taken.length).toBeGreaterThan(n)
  return taken
}
async function begun(key = makeKey(), disk = memoryDisk()) {
  const one = await playingOn(disk, key)
  expect(one.arrival.me).toBeUndefined()
  await one.home.begin({ town: 'GB-ENG-T1', looks: { hair: 'curly' } })
  await one.home.act('go', { by: 'walk', to: 'GB-ENG-07' })
  later(60_000)
  return { ...one, key }
}
const meOf = (arrival: Arrival) => {
  if (!arrival.me) throw new Error('No game')
  return arrival.me
}

describe('signing in', () => {
  it('uses Life, and keeps the token sealed', async () => {
    const code = { provider: 'life', ...(await codeFor()) }
    const body = await post('session', code)
    expect(body.status).toBe(200)
    expect(body.player.displayName).toBeTruthy()
    expect(body.copy).toBeUndefined()
    expect(JSON.stringify(body)).not.toContain(SETTINGS.LIFE_CLIENT_SECRET)
    // A code only works once
    expect((await post('session', code)).status).toBe(401)
  })

  it('turns away anything else', async () => {
    expect((await post('session', 'not json')).status).toBe(400)
    expect((await post('session', { provider: 'life', code: 1 })).status).toBe(400)
    expect((await post('session', 'x'.repeat(9_000))).status).toBe(413)
    for (const provider of ['made-up', 'constructor', 1, null])
      expect((await post('session', { provider })).status).toBe(400)
    expect((await post('nothing')).status).toBe(404)
    for (const name of ['backup', 'restore', 'board', 'delete'])
      expect((await post(name, {}, 'made-up')).status, name).toBe(401)
    const { session } = await post('session', { provider: 'direct' })
    expect((await post('board', {}, session)).status).toBe(200)
    later(13 * 3_600_000)
    expect((await post('board', {}, session)).status).toBe(401)
  })

  it('takes a key the page made, and the sealed ones from before', async () => {
    const key = makeKey()
    const typed = key.toLowerCase().replaceAll('-', ' ')
    const first = await post('session', { provider: 'direct', key: typed })
    expect(first).toMatchObject({ key, player: { id: await idOf(key), displayName: '' } })
    const sealer = createSealer(SETTINGS.SESSION_SECRET)
    const old = await sealer.seal('guest', 'guest-from-before', Date.now() + 1000)
    const back = await post('session', { provider: 'direct', key: old })
    expect(back.player.id).toBe('guest-from-before')
    expect(await sealer.open('guest', back.key, Date.now() + 1000)).toBe('guest-from-before')
  })
})

describe('copies in the cloud', () => {
  it('bring a whole game back on another device, photos and all', async () => {
    const one = await begun()
    await shoot(one, 'GB-ENG-07', 3)
    await one.home.backUp()
    const two = await playingOn(memoryDisk(), one.key)
    const { me } = await one.home.act('signs')
    expect(two.arrival.me).toEqual(me)
    const [here, there] = await Promise.all([one.home.photos(), two.home.photos()])
    expect(there.photos.map(({ n }) => n)).toEqual(here.photos.map(({ n }) => n))
    expect(there.photos[0]?.seen).toEqual(here.photos[0]?.seen)
    // And it carries on from there
    await shoot(two, 'GB-ENG-07')
    await two.home.backUp()
    expect(two.clash).not.toHaveBeenCalled()
  })

  it('bring back more photos than fit in one answer, and leave out any on film', async () => {
    const key = makeKey()
    const id = await idOf(key)
    const one = await begun(key)
    const [photo] = await shoot(one, 'GB-ENG-07')
    await one.home.backUp()
    const there = await store.load(id)
    if (!there || !photo) throw new Error('No copy')
    there.save.counts.photos = 2300
    there.save.film.shots = [{ ...photo, n: 2299 }]
    await store.keep(id, there.save, there.version)
    await store.addPhotos(
      id,
      Array.from({ length: 2300 }, (_, i) => ({ ...photo, n: i + 1 })),
    )
    const two = await playingOn(memoryDisk(), key)
    const all = Array.from({ length: 2300 }, (_, i) => i + 1)
    const { photos } = await two.home.photos({ only: all })
    expect(photos.map(({ n }) => n)).toEqual(all.filter((n) => n !== 2299))
  })

  it('send nothing when nothing’s new, and only new photos when something is', async () => {
    const one = await begun()
    await shoot(one, 'GB-ENG-07', 1)
    const add = vi.spyOn(store, 'addPhotos')
    await one.home.backUp()
    const keep = vi.spyOn(store, 'keep')
    await one.home.backUp()
    expect(keep).not.toHaveBeenCalled()
    await one.home.act('wait', { hours: 1 })
    await one.home.backUp()
    expect(keep).toHaveBeenCalledTimes(1)
    expect(add).toHaveBeenCalledTimes(1)
  })

  it('aren’t needed to play, and catch up once there’s a connection', async () => {
    const online = { is: true }
    const disk = memoryDisk()
    const key = makeKey()
    const one = await playingOn(disk, key, online)
    await one.home.begin({ town: 'GB-ENG-T1', looks: {} })
    await one.home.moveIn('GB-ENG-T1')
    online.is = false
    await one.home.act('go', { by: 'walk', to: 'GB-ENG-07' })
    const taken = await shoot(one, 'GB-ENG-07')
    await expect(one.home.backUp()).rejects.toThrow('offline')
    expect(meOf((await playingOn(disk, key, online)).arrival).counts.photos).toBe(taken.length)
    online.is = true
    await one.home.backUp()
    expect((await store.standing(one.id))?.score).toBe((await one.home.act('signs')).me.score)
  })

  it('aren’t taken as sent if a network’s own sign-in page answers', async () => {
    const provider = { id: 'direct', platform: 'browser' as const, signIn: async () => ({}) }
    const page = async () =>
      new Response('<h1>Welcome to the hotel</h1>', { headers: { 'content-type': 'text/html' } })
    await expect(createApi(provider, page).call('board', {})).rejects.toThrow('offline')
    const broken = async () => new Response('<h1>Bad gateway</h1>', { status: 502 })
    await expect(createApi(provider, broken).call('board', {})).rejects.toThrow('server_error')
  })

  it('don’t mind if their answer never gets back', async () => {
    const one = await begun()
    const keep = store.keep
    store.keep = async (...all) => {
      await keep(...all)
      throw new Error('Cut off')
    }
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {})
    await expect(one.home.backUp()).rejects.toThrow('server_error')
    quiet.mockRestore()
    store.keep = keep
    await one.home.act('wait', { hours: 1 })
    await one.home.backUp()
    expect(one.clash).not.toHaveBeenCalled()
  })

  it('never take the place of a newer one from another device, until someone chooses', async () => {
    const one = await begun()
    await one.home.backUp()
    const two = await playingOn(memoryDisk(), one.key)
    await two.home.act('wait', { hours: 3 })
    await two.home.backUp()
    // Nothing new was done here, so it just catches up
    const back = await playingOn(one.disk, one.key)
    expect(back.arrival.other).toBeUndefined()
    const { waited } = (await two.home.act('signs')).me
    expect(meOf(back.arrival).waited).toBe(waited)

    await back.home.act('wait', { hours: 5 })
    await two.home.act('wait', { hours: 1 })
    await two.home.backUp()
    await expect(back.home.backUp()).rejects.toThrow('newer_copy')
    expect(back.clash).toHaveBeenCalledTimes(1)
    const { arrival, home } = await playingOn(one.disk, one.key)
    expect(meOf(arrival).waited).toBeCloseTo(waited + 5)
    expect(arrival.other?.me.waited).toBeCloseTo(waited + 1)
    await arrival.other?.keep()
    await home.backUp()
    expect((await store.load(one.id))?.save.waited).toBeCloseTo(waited + 5)
    // Now the other device is behind
    await two.home.act('wait', { hours: 1 })
    const again = await playingOn(two.disk, one.key)
    expect((await again.arrival.other?.bring())?.waited).toBeCloseTo(waited + 5)
  })

  it('don’t come here from a newer version, whether or not there’s one here', async () => {
    // A newer server would answer with a save that today's spec doesn't allow
    const { '/api/restore': today } = SPEC
    SPEC['/api/restore'] = { answer: z.unknown() }
    onTestFinished(() => {
      if (today) SPEC['/api/restore'] = today
    })
    const one = await begun()
    await one.home.backUp()
    const two = await playingOn(memoryDisk(), one.key)
    await one.home.act('wait', { hours: 1 })
    const there = await store.load(one.id)
    if (!there) throw new Error('Nothing was backed up')
    await store.keep(one.id, { ...there.save, v: 2 } as unknown as Save, there.version)
    await expect(playingOn(memoryDisk(), one.key)).rejects.toThrow('newer_save')
    await expect(playingOn(two.disk, one.key)).rejects.toThrow('newer_save')
    // They've played here too, and this page can't offer a choice that it can't read
    await expect(playingOn(one.disk, one.key)).rejects.toThrow('newer_save')
    expect((await store.load(one.id))?.save.v).toBe(2)
  })

  it('can be put back here, in place of whatever’s been done since', async () => {
    const one = await begun()
    expect(await one.home.backup()).toEqual({ at: 0, isNew: true })
    await one.home.backUp()
    expect(await one.home.backup()).toEqual({ at: Date.now(), isNew: false })
    const { waited } = (await one.home.act('signs')).me
    await shoot(one, 'GB-ENG-07')
    await one.home.act('wait', { hours: 5 })
    expect((await one.home.backup()).isNew).toBe(true)
    await one.home.restore()
    const { me } = (await playingOn(one.disk, one.key)).arrival
    expect(me).toMatchObject({ waited, counts: { photos: 0 } })
    expect((await one.home.photos()).photos).toEqual([])
  })

  it('are deleted for good', async () => {
    const one = await begun()
    await shoot(one, 'GB-ENG-07')
    await one.home.backUp()
    const { session } = await post('session', { provider: 'direct', key: one.key })
    expect((await post('delete', {}, session)).status).toBe(400)
    await one.home.remove()
    expect(await store.load(one.id)).toBeUndefined()
    expect(await store.standing(one.id)).toBeUndefined()
    expect((await playingOn(one.disk, one.key)).arrival.me).toBeUndefined()
  })

  it('are only read so far, however small they were packed', async () => {
    const { session } = await post('session', { provider: 'direct' })
    const bomb = new Blob([' '.repeat(20_000_000)])
      .stream()
      .pipeThrough(new CompressionStream('gzip'))
    const packed = await new Response(bomb).blob()
    expect(packed.size).toBeLessThan(50_000)
    const headers = { authorization: `Bearer ${session}`, 'x-packed': 'gzip' }
    const sent = (body: Blob | string) => send('/api/backup', { method: 'POST', headers, body })
    expect((await sent(packed)).status).toBe(413)
    expect((await sent('not packed')).status).toBe(400)
    const fine = { rev: '', device: 'a', photos: [], proofs: [] }
    for (const save of [null, {}, { v: 1 }, { v: 1, best: {}, film: {}, counts: { photos: 'x' } }])
      expect((await post('backup', { ...fine, save }, session)).status).toBe(400)
  })
})

describe('what arrives', () => {
  /** A real save, as the page sent it */
  async function sending() {
    const { home, key } = await begun()
    await home.backUp()
    const session = (await post('session', { provider: 'direct', key })).session
    const { save, rev } = await post('restore', {}, session)
    const good = { rev, device: 'a device', save, photos: [], proofs: [] }
    return { session, good }
  }

  it('is kept whole, even where the spec doesn’t mention it', async () => {
    const { session, good } = await sending()
    const save = { ...good.save, coins: 4321, later: { on: true } }
    expect((await post('backup', { ...good, save }, session)).status).toBe(200)
    expect((await post('restore', {}, session)).save).toEqual(save)
  })

  it('is refused if it isn’t what the spec says, and nothing’s lost', async () => {
    const { session, good } = await sending()
    const bad: [string, unknown][] = [
      ['rev', 1],
      ['device', ''],
      ['device', 'x'.repeat(65)],
      ['device', undefined],
      ['save', null],
      ['save', { ...good.save, v: 2 }],
      ['save', { v: 1 }],
      ['photos', 'none'],
      ['photos', Array(501).fill({ n: 1 })],
      ['proofs', Array(501).fill({})],
      ['game', 7],
      ['game', '1'],
    ]
    for (const [name, value] of bad)
      expect(await post('backup', { ...good, [name]: value }, session), name).toEqual({
        status: 400,
        error: 'bad_request',
      })
    for (const body of [[], null, 1, { game: 0 }])
      expect((await post('board', body, session)).status).toBe(400)
    expect((await post('delete', { sure: 'yes' }, session)).status).toBe(400)
    expect((await post('restore', {}, session)).save).toEqual(good.save)
  })

  it('only loses the parts that are no good', async () => {
    const { session, good } = await sending()
    const body = {
      ...good,
      name: 7,
      base: null,
      build: 3,
      photos: [null, 'photo', { n: 'one' }, { n: 1, made: 'up' }],
      proofs: [null, 4, { at: 'noon' }, { at: Date.now(), points: 2 }],
      save: { ...good.save, coins: 99 },
    }
    expect((await post('backup', body, session)).status).toBe(200)
    expect((await post('restore', {}, session)).save.coins).toBe(99)
    const unknown = { provider: 'direct', key: null, platform: 'a fridge' }
    expect((await post('session', unknown)).status).toBe(200)
  })
})

describe('the leaderboard', () => {
  /** Everything a device would send, for someone to change first */
  async function sending() {
    // Always the same player, as what's about is different for each
    const one = await begun(MINE)
    await shoot(one, 'GB-ENG-07', 2)
    const { session } = await post('session', { provider: 'direct', key: one.key })
    const kept = await one.disk.get<{ save: Save }>(`save/${one.id}`)
    const proofs = new Map(
      (await one.disk.list<Proof>('proof/', 'proof/\uffff')).map(([, each]) => [each.at, each]),
    )
    if (!kept) throw new Error('No game')
    return {
      ...one,
      session,
      body: {
        rev: '',
        device: 'a',
        name: 'Sam',
        save: kept.save,
        photos: [],
        proofs: [...proofs.values()],
      },
    }
  }
  const scoreAfter = async (body: object, session: string) => {
    const { status } = await post('backup', body, session)
    expect(status).toBe(200)
    return (await post('board', {}, session)).score
  }

  it('counts every photo the game does, for anyone playing by the rules', async () => {
    const { body, session } = await sending()
    expect(body.save.score).toBeGreaterThan(0)
    expect(await scoreAfter(body, session)).toBe(body.save.score)
    expect(await post('board', {}, session)).toMatchObject({
      top: [{ name: 'Sam', platform: 'browser', rank: 1, score: body.save.score, isYou: true }],
      you: { rank: 1 },
    })
  })

  it('takes no notice of a save that’s been changed', async () => {
    const { body, session } = await sending()
    const { save } = body
    const edited = { ...save, score: 1e9, coins: 1e9 }
    edited.best = { ...save.best, unicorn: { points: 1e9, stars: 3, times: 1, n: 1 } }
    expect(await scoreAfter({ ...body, save: edited }, session)).toBe(save.score)
  })

  it('throws out proof that’s been changed, or that’s someone else’s', async () => {
    const mine = await sending()
    const { body, session } = mine
    const change = (by: (proof: Proof) => object) => ({
      ...body,
      proofs: body.proofs.map((proof) => ({ ...proof, ...by(proof) })),
    })
    const noted = (by: object) =>
      change(({ notes }) => ({ notes: notes?.map((note) => ({ ...note, ...by })) }))
    const DAY = 86_400_000
    for (const [what, forged] of Object.entries({
      future: change(({ at }) => ({ at: at + DAY })),
      'long ago': change(({ at }) => ({ at: at - 60 * DAY })),
      'another map': change(() => ({ place: 'KE-15' })),
      'no such place': change(() => ({ place: 'nowhere' })),
      'another time': noted({ at: START - DAY }),
      'looked away': change(({ aim }) => ({ aim: { ...aim, cx: aim.cx + 600 } })),
      'made-up camera': change(() => ({ camera: 'the-best-one' })),
      'no such release': change(() => ({ base: 'mine' })),
      nonsense: { ...body, proofs: [null, 5, {}, { at: 'x' }, { at: START, aim: null }] },
    })) {
      const { session } = await post('session', { provider: 'direct' })
      const real = await post('backup', { ...forged, device: 'b' }, session)
      expect(real.status, what).toBe(200)
      expect((await post('board', {}, session)).score, what).toBe(0)
    }
    // All of it's real, but it isn't theirs, so it only counts for whatever they'd have found there
    const counted: number[] = []
    for (let n = 0; n < 8; n++) {
      const other = await post('session', { provider: 'direct' })
      await scoreAfter(body, other.session)
      const theirs = (await store.standing(other.player.id))?.checked.best ?? {}
      const found = await Promise.all(
        body.proofs.flatMap(({ place, notes = [] }) =>
          notes.map((note) => nature.whatsAt(other.player.id, nature.placeOf(place).where, note)),
        ),
      )
      const own = new Set(found.map((each) => each?.animal.id))
      expect(Object.keys(theirs).filter((id) => !own.has(id))).toEqual([])
      counted.push(Object.keys(theirs).length)
    }
    expect(Math.min(...counted)).toBeLessThan(Object.keys(body.save.best).length)
    // Claiming more for a real photo, or that it was of something else, gets what it's really worth
    const greedy = change(({ points, notes }) => ({
      points: points.map(([id]) => [id, 1e6]),
      notes: notes?.map((note) => ({ ...note, lure: 'snow-leopard' })),
    }))
    expect(await scoreAfter(greedy, session)).toBe(body.save.score)
  })

  it('won’t believe a photo slipped in from before', async () => {
    const { body, session, id } = await sending()
    const [first, ...rest] = body.proofs.toSorted((a, b) => a.at - b.at)
    if (!first) throw new Error('No photos')
    const some = await scoreAfter({ ...body, proofs: rest }, session)
    const { version = '' } = (await store.load(id)) ?? {}
    expect(await scoreAfter({ ...body, rev: version, proofs: [first] }, session)).toBe(some)
  })

  it('won’t believe photos taken all at once, with no time to walk between them', async () => {
    const { body, session } = await sending()
    const start = Math.min(...body.proofs.map(({ at }) => at))
    const rushed = body.proofs.map((proof, i) => ({ ...proof, at: start + i }))
    expect(await scoreAfter({ ...body, proofs: rushed }, session)).toBeLessThan(body.save.score)
  })

  it('keeps the score of anyone from when the server ran the game', async () => {
    const one = await sending()
    const id = 'guest-from-before'
    const before = {
      ...one.body.save,
      best: { 'red-fox': { points: 40, stars: 3, times: 2, n: 1 } },
    }
    await store.keep(id, before)
    const sealer = createSealer(SETTINGS.SESSION_SECRET)
    const key = await sealer.seal('guest', id, Date.now() + 1000)
    const { session, copy } = await post('session', { provider: 'direct', key })
    const cheating = { ...before, best: { 'red-fox': { points: 1e6, stars: 3, times: 2, n: 1 } } }
    const body = { ...one.body, rev: copy.rev, save: cheating, proofs: [] }
    expect(await scoreAfter(body, session)).toBe(40)
  })

  it('has everyone on it with where they play, and sends Life its own players’ scores too', async () => {
    const one = await playingOn(memoryDisk(), '', undefined, 'life')
    await one.home.begin({ town: 'GB-ENG-T1', looks: {} })
    await one.home.act('go', { by: 'walk', to: 'GB-ENG-07' })
    later(60_000)
    await shoot(one, 'GB-ENG-07')
    await one.home.backUp()
    const { me } = await one.home.act('signs')
    const board = await one.api.call('board', {})
    // Nobody chose to show their Life name here, so it isn't on ours until they pick one
    const line = { name: '', platform: 'life', rank: 1, score: me.score }
    expect(board).toMatchObject({ name: '', score: me.score, top: [{ ...line, isYou: true }] })
    expect(JSON.stringify(board)).not.toContain(one.arrival.player.displayName)
    line.name = 'Foxy'
    expect((await one.api.call('board', { name: ' Foxy ' })).name).toBe('Foxy')
    await one.home.act('wait', { hours: 1 })
    await one.home.backUp()
    expect(board.scoreId).toBeTruthy()
    expect((await one.api.call('board', {})).scoreId).toBe(board.scoreId)

    const { session } = await post('session', { provider: 'direct' })
    const theirs = await post('board', {}, session)
    expect(theirs.top).toEqual([{ ...line, isYou: false }])
    expect(theirs.scoreId).toBeUndefined()

    // If Life has a problem, the score is still on ours
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {})
    life.handle = async () => new Response('{}', { status: 500 })
    const alone = await one.api.call('board', {})
    quiet.mockRestore()
    expect(alone.top).toEqual([{ ...line, isYou: true }])
    expect(alone.scoreId).toBeUndefined()
  })

  it('believes the page about an app, but never that it’s Life', async () => {
    const { body, key } = await sending()
    for (const [says, shown] of [
      ['ios', 'ios'],
      ['life', 'browser'],
      ['a fridge', 'browser'],
      ['android', 'android'],
    ]) {
      const { session } = await post('session', { provider: 'direct', key, platform: says })
      await post('backup', { ...body, rev: '' }, session)
      expect((await post('board', {}, session)).top, says).toMatchObject([{ platform: shown }])
    }
  })
})

const schema = readFileSync(`${import.meta.dirname}/../../services/api/schema.sql`, 'utf8')
const on = (db: PGlite): Query =>
  makingTables(
    async (text, values) => (await db.query<Record<string, unknown>>(text, values)).rows,
    schema,
  )

describe('several games for one person', () => {
  const onLife = (disk: Disk, which?: Which) => playingOn(disk, '', undefined, 'life', which)
  const ids = async (home: Playing['home']) => (await home.games()).map(({ id }) => id)

  it('are kept apart, here and in the cloud, and the last one opens first', async () => {
    const disk = memoryDisk()
    const one = await onLife(disk)
    await one.home.begin({ town: 'GB-ENG-T1', looks: {} })
    await one.home.act('go', { by: 'walk', to: 'GB-ENG-07' })
    later(60_000)
    await shoot(one, 'GB-ENG-07')
    await one.home.backUp()
    const first = (await one.home.act('signs')).me

    const two = await onLife(disk, 'new')
    expect(two.arrival.me).toBeUndefined()
    // Nothing's kept until it begins, so the first is still the one to open
    expect((await onLife(disk)).id).toBe(one.id)
    later(60_000)
    await two.home.begin({ town: 'GB-ENG-T1', looks: {} })
    await two.home.backUp()
    expect(two.id).toBe(`${one.id}~2`)
    expect((await onLife(disk)).id).toBe(two.id)
    expect(await ids(two.home)).toEqual([two.id, one.id])
    expect(meOf((await onLife(disk, { id: one.id })).arrival)).toEqual(first)

    // A device that's never seen them has both to pick from
    const other = memoryDisk()
    const there = await onLife(other, { id: one.id })
    expect(meOf(there.arrival).best).toEqual(first.best)
    expect((await there.home.photos()).photos.length).toBeGreaterThan(0)
    expect(await there.home.games()).toMatchObject([
      { name: 'Game 2', about: { animals: 0 } },
      { name: 'Game 1', about: { animals: Object.keys(first.best).length, coins: first.coins } },
    ])
    await two.home.remove()
    expect(await store.load(two.id)).toBeUndefined()
    expect(await store.load(one.id)).toBeTruthy()
    // The number that's free again is the next one's
    expect((await onLife(disk, 'new')).id).toBe(two.id)
  })

  it('stop at as many as there’s room for', async () => {
    const disk = memoryDisk()
    for (let i = 0; i < 6; i++) {
      const { home } = await onLife(disk, 'new')
      await home.begin({ town: 'GB-ENG-T1', looks: {} })
    }
    await expect(onLife(disk, 'new')).rejects.toThrow('too_many_games')
    const { session } = await post('session', { provider: 'life', ...(await codeFor()) })
    for (const game of [0, 7, 1.5, '2', null, '~'])
      expect((await post('restore', { game }, session)).status).toBe(400)
  })

  const ranks = async () => {
    const disk = memoryDisk()
    const one = await onLife(disk)
    await one.home.begin({ town: 'GB-ENG-T1', looks: {} })
    await one.home.act('go', { by: 'walk', to: 'GB-ENG-07' })
    later(60_000)
    await shoot(one, 'GB-ENG-07')
    await one.home.backUp()
    await one.api.call('board', { game: 1, name: 'Foxy' })
    const { score } = (await one.home.act('signs')).me
    const two = await onLife(disk, 'new')
    await two.home.begin({ town: 'GB-ENG-T1', looks: {} })
    await two.home.backUp()
    const line = { name: 'Foxy', platform: 'life', rank: 1, score, isYou: true }
    const board = await two.api.call('board', { game: 2 })
    // One line for them, by one name, and Life never hears about the lower score
    expect(board).toMatchObject({ name: 'Foxy', score: 0 })
    expect(board.top).toEqual([line])
    expect(board.scoreId).toBeUndefined()
    await two.home.act('go', { by: 'walk', to: 'GB-ENG-07' })
    later(60_000)
    await shoot(two, 'GB-ENG-07')
    await two.home.backUp()
    await two.api.call('board', { game: 2, name: 'Vixen' })
    const { top } = await one.api.call('board', { game: 1 })
    expect(top).toEqual([{ ...line, name: 'Vixen', score: expect.any(Number) }])
    expect(top[0]?.score).toBeGreaterThanOrEqual(score)
  }
  it('have one line on the leaderboard between them, and one name', ranks)
  it('have one line in Postgres too, and none if any of them is hidden', async () => {
    const db = new PGlite()
    const query = on(db)
    store = createPostgresStore(query)
    app = appWith(store)
    await ranks()
    await db.exec(`update scores set hidden = true where player like '%~2'`)
    expect((await store.ranking(20, 'nobody')).top).toEqual([])
    await db.close()
  })
})

describe('in Postgres', () => {
  it('makes its own tables, plays a whole game, and hands out the base data', async () => {
    const db = new PGlite()
    // As it was before there was anything but saves
    await db.exec(
      `create table saves (player text primary key, version bigint not null default 1,
       save json not null, changed_at timestamptz not null default now())`,
    )
    const query = on(db)
    store = createPostgresStore(query)
    app = appWith(store, postgresBases(query, files))
    const one = await begun()
    await shoot(one, 'GB-ENG-07', 2)
    await one.home.backUp()
    const { me } = await one.home.act('signs')
    expect(await one.api.call('board', { name: 'Sam' })).toMatchObject({
      score: me.score,
      top: [{ name: 'Sam', rank: 1, score: me.score }],
    })
    const two = await playingOn(memoryDisk(), one.key)
    expect(two.arrival.me).toEqual(me)
    await two.home.remove()
    for (const table of ['saves', 'photos', 'scores'])
      expect((await db.query(`select * from ${table}`)).rows, table).toEqual([])
    await db.close()
  })

  it('moves a device to a new release, getting only what changed, and checks old photos by the old one', async () => {
    const db = new PGlite()
    const query = on(db)
    store = createPostgresStore(query)
    app = appWith(store, postgresBases(query, files))
    const one = await begun()
    await shoot(one, 'GB-ENG-07', 2)

    // Every animal in the UK goes, so none of those photos could be taken now
    const place = JSON.parse(files['place-GB'] ?? '')
    const { 'place-KE': _maps, ...home } = undrawn
    const changed: Files = {
      ...files,
      'place-GB': JSON.stringify({ ...place, animals: place.animals.slice(0, 1) }),
    }
    expect(await addRelease(query, changed)).toBe(true)
    expect(await addRelease(query, changed)).toBe(false)
    const asked: string[] = []
    const ask: typeof fetch = (what, init) => {
      asked.push(new Request(what, init).url)
      return send(what, init)
    }
    const start = vi.fn()
    const latest = await latestBase(one.disk, { start, came: () => {} }, ask)
    expect(latest.files).toEqual({ ...home, 'place-GB': changed['place-GB'] })
    expect(asked).toHaveLength(2)
    expect(start).toHaveBeenCalledWith(Buffer.byteLength(changed['place-GB'] ?? ''), false)
    await one.home.backUp()
    const { me } = await one.home.act('signs')
    expect((await store.standing(one.id))?.score).toBe(me.score)

    // Going back to what there was before only happens if it's asked for
    expect(await addRelease(query, files)).toBe(false)
    expect(await addRelease(query, files, true)).toBe(true)
    const { 'place-GB': _uk, ...common } = home
    const fresh = await latestBase(memoryDisk(), { start, came: () => {} }, ask)
    expect(fresh.files).toEqual(common)
    expect(await addRelease(query, changed, true)).toBe(true)

    // Without a connection, or if a file won't come, it's as it was
    for (const broken of [
      () => Promise.reject(new TypeError('Offline')),
      async (what: Request) => (/base\/\w/.test(what.url) ? new Response('{}') : send(what)),
    ])
      expect(
        await latestBase(one.disk, { start, came: () => {} }, broken as typeof fetch),
      ).toMatchObject({ name: latest.name, files: latest.files })
    await expect(
      latestBase(memoryDisk(), { start, came: () => {} }, () => Promise.reject(new TypeError())),
    ).rejects.toThrow()
    await db.close()
  })
})

describe('a country', () => {
  const inKenya = ['place-KE']
  /** Someone at the airport in London, with a passport and the money for it */
  async function atTheAirport(online = { is: true }) {
    const disk = memoryDisk()
    const key = makeKey()
    const one = await playingOn(disk, key, online)
    await one.home.begin({ town: 'GB-ENG-T1', looks: {} })
    const name = `save/${one.id}`
    const kept = await disk.get<{ version: number; save: Save }>(name)
    if (!kept) throw new Error('No game')
    kept.save.coins = 5000
    kept.save.kit.push('passport')
    await disk.write({ [name]: kept })
    return { ...one, key, online }
  }
  const held = async (disk: Disk) =>
    Object.keys(
      (
        await latestBase(disk, { start: () => {}, came: () => {} }, () =>
          Promise.reject(new TypeError()),
        )
      ).files,
    )
  const fly = { by: 'flight', to: 'KE-T1' }

  it('comes to the device when someone flies there, and stays', async () => {
    const one = await atTheAirport()
    expect(one.home.holds('GB')).toBe(true)
    expect(one.home.holds('KE')).toBe(false)
    expect(await held(one.disk)).not.toEqual(expect.arrayContaining(inKenya))
    await one.home.act('go', fly)
    expect(one.home.holds('KE')).toBe(true)
    await one.home.act('go', { by: 'walk', to: 'KE-11' })
    await shoot(one, 'KE-11')
    // It's all there the next time, with no connection
    one.online.is = false
    expect(await held(one.disk)).toEqual(expect.arrayContaining(inKenya))
    const again = await playingOn(one.disk, one.key, one.online)
    expect(meOf(again.arrival).place).toBe('KE-11')
    await again.home.act('signs')
  })

  it('needs a connection the first time, and costs nothing without one', async () => {
    const one = await atTheAirport()
    one.online.is = false
    await expect(one.home.act('go', fly)).rejects.toThrow('no_zone')
    const { me } = await one.home.act('signs')
    expect([me.place, me.coins]).toEqual(['GB-ENG-T1', 5000])
    one.online.is = true
    await one.home.act('go', fly)
  })

  it('is the one they’re in when a game loads, and the rest come while they play', async () => {
    const one = await atTheAirport()
    await one.home.act('go', fly)
    await one.home.backUp()
    const { home, arrival } = await playingOn(memoryDisk(), one.key)
    expect(meOf(arrival).place).toBe('KE-T1')
    expect([home.holds('GB'), home.holds('KE')]).toEqual([false, true])
    await home.act('signs')
    await home.fetch('GB')
    expect(home.holds('GB')).toBe(true)
  })
})

describe('a zone', () => {
  const [LONDON, WEALD, DOWNS] = ['GB-ENG-T1', 'GB-ENG-07', 'GB-ENG-11']
  const living = (place: string) => livingIn(nature.guide, place)
  const asksFor = (asked: string[], names: string[]) => {
    const hashes = new Map(Object.entries(listed).map(([name, { hash }]) => [hash, name]))
    expect(asked.map((url) => hashes.get(url.split('/').at(-1) ?? '')).toSorted()).toEqual(
      names.toSorted(),
    )
  }
  let listed: Awaited<ReturnType<typeof releaseOf>>['files']
  beforeAll(async () => {
    listed = (await releaseOf(files)).files
  })

  it('brings only the animals that live there, and only the first time', async () => {
    const one = await begun()
    expect(one.home.canDraw(living(WEALD))).toBe(true)
    const before = [...living(LONDON), ...living(WEALD)]
    const fresh = living(DOWNS).filter((id) => !before.includes(id))
    expect(fresh.length).toBeGreaterThan(0)
    expect(one.home.canDraw(fresh.slice(0, 1))).toBe(false)

    one.asked.length = 0
    await one.home.act('go', { by: 'walk', to: DOWNS })
    asksFor(
      one.asked,
      fresh.map((id) => `drawing-${id}`),
    )
    expect(one.home.canDraw(living(DOWNS))).toBe(true)
    one.asked.length = 0
    await one.home.act('go', { by: 'walk', to: WEALD })
    expect(one.asked).toEqual([])

    // The next time it's all on the device, with no connection
    one.online.is = false
    const again = await playingOn(one.disk, one.key, one.online)
    expect(again.home.canDraw(living(WEALD))).toBe(true)
    await again.home.act('go', { by: 'walk', to: DOWNS })
    expect(again.home.canDraw(living(DOWNS))).toBe(true)
  })

  it('is a town or a map, and only has its own animals loaded once they’re there', async () => {
    const one = await playingOn(memoryDisk(), makeKey())
    await one.home.begin({ town: LONDON, looks: { hair: 'curly' } })
    const wild = living(WEALD).filter((id) => !living(LONDON).includes(id))
    const town = living(LONDON).filter((id) => !living(WEALD).includes(id))
    expect(Math.min(wild.length, town.length)).toBeGreaterThan(0)
    expect(one.home.canDraw(living(LONDON))).toBe(true)
    expect(wild.some((id) => one.home.canDraw([id]))).toBe(false)

    // The zones beside it come to the device, and not into the game
    await one.home.moveIn(LONDON)
    expect(wild.some((id) => one.home.canDraw([id]))).toBe(false)
    one.asked.length = 0
    one.online.is = false
    await one.home.act('go', { by: 'walk', to: WEALD })
    expect(one.home.canDraw(living(WEALD))).toBe(true)
    await one.home.moveIn(WEALD)
    expect(town.some((id) => one.home.canDraw([id]))).toBe(false)
    expect(one.home.canDraw(living(WEALD))).toBe(true)

    // What they left is still on the device
    await one.home.act('go', { by: 'walk', to: LONDON })
    expect(one.home.canDraw(living(LONDON))).toBe(true)
    expect(one.asked).toEqual([])

    one.online.is = true
    await one.home.moveIn(WEALD)
    const beside = zonesBeside(nature.guide, WEALD)
    expect(beside).toEqual(expect.arrayContaining([LONDON, DOWNS]))
    expect(one.asked.length).toBeGreaterThan(0)
    one.asked.length = 0
    await one.home.moveIn(WEALD)
    expect(one.asked).toEqual([])
  })

  it('can be made ready before they begin there, in any town with a start', async () => {
    const one = await playingOn(memoryDisk(), makeKey())
    const towns = nature.guide.starts.map(({ town }) => town.id)
    one.asked.length = 0
    await one.home.ready(towns)
    const needed = [...new Set(towns.flatMap(living))]
    asksFor(one.asked, ['place-GB', 'place-KE', ...needed.map((id) => `drawing-${id}`)])
    // On the device, and not in the game until they're there
    expect(one.home.canDraw(living('KE-T1'))).toBe(false)
    one.online.is = false
    await one.home.begin({ town: 'KE-T1', looks: {} })
    expect(one.home.canDraw(living('KE-T1'))).toBe(true)
  })

  it('can’t be reached for the first time without a connection, and nobody moves', async () => {
    const one = await begun()
    one.online.is = false
    await expect(one.home.act('go', { by: 'walk', to: DOWNS })).rejects.toThrow('no_zone')
    expect((await one.home.act('signs')).me.place).toBe(WEALD)
    await expect(one.home.draw(['lion'])).rejects.toThrow()
    one.online.is = true
    await one.home.draw(['lion'])
    expect(one.home.canDraw(['lion'])).toBe(true)
  })

  it('moves to new world data while they play, and only gets what changed', async () => {
    const db = new PGlite()
    const query = on(db)
    store = createPostgresStore(query)
    app = appWith(store, postgresBases(query, files))
    const one = await begun()
    const [changed = '', gone = ''] = living(WEALD)
    await one.home.look()
    expect(await one.home.renew(WEALD)).toBeUndefined()

    const place = JSON.parse(files['place-GB'] ?? '')
    const animals = place.animals.filter(({ id }: AnimalSeed) => id !== gone)
    const newer: Files = {
      ...files,
      'place-GB': JSON.stringify({ ...place, animals }),
      [`drawing-${changed}`]: `${files[`drawing-${changed}`]} `,
    }
    await addRelease(query, newer)
    listed = (await releaseOf(newer)).files
    one.asked.length = 0
    await one.home.look()
    const now = await one.home.renew(WEALD)
    expect(now?.places.GB?.open && now.places.GB.animals).toEqual(animals)
    asksFor(
      one.asked.filter((url) => !url.includes('?')),
      ['place-GB', `drawing-${changed}`],
    )
    // Photos from here on are checked against the new one
    await shoot(one, WEALD)
    await one.home.backUp()
    expect((await store.standing(one.id))?.score).toBe((await one.home.act('signs')).me.score)

    // Without a connection, they play with what they have
    one.online.is = false
    await one.home.look()
    expect(await one.home.renew(WEALD)).toBeUndefined()
    await db.close()
  })
})

describe('with data from before town plans were in it', () => {
  const { plans, plansBefore, townsBefore, ...world } = JSON.parse(files.world ?? '')
  const older: Files = { ...files, world: JSON.stringify(world) }

  it('checks old photos with the plans from this build', async () => {
    const db = new PGlite()
    const query = on(db)
    const bases = postgresBases(query, files)
    await bases.latest(FORMAT)
    await addRelease(query, older)
    const { name } = await releaseOf(older)
    expect(JSON.parse((await bases.files(name))?.world ?? '')).toEqual({
      ...world,
      plans,
      plansBefore,
      townsBefore,
    })
    await db.close()
  })

  it('fills in how much room each animal takes up', async () => {
    const without = (name: string) => {
      const place = JSON.parse(files[name] ?? '')
      const animals = place.animals.map(({ box, partner, ...animal }: AnimalSeed) => animal)
      return JSON.stringify({ ...place, animals })
    }
    const bare = { ...older, 'place-GB': without('place-GB'), 'place-KE': without('place-KE') }
    const whole = completed(bare, files)
    for (const name of ['place-GB', 'place-KE'])
      expect(JSON.parse(whole[name] ?? '')).toEqual(JSON.parse(files[name] ?? ''))
  })

  it('gets new data before it plays, and only the files that are different', async () => {
    const disk = memoryDisk()
    const release = await releaseOf(older)
    await disk.write({
      base: { ...release, countries: ['GB', 'KE'] },
      ...Object.fromEntries(
        Object.entries(release.files).map(([name, { hash }]) => [`file/${hash}`, older[name]]),
      ),
    })
    const start = vi.fn()
    const watch = { start, came: () => {} }
    await expect(latestBase(disk, watch, () => Promise.reject(new TypeError()))).rejects.toThrow()
    expect((await latestBase(disk, watch, send)).files).toEqual(undrawn)
    expect(start).toHaveBeenCalledWith(Buffer.byteLength(files.world ?? ''), false)
    // Now it can play without a connection
    const offline = await latestBase(disk, watch, () => Promise.reject(new TypeError()))
    expect(offline.files).toEqual(undrawn)
  })
})

it('hands out base data that can be kept, and only in a layout the page can read', async () => {
  const latest = await send(`/api/base?format=${FORMAT}`)
  expect(latest.headers.get('netlify-cdn-cache-control')).toContain('durable')
  const release = await latest.json()
  const headers = { 'if-none-match': latest.headers.get('etag') ?? '' }
  expect((await send(`/api/base?format=${FORMAT}`, { headers })).status).toBe(304)
  const file = await send(`/api/base/${release.files.world.hash}`)
  expect(file.headers.get('cache-control')).toContain('immutable')
  expect(await file.text()).toBe(files.world)
  expect((await send('/api/base?format=99')).status).toBe(404)
  expect((await send('/api/base/abc')).status).toBe(404)
})

it('says whether saves can be read', async () => {
  expect(await (await send('/api/health')).json()).toEqual({ ok: true })
  store.glance = () => Promise.reject(new Error('Down'))
  const quiet = vi.spyOn(console, 'error').mockImplementation(() => {})
  expect((await send('/api/health')).status).toBe(500)
  quiet.mockRestore()
})
