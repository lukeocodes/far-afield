import { gameData } from '@far-afield/drawing/files'
import { readSeeds } from '@far-afield/world-data/read'
import { expect, it } from 'vitest'
import { guideTo } from './data'

const { animals, say, world } = guideTo(gameData(readSeeds()))

it('calls places what they are', () => {
  const of = (...kinds: ('city' | 'town' | 'village')[]) =>
    say.sortsOf(kinds.map((kind) => ({ kind })))
  expect(of('city')).toBe('City')
  expect(of('town')).toBe('Town')
  expect(of('village', 'village')).toBe('Villages')
  expect(of('town', 'city', 'city')).toBe('Cities and towns')
  expect(of()).toBe('')
})

it('keeps the capitals of names inside names', () => {
  expect(say.plain('Red fox')).toBe('red fox')
  expect(say.plain('European hedgehog')).toBe('European hedgehog')
  expect(say.plain('Grevy’s zebra')).toBe('Grevy’s zebra')
  expect(say.plain('Ripon barbel')).toBe('Ripon barbel')
  expect(say.aNamed('Otter')).toBe('an otter')
  expect(say.aNamed('European hedgehog')).toBe('a European hedgehog')
})

it('says what several are called, whatever comes before it', () => {
  expect(say.many('red fox')).toBe('red foxes')
  expect(say.many('butterfly')).toBe('butterflies')
  expect(say.many('Canada goose')).toBe('Canada geese')
  expect(say.many('greater sage-grouse')).toBe('greater sage-grouse')
  expect(say.many('wild boar')).toBe('wild boar')
  expect(say.many('African golden wolf')).toBe('African golden wolves')
  expect(say.many('aardwolf')).toBe('aardwolves')
  expect(say.many('brown trout')).toBe('brown trout')
})

it('calls several of them a group, unless there’s a word that fits', () => {
  const together = (id: string) => say.together(animals.get(id) as never)
  expect(together('lion')).toBe('pride')
  expect(together('wild-boar')).toBe('sounder')
  // It isn’t a hog
  expect(together('european-hedgehog')).toBe('group')
})

it('has a word for several of every animal, and a hint about each', () => {
  for (const animal of animals.values()) {
    expect(say.together(animal)).toMatch(/^[a-z]+$/)
    expect(say.sizeWords(animal)).toContain(' and ')
  }
})

it('knows which places are called the something', () => {
  expect(say.place('Cotswolds')).toBe('the Cotswolds')
  expect(say.place('White Cliffs of Dover')).toBe('the White Cliffs of Dover')
  expect(say.place('The Weald')).toBe('the Weald')
  expect(say.place('Cornwall')).toBe('Cornwall')
  expect(say.place('United Kingdom')).toBe('the United Kingdom')
})

it('only lists names that a place has', () => {
  const { places, maps, before, sea, theNames } = readSeeds()
  const names = new Set([...places, ...maps, ...before, ...sea].map(({ name }) => name))
  for (const { name } of theNames) expect(names, name).toContain(name)
})

it('only sends words for animals in open places', () => {
  for (const id of Object.keys(world.words.animals)) expect(animals.has(id)).toBe(true)
})

it('says where and when to look for an animal', () => {
  const look = (home: string[], active: string[]) => say.whereWords({ home, active })
  expect(look(['grass'], ['any'])).toBe('in long grass')
  expect(look(['grass', 'tree'], ['night'])).toBe('in long grass or in trees, at night')
  expect(look(['open'], ['night', 'dusk'])).toBe('on open ground, at night, dawn or dusk')
  expect(look(['town', 'pet'], ['day'])).toBe('in the streets, by day')
  for (const animal of animals.values())
    for (const home of animal.home) expect(world.words.homes[home], animal.id).toBeTruthy()
})
