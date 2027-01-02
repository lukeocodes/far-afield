import type { Building, Shape } from '@far-afield/world-data/types'
import { fill, line, type Mark } from './pen.ts'

/** The pieces that buildings are put together from. Everything stands on 0. */

export const box = (
  x: number,
  y: number,
  w: number,
  h: number,
  colour: string,
  round = 0,
  alpha?: number,
): Mark => {
  const r = Math.min(round, w / 2, h / 2)
  const d = r
    ? `M${x + r} ${y}h${w - 2 * r}q${r} 0 ${r} ${r}v${h - 2 * r}q0 ${r} ${-r} ${r}h${2 * r - w}q${-r} 0 ${-r} ${-r}v${2 * r - h}q0 ${-r} ${r} ${-r}z`
    : `M${x} ${y}h${w}v${h}h${-w}z`
  return { fill: colour, d, ...(alpha === undefined ? {} : { alpha }) }
}
export const put = (marks: Mark[], x: number, y: number, k = 1): Mark => ({
  move: [k, 0, 0, k, x, y],
  marks,
})
/** Shapes with the colours filled in, for those that only name a part */
export function painted(marks: Shape[], colours: Record<string, string>): Mark[] {
  const colour = (name: string) => colours[name] ?? name
  return marks.map((each): Mark => {
    if ('stroke' in each) return { ...each, stroke: colour(each.stroke) }
    if (!('body' in each)) return { ...each, fill: colour(each.fill) }
    const { over, ...shape } = each
    return {
      ...shape,
      fill: colour(each.fill),
      shade: colour(each.shade),
      ...(over && { over: painted(over, colours) }),
    }
  })
}

/** What a town's buildings have in common, whatever they're for */
export type Local = {
  /** What its roofs are made of, lit and in shadow */
  roof: [string, string]
  /** The walls of the player's own home, lit and in shadow */
  home?: [string, string]
  /** What's seen on its walls */
  wall?: (w: number, h: number, seed: number) => Mark[]
  /** What stands on its roofs: chimneys, a water tank or battlements */
  top?: (w: number, h: number, deep: number) => Mark[]
}

export type Built = {
  /** How things are built in this town */
  local?: Local | undefined
  w: number
  h: number
  wall: string
  shade: string
  flat?: boolean | undefined
  /** Its own roof's colours, lit and in shadow, for when the town's don't cover it */
  roof: [string, string]
  /** How far back its roof goes */
  rd: number
  sign?: Building['sign']
  front: Mark[]
}

/** A roof seen from above, a front wall, and whatever goes on it */
export function building({ local, w, h, wall, shade, flat, roof, rd, sign, front }: Built): Mark[] {
  const [rc, rs] = (!flat && local?.roof) || roof
  const top: Mark[] = flat
    ? [
        fill(`M-6 ${-h}H${w + 6}V${-h - rd}H-6Z`, shade),
        fill(`M8 ${-h - 4}H${w - 8}V${-h - rd + 10}H8Z`, rc),
        box(-8, -h - 4, w + 16, 16, wall, 2),
        box(-8, -h + 10, w + 16, 5, shade),
      ]
    : [
        fill(`M-12 ${-h + 8}H${w + 12}L${w - 2} ${-h - rd}H2Z`, rc),
        ...Array.from({ length: Math.floor(w / 22) - 1 }, (_, i) => {
          const along = (i + 1) / (w / 22)
          return line(
            `M${-12 + along * (w + 24)} ${-h + 6}L${2 + along * (w - 4)} ${-h - rd + 3}`,
            rs,
            3,
          )
        }),
        fill(`M-12 ${-h + 8}H${w + 12}v9H-12z`, rs),
      ]
  const board: Mark[] = sign
    ? [
        box((w - sign.wide) / 2, -sign.up - 6, sign.wide, 46, '#000000', 4, 0.18),
        box((w - sign.wide) / 2, -sign.up - 12, sign.wide, 46, sign.back, 4),
        { text: sign.words, x: w / 2, y: -sign.up + 21, size: 28, fill: sign.ink },
      ]
    : []
  return [
    fill(`M0 0V${-h}H${w}V0Z`, wall),
    ...(local?.wall?.(w, h, w) ?? []),
    fill(`M${w} 0V${-h}h${-w * 0.09}V0Z`, shade),
    box(0, -16, w, 16, shade),
    box(0, -h + 14, w, 12, '#000000', 0, 0.13),
    ...top,
    ...(local?.top?.(w, h, rd) ?? []),
    ...board,
    ...front,
  ]
}
