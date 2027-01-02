import { expect, test } from 'vitest'
import { hertz } from './notes.ts'
import { laidOut } from './perform.ts'
import type { Callnote } from './types.ts'
import { middleOf, ready } from './voice.ts'

const call: Callnote = {
  callnote: 1,
  voice: { base: 500, pure: 0.9, rough: 0 },
  notes: [
    { hz: [500], ms: 200, gap: 100 },
    { hz: [400], ms: 300 },
  ],
  times: 2,
  rest: 700,
}

test('a note comes as many times as it says, and fills in what it doesn’t say', () => {
  const sung = laidOut({
    callnote: 1,
    notes: [
      { hz: [300, 340], ms: 400, gap: 100, times: 2, loud: 0.5 },
      { hz: [90], ms: 50 },
    ],
  })
  expect(sung).toEqual([
    { hz: [300, 340], at: 0, long: 0.4, loud: 0.5, shape: 'swell' },
    { hz: [300, 340], at: 0.5, long: 0.4, loud: 0.5, shape: 'swell' },
    { hz: [90], at: 1, long: 0.05, loud: 1, shape: 'hold' },
  ])
})

test('a call comes round as often as it says, with a rest between', () => {
  const starts = ready(call).sung.map(({ at }) => Math.round(at * 1000))
  expect(starts).toEqual([0, 300, 1300, 1600])
  expect(middleOf(call.notes)).toBeGreaterThan(400)
  expect(middleOf(call.notes)).toBeLessThan(500)
})

test('a call that mixes its notes keeps near their pitches', () => {
  const { sung } = ready({ ...call, varies: true }, () => 0.9)
  expect(sung).toHaveLength(4)
  for (const { hz } of sung) {
    expect(hz[0]).toBeGreaterThan(400 * 0.88)
    expect(hz[0]).toBeLessThan(500 * 1.12)
  }
})

test('an instrument is worked out for a plain voice, and any other is used as it is', () => {
  expect(ready(call).voice).toHaveProperty('tone')
  const voice = { tone: [1, 0.2], breath: 0.1, around: 3, start: 0.05, stop: 0.1 }
  expect(ready({ ...call, voice }).voice).toBe(voice)
})

test('notes have names too', () => {
  expect(hertz('A4')).toBe(440)
  expect(hertz('Bb4')).toBeCloseTo(hertz('A#4'))
  expect(() => hertz('H4')).toThrow('isn’t a note')
})
