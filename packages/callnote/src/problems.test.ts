import { readdirSync, readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { problems } from './problems.ts'

const note = { hz: [500], ms: 200 }
const call = { callnote: 1, voice: { base: 500, pure: 0.9, rough: 0 }, notes: [note] }

test('every example in the documents is a Callnote', () => {
  for (const file of ['README.md', 'FORMAT.md']) {
    const text = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')
    const examples = [...text.matchAll(/```json\n([\s\S]*?)```/g)].map(([, json = '']) =>
      JSON.parse(json),
    )
    expect(examples.length, file).toBeGreaterThan(0)
    for (const example of examples) expect(problems(example), file).toEqual([])
  }
})

test('every animal on the listening page is a Callnote with a name', () => {
  const folder = new URL('../listen/examples/', import.meta.url)
  for (const file of readdirSync(folder)) {
    const example = JSON.parse(readFileSync(new URL(file, folder), 'utf8'))
    expect(problems(example), file).toEqual([])
    expect(example.name, file).toBeTruthy()
  }
})

test.each([
  ['A Callnote needs to be an object', 'cuckoo'],
  ['callnote needs to be 1', { ...call, callnote: 2 }],
  ['voice is missing', { ...call, voice: undefined }],
  ['voice needs to be an object', { ...call, voice: 'whistle' }],
  ['voice.pure needs to be a number from 0 to 1', { ...call, voice: { ...call.voice, pure: 2 } }],
  [
    'voice.tear needs to be a list of 2 or more',
    {
      ...call,
      voice: {
        long: 50,
        breath: 0,
        rough: 0,
        double: 0,
        tear: [1],
        push: 1,
        dull: 0,
        mouths: [[0, 1]],
      },
    },
  ],
  ['notes needs to be a list of 1 or more', { ...call, notes: [] }],
  ['notes[1].ms is missing', { ...call, notes: [note, { hz: [500] }] }],
  [
    'notes[0].hz number 2 needs to be a number from 10 to 20000',
    { ...call, notes: [{ ...note, hz: [500, 0] }] },
  ],
  [
    'notes[0].shape needs to be one of swell, hold, punch, fade, rise',
    { ...call, notes: [{ ...note, shape: 'bang' }] },
  ],
  ['notes[0].flutter depth is missing', { ...call, notes: [{ ...note, flutter: { hz: 25 } }] }],
  ['notes[0].volume isn’t part of a Callnote', { ...call, notes: [{ ...note, volume: 1 }] }],
  ['times needs to be a whole number, 1 or more', { ...call, times: 1.5 }],
])('says “%s”', (wrong, value) => {
  expect(problems(value)).toEqual([wrong])
})
