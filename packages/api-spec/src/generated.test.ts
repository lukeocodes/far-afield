import { execFileSync } from 'node:child_process'
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from 'vitest'

const here = join(import.meta.dirname, '..')

test('has the code that openapi.yaml makes', () => {
  const fresh = mkdtempSync(join(tmpdir(), 'api-spec-'))
  try {
    execFileSync('node_modules/.bin/openapi-ts', ['--silent'], {
      cwd: here,
      env: { ...process.env, GENERATE_INTO: fresh },
    })
    const read = (folder: string) =>
      Object.fromEntries(
        readdirSync(folder, { recursive: true, encoding: 'utf8' })
          .filter((name) => name.endsWith('.ts'))
          .sort()
          .map((name) => [name, readFileSync(join(folder, name), 'utf8')]),
      )
    expect(read(`${here}/src/generated`), 'Run "pnpm spec:generate"').toEqual(read(fresh))
  } finally {
    rmSync(fresh, { recursive: true })
  }
}, 20_000)
