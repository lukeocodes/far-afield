import { body, curve, dice, fill, line, type Mark } from './pen.ts'

/** Drawings of things that stand up. The foot of each is at 0, 0, and up is negative. */

function rock(look: number): Mark[] {
  const roll = dice(look + 600)
  const w = 20 + roll() * 8
  const h = 18 + roll() * 10
  const shape = curve(
    [
      [-w, 2],
      [-w * 0.8, -h * 0.7],
      [-w * 0.1, -h],
      [w * 0.6, -h * 0.8],
      [w, -h * 0.2],
      [w * 0.8, 3],
    ],
    true,
    0.35,
  )
  return [body(shape, 'rock', 'rockS', -4, -5)]
}

const sign = (): Mark[] => [
  line('M0 0V-44', 'bark', 7),
  fill('M-26 -58h46l16 13l-16 13h-46z', 'sign'),
  line('M-14 -45h22', 'ivory', 4),
]

export function thing(kind: string, look: number): Mark[] {
  if (kind === 'rock') return rock(look)
  return sign()
}

/** How far each drawing reaches: left, up, right and down from its foot. */
export const REACH: Record<string, [number, number, number, number]> = {
  rock: [36, 34, 36, 10],
  sign: [32, 64, 42, 6],
}
