import { buildName, releaseNumber } from '@far-afield/api-spec/build-name'
import { headersFor } from '@far-afield/api-spec/headers'
import { isLive, siteOf } from '@far-afield/api-spec/where'
import { gameApi, pretendLifePlugin } from '@far-afield/dev/vite'
import { baseFiles, seedData } from '@far-afield/drawing/files'
import { noWorldData, seedFiles } from '@far-afield/world-data/plugin'
import { readSeeds } from '@far-afield/world-data/read'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import { keptFiles } from './src/offline/kept.ts'

const PRETEND_PORT = 4402

/** Enough to play inside pretend Life. A `.env` file replaces any of these. */
const PRETEND = {
  LIFE_ORIGIN: `http://localhost:${PRETEND_PORT}`,
  LIFE_API: `http://localhost:${PRETEND_PORT}`,
  LIFE_CLIENT_ID: 'far-afield',
  LIFE_CLIENT_SECRET: 'pretend-secret',
  SESSION_SECRET: 'only-for-development-on-your-own-machine',
}

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, import.meta.dirname, ['LIFE_', 'SESSION_'])
  const settings = command === 'serve' ? { ...PRETEND, ...env } : env
  if (!settings.LIFE_ORIGIN) throw new Error('Set LIFE_ORIGIN, such as https://lifespace.social')
  const lifeOrigin = new URL(settings.LIFE_ORIGIN).origin

  return {
    // The page needs to know which site may frame it, and which build it is. Nothing else here
    // reaches the browser.
    define: {
      __LIFE_ORIGIN__: JSON.stringify(lifeOrigin),
      __BUILD__: JSON.stringify(buildName()),
      __VERSION__: JSON.stringify(releaseNumber()),
    },
    // The page's security policy allows files, not data in the styles, so inline nothing.
    build: {
      outDir: 'dist/page',
      assetsInlineLimit: 0,
      rolldownOptions: {
        input: { index: 'index.html', sw: 'src/offline/sw.ts' },
        // Browsers look for a new one where they found the last, so its name can't change
        output: {
          entryFileNames: ({ name }) => (name === 'sw' ? 'sw.js' : 'assets/[name]-[hash].js'),
        },
      },
    },
    server: { port: 5182, strictPort: true },
    plugins: [
      netlifyHeaders(lifeOrigin),
      siteAddress(),
      seedFiles(),
      seedData(),
      noWorldData(),
      keptFiles(),
      gameApi(async (load) => {
        const { createApp } = (await load(
          '@far-afield/api/app',
        )) as typeof import('@far-afield/api/app')
        const { createMemoryStore } = (await load(
          '@far-afield/api/store',
        )) as typeof import('@far-afield/api/store')
        const { bundledBases } = (await load(
          '@far-afield/api/bases',
        )) as typeof import('@far-afield/api/bases')
        // Kept in a file, so that saves last from one day to the next
        const store = createMemoryStore(`${import.meta.dirname}/.saves/players.json`)
        return createApp(settings as Parameters<typeof createApp>[0], {
          bases: bundledBases(baseFiles(readSeeds())),
          store,
        })
      }),
      settings.LIFE_ORIGIN === PRETEND.LIFE_ORIGIN &&
        pretendLifePlugin(PRETEND_PORT, {
          slug: 'far-afield',
          name: 'Far Afield',
          url: 'http://localhost:5182',
          clientId: PRETEND.LIFE_CLIENT_ID,
          clientSecret: PRETEND.LIFE_CLIENT_SECRET,
        }),
    ],
  }
})

/** Link previews need the page's whole address. */
function siteAddress(): Plugin {
  const site = siteOf(process.env)
  return {
    name: 'site-address',
    transformIndexHtml: (html) => html.replaceAll('%SITE%', site),
  }
}

/** Netlify reads a page's headers from a file called `_headers` beside it. */
function netlifyHeaders(lifeOrigin: string): Plugin {
  return {
    name: 'netlify-headers',
    apply: 'build',
    generateBundle() {
      const lines = Object.entries(headersFor(lifeOrigin, isLive(process.env))).map(
        ([name, value]) => `  ${name}: ${value}`,
      )
      // Everything in there is named after what's in it, so it never has to be asked for again
      const assets = '/assets/*\n  cache-control: public, max-age=31536000, immutable\n'
      const source = `/*\n${lines.join('\n')}\n${assets}`
      this.emitFile({ type: 'asset', fileName: '_headers', source })
    },
  }
}
