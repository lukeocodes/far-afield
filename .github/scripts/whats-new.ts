/**
 * Stops a release that players would notice until there's a new file in whats-new
 * (docs/decisions/0038-number-the-releases.md).
 */
import { execFileSync } from 'node:child_process'

const WEB = 'apps/web/'
const NEWS = `${WEB}whats-new/`
/** What's in the website's folder and never reaches a player's screen */
const UNSEEN = [/^netlify\//, /\.test\.ts$/, /\.md$/, /^[^/]+\.(json|toml|ts)$/]
/**
 * Code and data outside that folder which the game is made of, with the pictures of shared links.
 * `life` and `dev` only talk to Life
 */
const SHARED =
  /^packages\/(world-data\/(base|src)|(world|drawing|game|ui)\/src)\/.*(?<!\.test\.ts)$|^services\/api\/src\/invite\/(?!LICENSE$)/

const isNews = (file: string) => file.startsWith(NEWS) && !file.endsWith('AGENTS.md')

/** Whether these changes since the last release need a piece of news that isn't there */
export function lacksNews({ changed, added }: { changed: string[]; added: string[] }): boolean {
  const seen = changed.filter(
    (file) =>
      SHARED.test(file) ||
      (file.startsWith(WEB) && !UNSEEN.some((each) => each.test(file.slice(WEB.length)))),
  )
  return seen.length > 0 && !added.some(isNews)
}

if (import.meta.main) {
  const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf8' }).trim()
  const [last] = git('tag', '--list', 'game-v*', '--sort=-version:refname', '--merged').split('\n')
  // The first release has everything in it
  const since = last || git('hash-object', '-t', 'tree', '/dev/null')
  const files = (...args: string[]) =>
    git('diff', '--name-only', '--no-renames', ...args, since, 'HEAD').split('\n')
  if (lacksNews({ changed: files(), added: files('--diff-filter=A') })) {
    console.log(
      `Players would notice this release, and there's nothing new in ${NEWS} since ${last || 'the start'}. Add a file in a pull request of its own, as ${NEWS}AGENTS.md says.`,
    )
    process.exitCode = 1
  }
}
