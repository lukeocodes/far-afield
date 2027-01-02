import files from 'virtual:base-files'
import { neon } from '@neondatabase/serverless'
import schema from '../schema.sql?raw'
import { createApp, type Settings } from './app.ts'
import { bundledBases, postgresBases } from './bases.ts'
import { createBlobStore } from './blobs.ts'
import { createPostgresStore, makingTables } from './postgres.ts'

/** The store in Netlify Blobs that this build was made for, if it was. See `where.ts` */
declare const __BLOBS__: string | null
/** The secret that a preview's build made up for itself, if it is one */
declare const __PREVIEW__: { secret: string } | null

/**
 * The server as Netlify runs it, with the world data inside it. Everything's in Postgres, unless it
 * was built to use Netlify Blobs, and then it never looks at the database. A preview never does, and
 * its saves go when Netlify deletes it.
 */
export function createNetlifyApp(settings: Settings, database?: string) {
  if (__PREVIEW__) {
    const { secret } = __PREVIEW__
    const own = { ...settings, SESSION_SECRET: secret, LIFE_CLIENT_SECRET: secret }
    return createApp(own, { bases: bundledBases(files), store: createBlobStore() })
  }
  if (__BLOBS__)
    return createApp(settings, { bases: bundledBases(files), store: createBlobStore(__BLOBS__) })
  if (!database) throw new Error('Set DATABASE_URL, or build with SAVES=blobs')
  const sql = neon(database)
  const query = makingTables((text, values) => sql.query(text, values), schema)
  return createApp(settings, {
    bases: postgresBases(query, files),
    store: createPostgresStore(query),
  })
}
export { createApp } from './app.ts'
export { bundledBases } from './bases.ts'
export { createMemoryStore } from './store.ts'
export { files }
