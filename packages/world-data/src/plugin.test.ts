import { expect, test } from 'vitest'
import { worldDataIn } from './plugin.ts'
import { readSeeds } from './read.ts'

const seeds = readSeeds()

test('finds places and animals in a page, however they’re quoted', () => {
  const code = 'a("KE-15");b=`Red fox`;c={d:\'Nairobi\',e:"Vulpes vulpes"}'
  expect(worldDataIn(code, seeds)).toEqual(['KE-15', 'Nairobi', 'Red fox', 'Vulpes vulpes'])
})

test('leaves the rest of a page alone', () => {
  // Drawings are still named after animals
  expect(worldDataIn('draw("fox");say("Follow the arrow to an animal")', seeds)).toEqual([])
})
