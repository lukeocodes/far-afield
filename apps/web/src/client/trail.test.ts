import { expect, test } from 'vitest'
import { type Spot, Trail } from './trail'

const at = (id: string, more: Partial<Spot> = {}): Spot => ({
  country: 'GB',
  looking: '',
  id,
  side: 0,
  ...more,
})
const walk = (...spots: Spot[]) => {
  const trail = new Trail<Spot>()
  for (const spot of spots) trail.goTo(spot)
  return trail
}
/** Everywhere that going back takes them, until there's nowhere left */
const allBack = (trail: Trail<Spot>) => {
  const ids: string[] = []
  for (let spot = trail.back(); spot; spot = trail.back()) ids.push(spot.id)
  return ids
}

test('goes back through every page, to the one the book opened at', () => {
  const trail = walk(at('contents'), at('about/farmland'), at('scene/GB-ENG-07'), at('animal/fox'))
  expect(allBack(trail)).toEqual(['scene/GB-ENG-07', 'about/farmland', 'contents'])
  expect(trail.isEmpty).toBe(true)
  expect(trail.here?.id).toBe('contents')
})

test('has nowhere to go back to when the book’s just been opened', () => {
  expect(walk(at('contents')).isEmpty).toBe(true)
  expect(walk(at('contents'), at('contents')).isEmpty).toBe(true)
})

test('carries on from wherever they went back to', () => {
  const trail = walk(at('a'), at('b'), at('c'))
  trail.back()
  trail.goTo(at('d'))
  expect(allBack(trail)).toEqual(['b', 'a'])
})

test('goes back to the other side of a page on a phone, and to another country’s book', () => {
  const trail = walk(at('a'), at('a', { side: 1 }), at('contents', { country: 'KE' }))
  expect(trail.back()).toEqual(at('a', { side: 1 }))
  expect(trail.back()).toEqual(at('a'))
})

test('counts everything they type to look something up as one look', () => {
  const found = (looking: string, id = 'found/0') => at(id, { looking })
  const trail = walk(at('a'), found('f'), found('fo'), found('fox'), at('animal/fox'))
  expect(trail.back()).toEqual(found('fox'))
  expect(trail.back()).toEqual(at('a'))
  expect(allBack(walk(at('a'), found('f'), found('f', 'found/1')))).toEqual(['found/0', 'a'])
  expect(walk(at('a'), found('f'), at('a')).isEmpty).toBe(true)
})

test('forgets everything when the book’s opened again', () => {
  const trail = walk(at('a'), at('b'))
  trail.clear()
  trail.goTo(at('c'))
  expect(trail.isEmpty).toBe(true)
})
