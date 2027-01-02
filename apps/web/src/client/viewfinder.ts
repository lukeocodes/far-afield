import type { ViewfinderMark } from '@far-afield/world-data/types'

type Brush = CanvasRenderingContext2D
/** The middle of a photo in the viewfinder, and how far it goes each way from there */
type Frame = { cx: number; cy: number; w: number; h: number }

const KINDS: Record<
  ViewfinderMark['kind'],
  (c: Brush, frame: Frame, mark: ViewfinderMark) => void
> = {
  frame: (c, { cx, cy, w, h }) => c.rect(cx - w, cy - h, w * 2, h * 2),
  corners(c, { cx, cy, w, h }, { size }) {
    for (const [dx, dy] of [
      [1, 1],
      [-1, 1],
      [1, -1],
      [-1, -1],
    ] as const) {
      const [x, y] = [cx - w * dx, cy - h * dy]
      c.moveTo(x + dx * size, y)
      c.lineTo(x, y)
      c.lineTo(x, y + dy * size)
    }
  },
  thirds(c, { cx, cy, w, h }) {
    const [l, t] = [cx - w, cy - h]
    for (const i of [1, 2]) {
      c.moveTo(l + (w * 2 * i) / 3, t)
      c.lineTo(l + (w * 2 * i) / 3, cy + h)
      c.moveTo(l, t + (h * 2 * i) / 3)
      c.lineTo(cx + w, t + (h * 2 * i) / 3)
    }
  },
  box: (c, { cx, cy, w, h }, { at: [x, y], size }) =>
    c.rect(cx + w * x - size, cy + h * y - size * 0.8, size * 2, size * 1.6),
  cross(c, { cx, cy }, { size }) {
    c.moveTo(cx - size, cy)
    c.lineTo(cx + size, cy)
    c.moveTo(cx, cy - size)
    c.lineTo(cx, cy + size)
  },
  ring: (c, { cx, cy }, { size }) => c.arc(cx, cy, size, 0, 7),
  // A ring with a line across it, which old cameras focus with
  split(c, { cx, cy }, { size }) {
    c.arc(cx, cy, size, 0, 7)
    c.moveTo(cx - size, cy)
    c.lineTo(cx + size, cy)
  },
}

/** What a camera shows over the photo, such as its focus points. */
export function drawMarks(c: Brush, marks: ViewfinderMark[], frame: Frame) {
  c.save()
  for (const mark of marks) {
    c.strokeStyle = mark.colour
    c.globalAlpha = mark.alpha
    c.lineWidth = mark.width
    c.beginPath()
    KINDS[mark.kind](c, frame, mark)
    c.stroke()
  }
  c.restore()
}
