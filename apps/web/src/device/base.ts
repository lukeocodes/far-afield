import { type Client, createClient } from '@far-afield/api-spec/generated/client/index'
import { getDataFile, getLatestData } from '@far-afield/api-spec/generated/sdk.gen'
import { countriesIn, FORMAT, hashOf, isDrawing, type Release } from '@far-afield/game/base'
import { type Files, placeFileName } from '@far-afield/world-data/files'
import type { Disk } from './disk.ts'

/**
 * The base data on this device. Each time the game loads it asks which release is the latest, gets
 * only the files that have changed, and moves to them all at once. Without a connection it plays
 * with what it has. A country's own file comes the first time someone goes there, and the drawing
 * of an animal the first time they're in a zone with it. Both stay.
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
/** What to play with: every file but drawings, and the countries that aren't here */
function wantedOf({ files }: Release, held: string[]): Release['files'] {
  const not = new Set(
    countriesIn(files)
      .filter((id) => !held.includes(id))
      .map(placeFileName),
  )
  return Object.fromEntries(
    Object.entries(files).filter(([name]) => !not.has(name) && !isDrawing(name)),
  )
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
  /** What's here, which is everything but drawings and the countries nobody's been to */
  files: Files
  /** Which edition of a file this has, if it has one */
  edition: (file: string) => string | undefined
  /** Get some more files and keep them. Only those that aren't on this device are asked for */
  more: (names: string[], watch?: Partial<Watch>) => Promise<Files>
  /** Keep some more files for later, without reading them. Nobody's waiting for them */
  save: (names: string[]) => Promise<void>
  /** Have a look at one file of a country, without keeping it */
  look: (file: string) => Promise<string>
  /** The newest release, if there's been one since this, with what's changed in what's here */
  next: () => Promise<Latest | undefined>
}

export async function latestBase(
  disk: Disk,
  watch: Watch,
  get: typeof fetch = (...args) => fetch(...args),
): Promise<Latest> {
  const client = createClient({ baseUrl: '/api', fetch: get })
  const here = await disk.get<Kept>(KEPT)
  const kept = here && (await readAll(disk, wantedOf(here, heldIn(here))))
  // This page can't play with files that are laid out for another, but most of them may be the same
  const old = here && here.format === FORMAT ? kept : undefined
  try {
    const release = await ask(client, Boolean(old))
    if (here && old && here.name === release.name) return playWith(disk, client, here, old)
    return playWith(disk, client, release, await moveTo(disk, client, release, here, kept, watch))
  } catch (error) {
    if (!here || !old) throw error
    return playWith(disk, client, here, old)
  }
}

/** Ask which release is the latest, and not for long if there's one here to play with. */
async function ask(client: Client, hasOne: boolean): Promise<Release> {
  const signal = hasOne ? AbortSignal.timeout(PATIENCE) : null
  const query = { format: FORMAT }
  const { data: release } = await getLatestData({ client, query, signal, parseAs: 'json' })
  if (!release) throw new Error('No base data')
  return release
}

/** Get what's changed since the release that's here, and keep the new one in place of it. */
async function moveTo(
  disk: Disk,
  client: Client,
  release: Release,
  here: Kept | undefined,
  kept: Files | undefined,
  { start, came }: Watch,
): Promise<Files> {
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
  // A drawing that hasn't changed can stay, whether it's here or not
  const now = new Set(Object.values(release.files).map(({ hash }) => hash))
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
  return Object.fromEntries(
    Object.entries(wanted).map(([name, { hash }]) => [name, had.get(hash) as string]),
  )
}

/** A release, with what's here of it and a way to get the rest */
function playWith(disk: Disk, client: Client, release: Release, files: Files): Latest {
  const { name, files: listed } = release
  /** What's on its way, so that nothing's asked for twice */
  const coming = new Map<string, Promise<string>>()
  function getOnce(hash: string, bytes: number, came: Watch['came']): Promise<string> {
    const already = coming.get(hash)
    if (already)
      return already.then((text) => {
        came(bytes)
        return text
      })
    const getting = getFile(client, hash, came)
    coming.set(hash, getting)
    const over = () => void coming.delete(hash)
    getting.then(over, over)
    return getting
  }
  const find = (file: string) => {
    const found = listed[file]
    if (!found) throw new Error(`The base data has no ${file}`)
    return found
  }
  return {
    name,
    files,
    edition: (file) => listed[file]?.hash,
    look: (file) => getFile(client, find(file).hash, () => {}),
    async more(names, { start, came = () => {} } = {}) {
      const all = await Promise.all(
        names.map(async (file) => {
          const { hash, bytes } = find(file)
          return { file, hash, bytes, text: await disk.get<string>(fileName(hash)) }
        }),
      )
      const lacking = all.filter(({ text }) => text === undefined)
      start?.(
        lacking.reduce((sum, { bytes }) => sum + bytes, 0),
        true,
      )
      const fresh: Files = Object.fromEntries(
        await Promise.all(
          lacking.map(
            async ({ file, hash, bytes }) => [file, await getOnce(hash, bytes, came)] as const,
          ),
        ),
      )
      const found: Files = {}
      for (const { file, text } of all) found[file] = text ?? (fresh[file] as string)
      // There may be no room for it, or another tab may have moved to a newer release. Either way
      // it's here for this time
      await keep(disk, release, names, fresh).catch(() => {})
      return found
    },
    async save(names) {
      const lacking: string[] = []
      for (const file of names) if (!(await disk.has(fileName(find(file).hash)))) lacking.push(file)
      const all = lacking.map(async (file) => {
        const { hash, bytes } = find(file)
        return [file, await getOnce(hash, bytes, () => {})] as const
      })
      await keep(disk, release, lacking, Object.fromEntries(await Promise.all(all)))
    },
    async next() {
      const latest = await ask(client, true)
      if (latest.name === name) return
      const here = await disk.get<Kept>(KEPT)
      const kept = here && (await readAll(disk, wantedOf(here, heldIn(here))))
      const quietly = { start: () => {}, came: () => {} }
      // Another tab may have moved to it already, and then there's nothing to get
      const moved = await moveTo(disk, client, latest, here, kept, quietly)
      return playWith(disk, client, latest, moved)
    },
  }
}

/** Keep some more files, if it's still this release that's here. */
async function keep(disk: Disk, { name, files }: Release, names: string[], fresh: Files) {
  const countries = countriesIn(Object.fromEntries(names.map((file) => [file, ''])))
  const texts = Object.fromEntries(
    Object.entries(fresh).map(([file, text]) => [fileName(files[file]?.hash ?? ''), text]),
  )
  for (let tries = 0; tries < 3; tries++) {
    const here = await disk.get<Kept>(KEPT)
    if (here?.name !== name) return
    const held = heldIn(here)
    const only = { name: KEPT, version: here.version }
    const isSame = countries.every((id) => held.includes(id))
    if (isSame && !Object.keys(texts).length) return
    const version = (here.version ?? 0) + 1
    const now: Kept = { ...here, countries: [...new Set([...held, ...countries])], version }
    if (await disk.write(isSame ? texts : { [KEPT]: now, ...texts }, [], only)) return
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
