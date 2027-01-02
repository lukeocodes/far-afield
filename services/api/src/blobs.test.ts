// @vitest-environment node
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { newSave, type Photo } from '@far-afield/game/save'
import { setEnvironmentContext } from '@netlify/blobs'
import { BlobsServer } from '@netlify/blobs/server'
import { afterAll, beforeAll, expect, it } from 'vitest'
import { createBlobStore } from './blobs.ts'

const server = new BlobsServer({
  directory: mkdtempSync(join(tmpdir(), 'far-afield-')),
  token: 'only-for-this-test',
})

let context: Parameters<typeof setEnvironmentContext>[0]

beforeAll(async () => {
  const { port } = await server.start()
  context = {
    edgeURL: `http://localhost:${port}`,
    uncachedEdgeURL: `http://localhost:${port}`,
    siteID: 'far-afield',
    token: 'only-for-this-test',
    primaryRegion: 'us-east-2',
  }
  setEnvironmentContext(context)
})
afterAll(() => server.stop())

it('keeps a save only if nothing changed it first, and forgets it all when asked', async () => {
  const store = createBlobStore('far-afield')
  const save = newSave({}, 'GB-ENG-T1', 0, { kit: [], coins: 100 })
  expect(await store.load('sam')).toBeUndefined()
  expect(await store.keep('sam', save)).toBeTruthy()
  expect(await store.keep('sam', save)).toBeUndefined()

  const first = await store.load('sam')
  expect(first?.save).toEqual(save)
  expect(await store.keep('sam', { ...save, coins: 7 }, first?.version)).toBeTruthy()
  expect(await store.keep('sam', { ...save, coins: 9 }, first?.version)).toBeUndefined()
  expect((await store.load('sam'))?.save.coins).toBe(7)

  await store.addPhotos('sam', [{ n: 1, map: 'KE-15' } as Photo])
  expect(await store.photos('sam', [1, 2])).toMatchObject([{ n: 1, map: 'KE-15' }])
  await store.remove('sam')
  expect(await store.load('sam')).toBeUndefined()
  expect(await store.photos('sam', [1])).toEqual([])
})

it('keeps the saves of each deploy apart, and away from the real ones', async () => {
  const store = createBlobStore()
  setEnvironmentContext({ ...context, deployID: 'one' })
  await store.keep('sam', newSave({}, 'GB-ENG-T1', 0, { kit: [], coins: 100 }))
  expect(await store.load('sam')).toBeTruthy()
  expect(await createBlobStore('far-afield').load('sam')).toBeUndefined()
  setEnvironmentContext({ ...context, deployID: 'two' })
  expect(await store.load('sam')).toBeUndefined()
})
