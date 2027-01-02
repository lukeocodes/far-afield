import { type Client, createClient } from '@far-afield/api-spec/generated/client/index'
import { getDataFile, getLatestData } from '@far-afield/api-spec/generated/sdk.gen'
import { FORMAT, hashOf, type Release } from '@far-afield/game/base'
import type { Files } from '@far-afield/world-data/files'
import type { Disk } from './disk.ts'

/**
 * The base data on this device. Each time the game loads it asks which release is the latest, gets
 * only the files that have changed, and moves to them all at once. Without a connection it plays
 * with what it has.
 */

const KEPT = 'base'
/** A release, and how its files are laid out. Ones kept before that was written down don't say */
type Kept = Release & { format?: number }
const fileName = (hash: string) => `file/${hash}`
/** How long to wait to hear about a new release, if there's one here to play with already */
const PATIENCE = 6000

export type Watch = {
  /** There's this much to get. `isNew` is false if it's an update to what's here */
  start: (bytes: number, isNew: boolean) => void
  came: (bytes: number) => void
}

export async function latestBase(
  disk: Disk,
  { start, came }: Watch,
  get: typeof fetch = (...args) => fetch(...args),
): Promise<{ name: string; files: Files }> {
  const client = createClient({ baseUrl: '/api', fetch: get })
  const here = await disk.get<Kept>(KEPT)
  const kept = here && (await readAll(disk, here))
  // This page can't play with files that are laid out for another, but most of them may be the same
  const old = here && here.format === FORMAT ? kept : undefined
  try {
    const signal = old ? AbortSignal.timeout(PATIENCE) : null
    const query = { format: FORMAT }
    const { data: release } = await getLatestData({ client, query, signal, parseAs: 'json' })
    if (!release) throw new Error('No base data')
    if (here && old && here.name === release.name) return { name: here.name, files: old }

    const had = new Map(
      Object.entries(here && kept ? here.files : {}).map(([name, { hash }]) => [
        hash,
        kept?.[name] ?? '',
      ]),
    )
    const lacking = Object.values(release.files).filter(({ hash }) => !had.has(hash))
    start(
      lacking.reduce((sum, { bytes }) => sum + bytes, 0),
      !kept,
    )
    await Promise.all(
      lacking.map(async ({ hash }) => had.set(hash, await getFile(client, hash, came))),
    )
    const now = new Set(Object.values(release.files).map(({ hash }) => hash))
    await disk
      .write(
        {
          [KEPT]: { ...release, format: FORMAT } satisfies Kept,
          ...Object.fromEntries(lacking.map(({ hash }) => [fileName(hash), had.get(hash)])),
        },
        Object.values(here?.files ?? {}).flatMap(({ hash }) =>
          now.has(hash) ? [] : [fileName(hash)],
        ),
      )
      // There's no room for it, so it's only for this time
      .catch(() => {})
    const files = Object.entries(release.files).map(([name, { hash }]) => [name, had.get(hash)])
    return { name: release.name, files: Object.fromEntries(files) }
  } catch (error) {
    if (!here || !old) throw error
    return { name: here.name, files: old }
  }
}

/** Every file of a release, or nothing if any are missing */
async function readAll(disk: Disk, { files }: Release): Promise<Files | undefined> {
  const found = await Promise.all(
    Object.entries(files).map(
      async ([name, { hash }]) => [name, await disk.get<string>(fileName(hash))] as const,
    ),
  )
  return found.every(([, text]) => text !== undefined)
    ? (Object.fromEntries(found) as Files)
    : undefined
}

/** Get a file, hearing about each piece as it lands, and make sure that it's all there. */
async function getFile(client: Client, hash: string, came: Watch['came']): Promise<string> {
  const { data } = await getDataFile({ client, path: { hash }, parseAs: 'stream' })
  const body = data as ReadableStream<Uint8Array> | undefined
  if (!body) throw new Error(`Couldn't get ${hash}`)
  const reader = body.getReader()
  const decoder = new TextDecoder()
  let text = ''
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    came(value.length)
    text += decoder.decode(value, { stream: true })
  }
  text += decoder.decode()
  if ((await hashOf(text)) !== hash) throw new Error(`${hash} came out wrong`)
  return text
}
