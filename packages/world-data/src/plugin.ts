import type { Plugin } from 'vite'
import { type Files, placeFileName } from './files.ts'
import { articlesFile, drawingsFile, placeFile, readSeeds, type Seeds, worldFile } from './read.ts'

/** Files that sit beside the page: the outlines of places that aren't open, for the globe. */
export function filesFrom(seeds: Seeds): Map<string, string> {
  return new Map(
    seeds.places.flatMap(({ id = '' }) => {
      const file = placeFile(seeds, id)
      return file.open ? [] : [[`seeds/${id}.json`, JSON.stringify(file)] as const]
    }),
  )
}

/** The base data, which goes in the database. See `packages/game/src/base.ts` in the game. */
export function baseFiles(seeds: Seeds): Files {
  const open = seeds.places.flatMap(({ id = '' }) => {
    const file = placeFile(seeds, id)
    return file.open ? [[placeFileName(id), JSON.stringify(file)] as const] : []
  })
  return {
    world: JSON.stringify(worldFile(seeds)),
    drawings: drawingsFile(),
    articles: JSON.stringify(articlesFile(seeds)),
    ...Object.fromEntries(open),
  }
}

/** Lets the server import the base data as `virtual:base-files`, so a build has it inside. */
export function seedData(): Plugin {
  const id = 'virtual:base-files'
  return {
    name: 'seed-data',
    resolveId: (name) => (name === id ? `\0${id}` : undefined),
    load: (name) =>
      name === `\0${id}`
        ? `export default JSON.parse(${JSON.stringify(JSON.stringify(baseFiles(readSeeds())))})`
        : undefined,
  }
}

/** What no page should have inside, because it comes from the database: names, and ids of places */
export function worldDataIn(code: string, seeds: Seeds): string[] {
  const names = (rows: Record<string, string>[]) => rows.flatMap(({ name }) => name ?? [])
  const ids = (rows: Record<string, string>[]) => rows.flatMap(({ id }) => id ?? [])
  const { animals, towns, maps, sea, places, nations, plants, biomes } = seeds
  const known = new Set([
    ...[animals, towns, maps, sea, places, nations, plants, biomes].flatMap(names),
    ...animals.flatMap(({ scientific_name }) => scientific_name || []),
    ...[towns, maps, sea].flatMap(ids),
  ])
  // Everything between one quote and the next, whether or not it's the start of some words
  const found = ['"', "'", '`'].flatMap((quote) =>
    code.split(quote).filter((each) => known.has(each)),
  )
  return [...new Set(found)].sort()
}

/** Stops a build that would put world data in the page. */
export function noWorldData(): Plugin {
  return {
    name: 'no-world-data',
    apply: 'build',
    generateBundle(_, bundle) {
      const seeds = readSeeds()
      for (const file of Object.values(bundle)) {
        const found = file.type === 'chunk' ? worldDataIn(file.code, seeds) : []
        if (found.length)
          this.error(
            `${file.fileName} has world data in it: ${found.join(', ')}. Read it from the guide instead`,
          )
      }
    },
  }
}

/** Turns the seeds into files beside the page. */
export function seedFiles(): Plugin {
  return {
    name: 'seed-files',
    configureServer(server) {
      const files = filesFrom(readSeeds())
      server.middlewares.use((request, response, next) => {
        const file = files.get(request.url?.slice(1) ?? '')
        if (!file) return next()
        response.setHeader('content-type', 'application/json').end(file)
      })
    },
    generateBundle() {
      for (const [fileName, source] of filesFrom(readSeeds()))
        this.emitFile({ type: 'asset', fileName, source })
    },
  }
}
