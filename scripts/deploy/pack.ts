/**
 * Lays out a preview for Netlify to take: the page and the server that the pull request built, with
 * main's own functions round them. `node pack.ts <what was built> <where to put it>`
 *
 * The build is someone else's code, so this never runs it. It does read it, to make sure that it
 * can't bring in any other file from the machine that deploys it. Run this before anything has a
 * secret (docs/decisions/0003-host-on-netlify-with-one-project.md).
 */
import { cpSync, mkdirSync, realpathSync, writeFileSync } from 'node:fs'
import { isBuiltin } from 'node:module'
import { dirname, resolve, sep } from 'node:path'
import { rolldown } from 'rolldown'

/** Whether it's really one of the files beside or below another, and not a link to somewhere else */
function isBeside(name: string, folder: string): boolean {
  try {
    return realpathSync(name).startsWith(`${realpathSync(folder)}${sep}`) && name.endsWith('.js')
  } catch {
    return false
  }
}

/** One file with everything it uses inside, or an error if it wants something from elsewhere */
export async function alone(file: string): Promise<string> {
  const outside: string[] = []
  const bundle = await rolldown({
    input: file,
    platform: 'node',
    external(name, from) {
      if (isBuiltin(name)) return true
      if (isBeside(resolve(dirname(from ?? file), name), dirname(file))) return false
      outside.push(name)
      return true
    },
  })
  const { output } = await bundle.generate({ format: 'esm', codeSplitting: false })
  await bundle.close()
  if (outside.length) throw new Error(`${file} wants ${outside.join(', ')}`)
  const [chunk, ...others] = output
  if (!chunk || others.length) throw new Error(`${file} didn’t come out as one file`)
  return chunk.code
}

if (import.meta.main) {
  const [built, site] = process.argv.slice(2)
  if (!built || !site) throw new Error('Say what was built, and where to put it')
  const functions = `${import.meta.dirname}/../../apps/web/netlify`
  mkdirSync(`${site}/dist/server`, { recursive: true })
  cpSync(`${built}/page`, `${site}/dist/page`, { recursive: true })
  for (const name of ['app.js', 'invites.js'])
    writeFileSync(`${site}/dist/server/${name}`, await alone(resolve(built, 'server', name)))
  cpSync(`${functions}/handler.mjs`, `${site}/netlify/handler.mjs`)
  cpSync(`${functions}/functions`, `${site}/netlify/functions`, { recursive: true })
  writeFileSync(`${site}/netlify.toml`, '[functions]\n  node_bundler = "esbuild"\n')
}
