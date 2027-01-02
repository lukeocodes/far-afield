import { afterEach, expect, test, vi } from 'vitest'
import { haloOf } from './scene'

afterEach(() => vi.unstubAllGlobals())

/** Canvases that only remember where things were drawn on them */
function pretendCanvases() {
  const drawn: number[][] = []
  const brush = { drawImage: (_: unknown, ...at: number[]) => drawn.push(at) }
  const createElement = () => ({ width: 0, height: 0, getContext: () => brush })
  vi.stubGlobal('document', { createElement })
  return drawn
}

test('a glow stays round each animal in a group, whatever its size', () => {
  const drawn = pretendCanvases()
  const dots = 4
  const picture = { width: 200, height: 120 } as HTMLCanvasElement
  const sprite = { picture, dots, halos: {} }
  const first = haloOf(sprite, 0.86, 'bright')
  const second = haloOf(sprite, 1, 'bright')
  expect(second.canvas, 'It’s only made once').toBe(first.canvas)
  // The glow has a copy of the animal in it, which has to land on the animal itself
  for (const { margin } of [first, second])
    for (const [x, y] of drawn) expect([x, y]).toEqual([margin * dots, margin * dots])
  expect(drawn.length).toBeGreaterThan(1)
})
