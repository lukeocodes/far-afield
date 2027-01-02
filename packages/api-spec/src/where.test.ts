// @vitest-environment node
import { expect, it } from 'vitest'
import { headersFor } from './headers.ts'
import { blobsFor, isLive, isPreview, siteOf } from './where.ts'

it('keeps saves in Postgres unless it’s told not to', () => {
  expect(blobsFor({})).toBeUndefined()
  expect(blobsFor({ SAVES: '' })).toBeUndefined()
  expect(blobsFor({ SAVES: 'postgres' })).toBeUndefined()
  expect(blobsFor({ SAVES: 'blobs' })).toBe('far-afield')
  expect(blobsFor({ SAVES: 'blobs:fox' })).toBe('fox')
})

it('won’t build with a setting it doesn’t know, which could put saves in the wrong place', () => {
  for (const SAVES of ['blob', 'blobs:', 'blobs:../far-afield', 'Postgres', 'neon'])
    expect(() => blobsFor({ SAVES }), SAVES).toThrow('SAVES')
})

it('knows a preview from the live game and staging', () => {
  expect(isPreview({ CONTEXT: 'deploy-preview' })).toBe(true)
  for (const CONTEXT of ['production', 'branch-deploy', undefined])
    expect(isPreview({ CONTEXT }), CONTEXT).toBe(false)
})

it('links to itself, and not to the live game, from staging and previews', () => {
  const URL = 'https://live.example'
  const DEPLOY_PRIME_URL = 'https://main--live.example'
  expect(siteOf({ URL, DEPLOY_PRIME_URL, CONTEXT: 'production' })).toBe(URL)
  expect(siteOf({ URL, DEPLOY_PRIME_URL, CONTEXT: 'branch-deploy' })).toBe(DEPLOY_PRIME_URL)
  expect(siteOf({ URL, DEPLOY_PRIME_URL, CONTEXT: 'deploy-preview' })).toBe(DEPLOY_PRIME_URL)
  expect(siteOf({})).toBe('http://localhost:5182')
})

it('asks search engines to leave out everything but the live game', () => {
  const headers = (CONTEXT?: string) => headersFor('https://life.example', isLive({ CONTEXT }))
  expect(headers('branch-deploy')).toMatchObject({ 'x-robots-tag': 'noindex' })
  expect(headers('production')).not.toHaveProperty('x-robots-tag')
  expect(headers()).not.toHaveProperty('x-robots-tag')
})
