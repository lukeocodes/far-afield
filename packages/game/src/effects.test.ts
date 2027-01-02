import { gameData } from '@far-afield/drawing/files'
import { readSeeds } from '@far-afield/world-data/read'
import { describe, expect, it } from 'vitest'
import { guideTo } from './data'
import { canDo, fitsSlot, isSwitched, itemFor, ownFor, wearsFor } from './effects'

const { kit, world } = guideTo(gameData(readSeeds()))
const clothes = world.wearEffects
const all = [...kit.values()]
const idsOf = (items: typeof all) => items.map(({ id }) => id).sort()

describe('what kit does', () => {
  it('comes from the data, and only for what they own', () => {
    expect(ownFor(kit, ['first-camera', 'binoculars'], 'small-birds')).toBe('binoculars')
    expect(canDo(kit, ['first-camera'], 'small-birds')).toBe(false)
    expect(canDo(kit, ['not-a-thing'], 'hides')).toBe(false)
    expect(itemFor(kit, 'abroad')?.id).toBe('passport')
  })

  it('has something for sale that does each thing, apart from what a quest gives', () => {
    for (const { effect } of world.kitEffects) {
      const price = itemFor(kit, effect)?.price
      if (effect === 'small-birds') expect(price).toBe(0)
      else expect(price, effect).toBeGreaterThan(0)
    }
  })

  it('puts in slots only what they hold or what goes on and off', () => {
    expect(idsOf(all.filter(isSwitched))).toEqual(['bicycle', 'hide', 'red-torch'])
    expect(idsOf(all.filter(fitsSlot))).toEqual([
      'bicycle',
      'binoculars',
      'close-lens',
      'everyday-camera',
      'expedition-camera',
      'film-camera',
      'first-camera',
      'first-rod',
      'hide',
      'long-lens',
      'red-torch',
      'strong-rod',
    ])
  })
})

describe('what clothes do', () => {
  it('works while they have them on, whichever outfit they came in', () => {
    const looks = { ...kit.get('rainy-day')?.wear }
    expect(wearsFor(looks, clothes, 'rain')).toBe(true)
    expect(wearsFor(looks, clothes, 'quiet')).toBe(false)
    expect(wearsFor({}, clothes, 'rain')).toBe(false)
  })

  it('needs something they can get that looks like that', () => {
    for (const { part, value } of clothes)
      expect(all.some(({ price, wear }) => price && wear[part] === value)).toBe(true)
  })
})
