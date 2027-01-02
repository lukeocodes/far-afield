import { expect, test } from 'vitest'
import { laidOut } from './perform.ts'
import type { Sound } from './types.ts'
import { middleOf, phraseOf, scoreOf } from './voice.ts'

test('notes turn into syllables', () => {
  expect(phraseOf('300-340:400+100x2*.5~25 90:50+0')).toEqual([
    ...Array.from({ length: 2 }, () => ({
      pitch: [300, 340],
      beats: 400,
      rest: 100,
      loud: 0.5,
      shape: 'swell',
      flutter: [25, 0.85],
    })),
    { pitch: [90], beats: 50, rest: 0, loud: 1, shape: 'hold' },
  ])
  expect(() => phraseOf('300:400')).toThrow('isn’t a note')
})

const sound: Sound = {
  notes: '500:200+100 400:300+0',
  base: 500,
  times: 2,
  rest: 700,
  pure: 0.9,
  rough: 0,
}

test('a phrase comes round as often as it says, with a rest between', () => {
  const made = scoreOf({ id: 'cuckoo', sound })
  if (!made) throw new Error('No cuckoo')
  const starts = laidOut(made.score).map(({ at }) => Math.round(at * 1000))
  expect(starts).toEqual([0, 300, 1300, 1600])
  expect(middleOf(made.score)).toBeGreaterThan(400)
  expect(middleOf(made.score)).toBeLessThan(500)
})

test('a call that mixes its notes keeps near their pitches', () => {
  const made = scoreOf({ id: 'thrush', sound: { ...sound, varies: true } }, () => 0.9)
  expect(made?.score.phrase).toHaveLength(4)
  for (const { pitch } of made?.score.phrase ?? []) {
    expect(pitch[0]).toBeGreaterThan(400 * 0.88)
    expect(pitch[0]).toBeLessThan(500 * 1.12)
  }
})

test('an animal with nothing written down is silent, and a tuned call wins', () => {
  expect(scoreOf({ id: 'slow-worm' })).toBeUndefined()
  const tuned = scoreOf({ id: 'cuckoo', sound })
  if (!tuned) throw new Error('No cuckoo')
  expect(scoreOf({ id: 'owl', sound, tuned })).toBe(tuned)
})
