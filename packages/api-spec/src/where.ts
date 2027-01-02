/**
 * What a build is told about where it's going, by whoever runs it. It's all settled when the game is
 * built, so that a preview can't reach the real database whatever its host gives it later.
 */
type Told = Record<string, string | undefined>

/** Ours, and the one that anyone's own copy has */
const USUAL = 'far-afield'

/**
 * The store in Netlify Blobs to keep saves in, from `SAVES`, or nothing for Postgres. `blobs` is the
 * usual one, and `blobs:fox` is a store by that name.
 */
export function blobsFor({ SAVES: setting }: Told): string | undefined {
  if (!setting || setting === 'postgres') return
  const found = /^blobs(?::([a-z0-9-]+))?$/.exec(setting)
  if (!found) throw new Error('SAVES has to be postgres, blobs, or blobs: and a name')
  return found[1] ?? USUAL
}

/** Whether it's for players, and not staging or a preview. Anywhere but Netlify, it is. */
export const isLive = ({ CONTEXT }: Told) => !CONTEXT || CONTEXT === 'production'

/** Whether it's for trying out a pull request, which can't have any of our secrets or saves */
export const isPreview = ({ CONTEXT }: Told) => CONTEXT === 'deploy-preview'

/** The address people will open it at. `URL` is the live one, even in a build for staging. */
export const siteOf = (told: Told) =>
  (isLive(told) ? told.URL : told.DEPLOY_PRIME_URL) ?? 'http://localhost:5182'
