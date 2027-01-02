import { type Client, createClient } from '@far-afield/api-spec/generated/client/index'
import { getDataFile, getLatestData } from '@far-afield/api-spec/generated/sdk.gen'
import { countriesIn, FORMAT, filesOf, hashOf, type Release } from '@far-afield/game/base'
import type { Files } from '@far-afield/world-data/files'
import type { Disk } from './disk.ts'

/**
 * The base data on this device. Each time the game loads it asks which release is the latest, gets
 * only the files that have changed, and moves to them all at once. Without a connection it plays
 * with what it has. A country's own files come the first time someone goes there, and stay.
 */

const KEPT = 'base'
/** A release, and how its files are laid out. Ones kept before that was written down don't say */
type Kept = Release & {
  format?: number
  /** The countries that are here. Ones kept before that was written down have them all */
  countries?: string[]
  /** Goes up each time this changes, so that another tab can't put an old one back */
  version?: number
}
/** The countries here, out of those that a release has */
const heldIn = ({ countries, files }: Kept, release: Release = { name: '', files }) => {
  const held = countries ?? countriesIn(files)
  return countriesIn(release.files).filter((id) => held.includes(id))
}
/** Every file of a release but those of the countries that aren't here */
function wantedOf({ files }: Release, held: string[]): Release['files'] {
  const not = new Set(
    countriesIn(files)
      .filter((id) => !held.includes(id))
      .flatMap(filesOf),
  )
  return Object.fromEntries(Object.entries(files).filter(([name]) => !not.has(name)))
}
const fileName = (hash: string) => `file/${hash}`
/** How long to wait to hear about a new release, if there's one here to play with already */
const PATIENCE = 6000

export type Watch = {
  /** There's this much to get. `isNew` is false if it's an update to what's here */
  start: (bytes: number, isNew: boolean) => void
  came: (bytes: number) => void
}

/** The base data to play with */
export type Latest = {
  name: string
  /** What's here, which is everything but the countries nobody's been to */
  files: Files
  /** Get the files of some more countries, and keep them */
  more: (countries: string[], watch?: Partial<Watch>) => Promise<Files>
  /** Have a look at one file of a country, without keeping it */
  look: (file: string) => Promise<string>
}

export async function latestBase(
  disk: Disk,
  { start, came }: Watch,
  get: typeof fetch = (...args) => fetch(...args),
): Promise<Latest> {
  const client = createClient({ baseUrl: '/api', fetch: get })
  const here = await disk.get<Kept>(KEPT)
  const kept = here && (await readAll(disk, wantedOf(here, heldIn(here))))
  // This page can't play with files that are laid out for another, but most of them may be the same
  const old = here && here.format === FORMAT ? kept : undefined
  try {
    const signal = old ? AbortSignal.timeout(PATIENCE) : null
    const query = { format: FORMAT }
    const { data: release } = await getLatestData({ client, query, signal, parseAs: 'json' })
    if (!release) throw new Error('No base data')
    if (here && old && here.name === release.name) return playWith(disk, client, here, old)

    const countries = here ? heldIn(here, release) : []
    const wanted = wantedOf(release, countries)
    const had = new Map(
      Object.entries(kept ?? {}).map(([name, text]) => [here?.files[name]?.hash ?? '', text]),
    )
    const lacking = Object.values(wanted).filter(({ hash }) => !had.has(hash))
    start(
      lacking.reduce((sum, { bytes }) => sum + bytes, 0),
      !kept,
    )
    await Promise.all(
      lacking.map(async ({ hash }) => had.set(hash, await getFile(client, hash, came))),
    )
    const now = new Set(Object.values(wanted).map(({ hash }) => hash))
    await disk
      .write(
        {
          [KEPT]: {
            ...release,
            format: FORMAT,
            countries,
            version: (here?.version ?? 0) + 1,
          } satisfies Kept,
          ...Object.fromEntries(lacking.map(({ hash }) => [fileName(hash), had.get(hash)])),
        },
        Object.values(here?.files ?? {}).flatMap(({ hash }) =>
          now.has(hash) ? [] : [fileName(hash)],
        ),
      )
      // There's no room for it, so it's only for this time
      .catch(() => {})
    const files = Object.entries(wanted).map(([name, { hash }]) => [name, had.get(hash)])
    return playWith(disk, client, release, Object.fromEntries(files))
  } catch (error) {
    if (!here || !old) throw error
    return playWith(disk, client, here, old)
  }
}

/** A release, with what's here of it and a way to get the rest */
function playWith(disk: Disk, client: Client, release: Release, files: Files): Latest {
  const { name, files: listed } = release
  const fetched = async (file: string, came: Watch['came']) => {
    const found = listed[file]
    if (!found) throw new Error(`The base data has no ${file}`)
    return getFile(client, found.hash, came)
  }
  return {
    name,
    files,
    look: (file) => fetched(file, () => {}),
    async more(countries, { start, came = () => {} } = {}) {
      const open = countriesIn(listed).filter((id) => countries.includes(id))
      const names = open.flatMap(filesOf)
      start?.(
        names.reduce((sum, file) => sum + (listed[file]?.bytes ?? 0), 0),
        true,
      )
      const found: Files = Object.fromEntries(
        await Promise.all(names.map(async (file) => [file, await fetched(file, came)] as const)),
      )
      // There may be no room for it, or another tab may have moved to a newer release. Either way
      // it's here for this time
      await keep(disk, name, open, found).catch(() => {})
      return found
    },
  }
}

/** Keep the files of some more countries, if it's still this release that's here. */
async function keep(disk: Disk, name: string, countries: string[], found: Files) {
  for (let tries = 0; tries < 3; tries++) {
    const here = await disk.get<Kept>(KEPT)
    if (here?.name !== name) return
    const held = [...new Set([...heldIn(here), ...countries])]
    const files = Object.entries(found).map(([file, text]) => [
      fileName(here.files[file]?.hash ?? ''),
      text,
    ])
    const version = (here.version ?? 0) + 1
    const kept: Kept = { ...here, countries: held, version }
    const only = { name: KEPT, version: here.version }
    if (await disk.write({ [KEPT]: kept, ...Object.fromEntries(files) }, [], only)) return
  }
}

/** Every file of a release, or nothing if any are missing */
async function readAll(disk: Disk, files: Release['files']): Promise<Files | undefined> {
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
