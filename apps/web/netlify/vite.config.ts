import { randomBytes } from 'node:crypto'
import { inviteParts } from '@far-afield/api/invite/plugin'
import { buildName } from '@far-afield/api-spec/build-name'
import { blobsFor, isLive, isPreview } from '@far-afield/api-spec/where'
import { seedData } from '@far-afield/drawing/files'
import { defineConfig, loadEnv } from 'vite'

const root = `${import.meta.dirname}/..`

/**
 * Netlify leaves other packages in the workspace out of a function, and they're TypeScript
 * that Node won't run from node_modules. So put the server and all it uses in one file, and the
 * invites in another, because what draws their pictures is big and nothing else needs it.
 */
export default defineConfig(({ mode }) => {
  const { LIFE_ORIGIN } = loadEnv(mode, root, 'LIFE_')
  if (!LIFE_ORIGIN) throw new Error('Set LIFE_ORIGIN, such as https://lifespace.social')
  return {
    root,
    publicDir: false as const,
    define: {
      __BUILD__: JSON.stringify(buildName()),
      __BLOBS__: JSON.stringify(blobsFor(process.env) ?? null),
      // Anyone's pull request can read what Netlify gives it, so a preview makes up its own secret
      __PREVIEW__: JSON.stringify(
        isPreview(process.env) ? { secret: randomBytes(32).toString('hex') } : null,
      ),
    },
    plugins: [
      seedData(),
      inviteParts(`${root}/dist/page/index.html`, new URL(LIFE_ORIGIN).origin, isLive(process.env)),
    ],
    ssr: { noExternal: true as const },
    build: {
      ssr: true,
      outDir: 'dist/server',
      rolldownOptions: {
        input: { app: '@far-afield/api/netlify', invites: '@far-afield/api/invite/netlify' },
        output: { entryFileNames: '[name].js' },
      },
    },
  }
})
