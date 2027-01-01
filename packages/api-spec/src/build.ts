/** Which build this is, set by the Vite configs. The page and the server from one build have the same. */
declare const __BUILD__: string | undefined
export const BUILD = typeof __BUILD__ === 'string' ? __BUILD__ : 'dev'

/** The number of the last release, which release-please keeps in package.json. Empty before the first */
declare const __VERSION__: string | undefined
const VERSION = typeof __VERSION__ === 'string' ? __VERSION__ : ''

/** What the menu shows: 1.0.0 (a1b2c3d). Staging has changes since that number, so both matter */
export const named = (version: string, build: string) => (version ? `${version} (${build})` : build)
export const RELEASE = named(VERSION, BUILD)
