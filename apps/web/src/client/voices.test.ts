import { longOf } from '@far-afield/callnote/perform'
import { problems } from '@far-afield/callnote/problems'
import { THROAT_RATE, voice } from '@far-afield/callnote/throat'
import { middleOf, ready } from '@far-afield/callnote/voice'
import { gameData } from '@far-afield/drawing/files'
import { isSong } from '@far-afield/game/spots'
import { callsOf, readSeeds } from '@far-afield/world-data/read'
import { expect, test } from 'vitest'

const seeds = readSeeds()
const { places } = gameData(seeds)
const animals = Object.values(places).flatMap(({ animals }) => animals)
const callOf = (id: string) => {
  const call = animals.find((each) => each.id === id)?.call
  if (!call) throw new Error(`No ${id}`)
  return call
}

test('every call in the world data is a Callnote', () => {
  const calls = callsOf(seeds)
  expect(calls.size).toBeGreaterThan(1300)
  for (const [id, call] of calls) expect(problems(call), id).toEqual([])
})

test('a call that’s been tuned by ear wins over a description', () => {
  const calls = callsOf(seeds)
  for (const { animal } of seeds.calls)
    expect(calls.get(animal)?.voice, animal).not.toHaveProperty('base')
})

test('every animal’s call is a sensible length, however it mixes its notes', () => {
  for (const { id, call } of animals) {
    if (!call) continue
    const long = longOf(ready(call).sung)
    expect(long, id).toBeGreaterThan(0.1)
    expect(long, id).toBeLessThan(26)
  }
})

test('every bird that gives itself away by singing has a song, and no two are the same', () => {
  const singers = animals.filter(({ home }) => home.some((kind) => isSong(kind as never)))
  const songs = new Map<string, string>()
  for (const { id, call } of singers) {
    expect(call, id).toBeDefined()
    const notes = JSON.stringify(call?.notes)
    expect(songs.get(notes) ?? id, notes).toBe(id)
    songs.set(notes, id)
  }
  expect(songs.size).toBeGreaterThan(150)
})

test('a thrush never sings the same thing twice, and a pigeon always does', () => {
  const song = (id: string) => JSON.stringify(ready(callOf(id)))
  expect(song('song-thrush')).not.toBe(song('song-thrush'))
  expect(song('common-wood-pigeon')).toBe(song('common-wood-pigeon'))
})

test('a lion’s roar is low, and never distorts', () => {
  const lion = callOf('lion')
  expect(middleOf(lion.notes)).toBeLessThan(200)
  // One roar is enough to tell
  const { voice: throat, sung } = ready({ ...lion, notes: lion.notes.slice(1, 2) })
  if (!('mouths' in throat)) throw new Error('No throat')
  const sums = voice(sung, throat, () => 0.5)
  let step = sums.next()
  while (!step.done) step = sums.next()
  const peak = step.value.reduce((most, n) => Math.max(most, Math.abs(n)), 0)
  expect(step.value.length).toBeGreaterThan(THROAT_RATE)
  expect(peak).toBeGreaterThan(0.05)
  expect(peak).toBeLessThan(1)
})
