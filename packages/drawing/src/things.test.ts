import { readSeeds } from '@far-afield/world-data/read'
import { expect, it } from 'vitest'
import { gameData } from './files.ts'
import type { Mark } from './pen.ts'
import { kitPicture, wearPicture } from './things.ts'

const { world } = gameData(readSeeds())
const { kit, people } = world

const coloursIn = (marks: Mark[]): string[] =>
  marks.flatMap((mark) => {
    if ('body' in mark) return [mark.fill, mark.shade, ...coloursIn(mark.over ?? [])]
    if ('fill' in mark) return [mark.fill]
    return 'stroke' in mark ? [mark.stroke] : []
  })

it('has a picture of all the kit, with no colours missing', () => {
  for (const { id, kind } of kit.filter((each) => each.kind !== 'wear')) {
    const colours = coloursIn(kitPicture(world, id))
    expect(colours.length, `${kind} ${id}`).toBeGreaterThan(0)
    for (const colour of colours) expect(colour, id).toMatch(/^#[0-9a-f]{6}$/)
  }
})

it('has a picture of all the clothes, with no colours missing', () => {
  for (const [part, { kind, dye = '', options }] of Object.entries(people)) {
    // Those that are only a colour have no picture, apart from tops
    if (kind !== 'clothes' || options.every(({ picture }) => !picture)) continue
    for (const { id } of options.filter((each) => each.id !== 'none')) {
      const colours = coloursIn(wearPicture(world, part, { [dye]: 'red', [part]: id }))
      expect(colours.length, `${part} ${id}`).toBeGreaterThan(0)
      for (const colour of colours) expect(colour, `${part} ${id}`).toMatch(/^#[0-9a-f]{6}$/)
    }
  }
})

it('dyes clothes, and gives a jacket the patches it has on someone', () => {
  const red = people.hatColour?.options.find(({ id }) => id === 'red')?.colour
  expect(coloursIn(wearPicture(world, 'hat', { hat: 'cap', hatColour: 'red' }))).toContain(red)
  const coat = people.coat?.options.find(({ id }) => id === 'patchwork-jacket')
  const colours = coloursIn(wearPicture(world, 'coat', { coat: 'patchwork-jacket' }))
  expect(colours).toEqual(expect.arrayContaining([coat?.own, ...(coat?.patches?.colours ?? [])]))
})
