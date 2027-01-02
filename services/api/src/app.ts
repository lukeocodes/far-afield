import { BUILD } from '@far-afield/api-spec/build'
import type { Backup, Line, Person } from '@far-afield/api-spec/types'
import { FORMAT } from '@far-afield/game/base'
import { ownerOf, saveIdOf } from '@far-afield/game/games'
import { nameFrom } from '@far-afield/game/name'
import type { Platform } from '@far-afield/game/platform'
import { Refusal } from '@far-afield/game/refusal'
import { createSealer } from '@far-afield/life/seal'
import { OpenAPIHandler } from '@orpc/openapi/fetch'
import { implement, ORPCError } from '@orpc/server'
import { asked } from './asked.ts'
import type { Bases } from './bases.ts'
import { createCloud, type Who } from './cloud.ts'
import { createDirect } from './providers/direct.ts'
import { createLifeProvider } from './providers/life.ts'
import type { Provider } from './providers/provider.ts'
import type { Ranked, Store } from './store.ts'

/**
 * The game's server: a function from a web Request to a web Response, so it runs on any host. The
 * game itself runs on people's devices. This signs them in, hands out the base data, keeps copies
 * of their saves, and checks their scores. A session is a sealed note that the page carries.
 */

export type Settings = {
  LIFE_API: string
  LIFE_CLIENT_ID: string
  LIFE_CLIENT_SECRET: string
  /** At least 32 random characters. Changing it signs everyone out. */
  SESSION_SECRET: string
  /** Only if codes aren't swapped at ${LIFE_API}/v1/play/token. */
  LIFE_TOKEN_URL?: string | undefined
}

/** Who signed them in, and what it gave us to act for them, if anything */
type Session = {
  provider: 'direct' | 'life'
  platform: Platform
  grant?: string | undefined
  player: Person
}

/** What's known about a request, apart from what the spec says */
type Asking = {
  authorization: string
  /** How others can keep the answer, if they can */
  keep?: Record<string, string>
}

const LONGEST_BODY = 8_000
/** A backup, once it's unpacked */
const LONGEST_BACKUP = 2_000_000
const HOUR = 3_600_000
/** Scores to show at once */
const SHOWN = 20

export type Options = {
  bases: Bases
  store: Store
  fetch?: typeof fetch
  clock?: () => number
}

export function createApp(settings: Settings, options: Options) {
  for (const name of [
    'LIFE_API',
    'LIFE_CLIENT_ID',
    'LIFE_CLIENT_SECRET',
    'SESSION_SECRET',
  ] as const)
    if (!settings[name]) throw new Error(`Set ${name}`)

  const { bases, store, clock = Date.now } = options
  const sealer = createSealer(settings.SESSION_SECRET)
  const cloud = createCloud(store, bases, clock)
  /** Every way in. The page says which one it's using. */
  const providers = {
    direct: createDirect(sealer),
    life: createLifeProvider(
      {
        api: settings.LIFE_API,
        clientId: settings.LIFE_CLIENT_ID,
        clientSecret: settings.LIFE_CLIENT_SECRET,
        tokenUrl: settings.LIFE_TOKEN_URL || undefined,
        ...(options.fetch ? { fetch: options.fetch } : {}),
      },
      clock,
    ),
  } satisfies Record<string, Provider>

  async function sessionOf(authorization: string): Promise<Session> {
    const sealed = authorization.replace(/^Bearer /, '')
    const session = await sealer.open<Session>('session', sealed, clock())
    if (!session?.platform) throw new Refusal(401, 'signed_out')
    return session
  }

  /**
   * Everyone picks their own name for the leaderboard. One from a provider, such as Life, never
   * goes on it, because people didn't choose to show it here.
   */
  const whoIs = ({ player, platform }: Session, game?: number, name?: unknown): Who => ({
    id: gameOf(player, game),
    platform,
    name: nameFrom(typeof name === 'string' ? name : ''),
  })

  /** Which of their games this is about. Pages from before there were several don't say. */
  const gameOf = (player: Person, game = 1) => saveIdOf(player.id, game)

  // Our own types say what each one answers, so there's no need to check it again as it's sent
  const api = implement(asked, { initialOutputValidationIndex: Number.NaN }).$context<Asking>()
  const signedIn = api.use(async ({ context, next }) =>
    next({ context: { session: await sessionOf(context.authorization) } }),
  )

  /** Everything in the spec has to be here, and answer what it says there, or this won't compile. */
  const router = api.router({
    signIn: api.signIn.handler(async ({ input: { body } }) => {
      const { provider, platform, ...credentials } = body
      const now = clock()
      const through = providers[provider]
      const known = await through.signIn(credentials, now)
      const { player, grant, key, expiresAt } = known
      const session: Session = {
        provider,
        platform: through.platforms.find((each) => each === platform) ?? through.platforms[0],
        grant,
        player,
      }
      const games = await cloud.games(player.id)
      const copy = games.find(({ game }) => game === 1)
      return {
        session: await sealer.seal('session', session, expiresAt),
        ...(key ? { key } : {}),
        player,
        games,
        ...(copy ? { copy } : {}),
        now,
        build: BUILD,
      }
    }),

    /** Keep a copy of their game, and check their new photos for the leaderboard. */
    backUp: signedIn.backUp.handler(async ({ input, context: { session } }) => {
      const { name, game, base, build, ...sent } = input.body
      const done = await cloud.backUp(whoIs(session, game, name), sent as unknown as Backup)
      const latest = await bases.latest(FORMAT)
      // The page offers to load again if it's behind
      return { ...done, newer: build !== BUILD || base !== latest?.name }
    }),

    restore: signedIn.restore.handler(({ input: { body }, context: { session } }) =>
      cloud.restore(whoIs(session, body.game), body.before),
    ),

    deleteGame: signedIn.deleteGame.handler(async ({ input: { body }, context: { session } }) => {
      await cloud.remove(gameOf(session.player, body.game))
      return {}
    }),

    /** Whether saves can be read. It says nothing about anyone's. */
    getHealth: api.getHealth.handler(async () => {
      await store.glance('nobody')
      return { ok: true }
    }),

    /**
     * Everyone's scores, wherever they play, with one line for each person: their best game. A provider with a leaderboard of its own gets theirs
     * too, and only ever the one that we've checked. Ours has it first, whatever happens there.
     */
    getBoard: signedIn.getBoard.handler(async ({ input: { body }, context: { session } }) => {
      const who = whoIs(session, body.game, body.name)
      const { name: chosen, score, checked } = await cloud.standingOf(who)
      const { top, you } = await cloud.ranking(who, SHOWN)
      const line = ({ player, ...rest }: Ranked): Line => ({
        ...rest,
        isYou: player === ownerOf(who.id),
      })
      const isBest = score >= (you?.score ?? 0)
      const scoreId = score && isBest ? await shared(session, score, checked.last) : undefined
      return {
        name: chosen,
        score,
        top: top.map(line),
        ...(you ? { you: line(you) } : {}),
        ...(scoreId ? { scoreId } : {}),
      }
    }),

    /** It's the same for everyone, so Netlify keeps it and seldom has to ask us. */
    getLatestData: api.getLatestData.handler(async ({ input: { query }, context }) => {
      const release = await bases.latest(query.format)
      if (!release) throw new Refusal(404, 'not_found')
      context.keep = {
        ...keepFor(5 * 60, `stale-while-revalidate=${HOUR / 1000}`, 0),
        // Devices ask each time someone changes zone, and it names hundreds of files
        etag: `"${release.name}"`,
      }
      return release
    }),
  })

  const handler = new OpenAPIHandler(router, {
    interceptors: [({ next }) => next().catch(problem)],
  })

  /** Send a score to their provider's own leaderboard, if it has one. */
  async function shared({ provider, grant }: Session, score: number, last: number) {
    const { scores }: Provider = providers[provider]
    if (!scores || !grant) return
    try {
      return (await scores.submit(grant, score, `far-afield-${last}-${score}`)).id
    } catch (error) {
      // They only have to sign in again. Anything else can wait for the next time they look
      if (error instanceof Refusal && error.status === 401) throw error
      console.error(error)
    }
  }

  /** A file of world data goes just as it is, because the page checks that it's all there. */
  async function dataFile(hash: string): Promise<Response> {
    const file = await bases.file(hash)
    if (file === undefined) return answer(404, { error: 'not_found' })
    const headers = { 'content-type': 'application/json', ...keepFor(FOR_EVER, 'immutable') }
    return new Response(file, { headers })
  }

  return async function handle(request: Request): Promise<Response> {
    const { pathname } = new URL(request.url)
    try {
      const [, hash] = /^\/api\/base\/(\w+)$/.exec(pathname) ?? []
      if (hash && request.method === 'GET') return await dataFile(hash)
      const context: Asking = { authorization: request.headers.get('authorization') ?? '' }
      const { response } = await handler.handle(await unpacked(request), {
        prefix: '/api',
        context,
      })
      if (!response) return answer(404, { error: 'not_found' })
      const how = Object.entries((response.ok && context.keep) || NOT_KEPT)
      for (const [name, value] of how) response.headers.set(name, value)
      const etag = response.headers.get('etag')
      const isSame = etag && request.headers.get('if-none-match')?.includes(etag)
      return isSame ? new Response(null, { status: 304, headers: response.headers }) : response
    } catch (error) {
      const { status, body } = problem(error).response
      return answer(status, body)
    }
  }
}

/** What went wrong, as the spec says it. Only a `Refusal` is anything that the page should know. */
function problem(error: unknown) {
  const refused = (status: number, code: string) => ({
    matched: true as const,
    response: { status, headers: {}, body: { error: code } },
  })
  if (error instanceof Refusal) return refused(error.status, error.code)
  if (error instanceof ORPCError && error.status === 400) return refused(400, 'bad_request')
  console.error(error)
  return refused(500, 'server_error')
}

const NOT_KEPT = { 'cache-control': 'no-store' }
const answer = (status: number, body: unknown) =>
  Response.json(body, { status, headers: { 'cache-control': 'no-store' } })

const FOR_EVER = 365 * 24 * 3600
/** How long a host's own cache can keep an answer, and how long a browser can, in seconds */
const keepFor = (shared: number, how: string, browser = shared) => ({
  'cache-control': `public, max-age=${browser}, ${browser ? how : 'must-revalidate'}`,
  'netlify-cdn-cache-control': `public, durable, max-age=${shared}, ${how}`,
  'netlify-vary': 'query=format',
})

/** The same request, with its body read only so far, and as the JSON that it is once unpacked */
async function unpacked(request: Request): Promise<Request> {
  const { url, method } = request
  if (method === 'GET' || method === 'HEAD') return request
  const longest = new URL(url).pathname === '/api/backup' ? LONGEST_BACKUP : LONGEST_BODY
  const body = await textOf(request, longest)
  return new Request(url, { method, headers: { 'content-type': 'application/json' }, body })
}

/** What was sent, unpacked if it was packed. It stops reading once it's too long. */
async function textOf({ body, headers }: Request, longest: number): Promise<string> {
  if (!body) return ''
  const packed = headers.get('x-packed') === 'gzip'
  const pieces = packed ? body.pipeThrough(new DecompressionStream('gzip')) : body
  const decoder = new TextDecoder()
  let [text, size] = ['', 0]
  const reader = pieces.getReader()
  for (;;) {
    const { done, value } = await reader.read().catch(() => {
      throw new Refusal(400, 'bad_request')
    })
    if (done) return text + decoder.decode()
    size += value.length
    if (size > longest) {
      void reader.cancel().catch(() => {})
      throw new Refusal(413, 'too_long')
    }
    text += decoder.decode(value, { stream: true })
  }
}
