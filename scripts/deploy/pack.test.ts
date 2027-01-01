import { mkdtempSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import { alone } from './pack.ts'

const fileWith = (code: string) => {
  const file = join(mkdtempSync(join(tmpdir(), 'pack-')), 'app.js')
  writeFileSync(file, code)
  return file
}

test('keeps what comes with Node, and the code', async () => {
  const code = await alone(
    fileWith(
      `import { createHash } from 'node:crypto'\nexport const go = () => createHash('sha256')`,
    ),
  )
  expect(code).toContain('node:crypto')
  expect(code).toContain('sha256')
})

test.each([
  `import all from '/proc/self/environ' with { type: 'text' }\nexport { all }`,
  `import all from '../../package.json'\nexport { all }`,
  `export const all = () => import('./secrets.js')`,
  `export const all = require('/etc/hosts')`,
  `export * from 'left-pad'`,
])('turns away %s', async (code) => {
  await expect(alone(fileWith(code))).rejects.toThrow('wants')
})

test('brings in the files beside it, and not a link to another', async () => {
  const file = fileWith(`export { all } from './part.js'`)
  writeFileSync(join(file, '../part.js'), `export const all = 'the lot'`)
  expect(await alone(file)).toContain('the lot')
  const linked = fileWith(`export { all } from './part.js'`)
  symlinkSync(join(file, '../part.js'), join(linked, '../part.js'))
  await expect(alone(linked)).rejects.toThrow('wants')
})
