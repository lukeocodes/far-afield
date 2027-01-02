import { createClient } from '@far-afield/api-spec/generated/client/index'
import * as calls from '@far-afield/api-spec/generated/sdk.gen'
import type { Asked, SignedIn } from '@far-afield/api-spec/types'
import { Refusal } from '@far-afield/game/refusal'
import type { Provider } from './providers/provider.ts'

/** Something our server wouldn't do, or that never reached it */
export class ApiError extends Refusal {
  constructor(code: string) {
    super(0, code)
  }
}

export type Api = ReturnType<typeof createApi>

/** Everything that it can be asked. The game itself never asks it for anything else */
const CALLS = {
  session: calls.signIn,
  backup: calls.backUp,
  restore: calls.restore,
  delete: calls.deleteGame,
  board: calls.getBoard,
} satisfies Record<keyof Asked, unknown>

/** The most that a browser will still send once its page has closed */
const LAST_WORDS = 60_000
/** A bad connection can say nothing at all, and nobody has to sign in to play what's here */
const PATIENCE = 10_000

/**
 * Our own server, with a session that lives only as long as this page. The provider says who's
 * playing. The game doesn't need it: it's for copies of games, and for leaderboards.
 */
export function createApi(
  provider: Pick<Provider, 'id' | 'platform' | 'signIn' | 'keep'>,
  send: typeof fetch = (...args) => fetch(...args),
) {
  let session = ''
  const client = createClient({
    baseUrl: '/api',
    fetch: send,
    auth: () => session,
    // A network's own sign-in page can answer in our place, and it mustn't pass for an answer
    parseAs: 'json',
  })

  async function once<Name extends keyof Asked>(
    name: Name,
    body: Asked[Name]['body'],
    packed?: Blob,
  ): Promise<Asked[Name]['answer']> {
    // Each one takes its own body, which the types here have already checked
    const call = CALLS[name] as (options: object) => ReturnType<typeof calls.signIn<false>>
    const { data, error, response } = await call({
      client,
      body: packed ?? body,
      ...(name === 'session' ? { signal: AbortSignal.timeout(PATIENCE) } : {}),
      ...(packed
        ? {
            bodySerializer: null,
            headers: { 'Content-Type': 'application/octet-stream', 'X-Packed': 'gzip' },
          }
        : {}),
      // So that a last backup still arrives if the page is closing
      keepalive: name === 'backup' && (packed?.size ?? JSON.stringify(body).length) < LAST_WORDS,
    })
    // Nothing came back, or it wasn't from our server
    if (!response || (response.ok && !data)) throw new ApiError('offline')
    if (!response.ok) throw new ApiError(String(error?.error ?? 'server_error'))
    return data as Asked[Name]['answer']
  }

  async function signIn(): Promise<SignedIn> {
    const credentials = {
      ...(await provider.signIn()),
      provider: provider.id,
      platform: provider.platform,
    }
    const signedIn = await once('session', credentials as Asked['session']['body'])
    if (signedIn.key) provider.keep?.(signedIn.key, signedIn.player.id)
    session = signedIn.session
    return signedIn
  }

  /** Ask for something. A session ends after a few hours, so sign in again and carry on. */
  async function call<Name extends keyof Asked>(name: Name, body: Asked[Name]['body']) {
    const packed = name === 'backup' ? await squeezed(JSON.stringify(body)) : undefined
    if (!session) await signIn()
    try {
      return await once(name, body, packed)
    } catch (error) {
      if (!(error instanceof ApiError) || error.code !== 'signed_out') throw error
      await signIn()
      return once(name, body, packed)
    }
  }

  return { signIn, call }
}

/** Some text in a lot less room, if this browser can */
async function squeezed(text: string): Promise<Blob | undefined> {
  if (typeof CompressionStream === 'undefined') return
  const pieces = new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'))
  return new Response(pieces).blob()
}

/** What went wrong, in words */
export const PROBLEMS: Record<string, string> = {
  offline: 'You seem to be offline. Try again in a moment.',
  no_country:
    'You need a connection the first time you go to a country. You haven’t paid for anything.',
  no_countries: 'You need a connection to get the countries in your game. Try again in a moment.',
  no_save: 'There’s no game for that key.',
  bad_key: 'That isn’t a save key. It has 20 letters and numbers.',
  too_many_games: 'You have as many games as there’s room for. Delete one from its settings first.',
  newer_copy: 'You’ve played on another device since. Load the game again to choose which to keep.',
  newer_save: 'This game was last played in a newer version. Reload to get it.',
  busy: 'That clashed with another tab. Try again.',
  not_enough: 'You don’t have enough coins for that yet.',
  needs_passport: 'You need a passport to fly there. The passport office sells them.',
  needs_binoculars: 'You need binoculars to find small birds. The outdoor shop sells them.',
  needs_rod: 'You need a rod. The outdoor shop sells them.',
  no_film: 'You’re out of film. The camera shop sells rolls.',
  roll_finished: 'That roll is finished. Develop it at a picture desk first.',
  not_explored: 'The bus only goes to maps you’ve walked to before, or next to this one.',
  no_way: 'There’s no way there from here.',
  too_late: 'You’ve left the shop, so it can’t go back now.',
  have_it: 'You already have that.',
  nothing_there: 'Whatever it was has gone.',
  no_fish: 'The fish have moved on. Look for rings somewhere else.',
  got_away: 'It got away.',
  new_list: 'The picture desk has just put up a new list, so the prices have changed.',
  too_soon: 'Give it a second.',
  life_unavailable: 'Life isn’t answering. Try again in a minute.',
  no_answer: 'Couldn’t look that up just now. Try again in a minute.',
  nothing_known: 'There’s nothing to read about this yet.',
  rate_limited: 'That was a lot at once. Try again in a minute.',
}
export const problemOf = (error: unknown) =>
  (error instanceof Refusal && PROBLEMS[error.code]) || 'Something went wrong. Try again.'
