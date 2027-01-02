import { gameData } from '@far-afield/drawing/files'
import { readSeeds } from '@far-afield/world-data/read'
import { expect, it } from 'vitest'
import { drawMarks } from './viewfinder'

const { world } = gameData(readSeeds())
const frame = { cx: 200, cy: 150, w: 100, h: 75 }

/** Every line a camera draws, without the drawing */
function linesOf(camera: string) {
  const lines: { colour: string; alpha: number; points: number[][] }[] = []
  let points: number[][] = []
  const at = (...point: number[]) => points.push(point)
  const brush = {
    strokeStyle: '',
    globalAlpha: 1,
    save() {},
    restore() {},
    beginPath: () => (points = []),
    moveTo: at,
    lineTo: at,
    rect: at,
    arc: at,
    stroke() {
      lines.push({ colour: this.strokeStyle, alpha: this.globalAlpha, points })
    },
  }
  drawMarks(brush as unknown as CanvasRenderingContext2D, world.viewfinders[camera] ?? [], frame)
  return lines
}

it('shows something for every camera, and something different for each', () => {
  const cameras = world.kit.filter(({ kind }) => kind === 'camera').map(({ id }) => id)
  const shown = cameras.map((id) => JSON.stringify(linesOf(id)))
  expect(shown).not.toContain('[]')
  expect(new Set(shown).size).toBe(cameras.length)
})

it('puts focus boxes where the data says, in proportion to the photo', () => {
  const box = linesOf('expedition-camera')[3]
  expect(box).toMatchObject({ colour: '#f3b545', alpha: 0.6 })
  expect(box?.points[0]?.[0]).toBeCloseTo(200 - 45 - 9)
})
