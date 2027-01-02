import type { Land } from '@far-afield/world/land'
import { GATE_LOOK, GOING_AWAY } from '@far-afield/world/town'
import { box, building, CREAM, GLASS, INK, type Local, oval, put } from './built.ts'
import { dice, fill, line, type Mark, shade } from './pen.ts'

/** Drawing whatever makes one town look different from another. What those things are is world data. */

/** Courses of bricks or blocks, as thin lines of mortar */
const courses =
  (high: number, wide: number, colour: string, alpha: number) =>
  (w: number, h: number): Mark[] => {
    let d = ''
    for (let y = high, row = 0; y < h; y += high, row++) {
      d += `M0 ${-y}H${w}`
      for (let x = row % 2 ? wide : wide / 2; x < w; x += wide) d += `M${x} ${-y}v${high}`
    }
    return [{ stroke: colour, d, width: 1.6, alpha }]
  }
/** Blocks of stone, no two quite the same shade */
const blocks =
  (high: number, wide: number, light: string, dark: string) =>
  (w: number, h: number, seed: number): Mark[] => {
    const roll = dice(seed)
    const paths = ['', '']
    for (let y = high; y <= h; y += high)
      for (let x = -roll() * wide; x < w; ) {
        const long = wide * (0.6 + roll() * 0.7)
        const [from, to] = [Math.max(0, x), Math.min(w, x + long)]
        const n = Math.floor(roll() * 5)
        if (n < 2 && to > from)
          paths[n] += `M${from + 1} ${-y + 1}H${to - 1}v${high - 2}H${from + 1}z`
        x += long
      }
    return [
      { fill: light, d: paths[0] as string, alpha: 0.35 },
      { fill: dark, d: paths[1] as string, alpha: 0.28 },
      ...courses(high, wide, dark, 0.3)(w, h),
    ]
  }

const chimney = (x: number, y: number, brick: string, pots = 3): Mark[] => [
  box(x, y - 34, pots * 12 + 6, 46, brick),
  box(x - 3, y - 38, pots * 12 + 12, 8, shade(brick, -0.25)),
  ...Array.from({ length: pots }, (_, i) => box(x + 5 + i * 12, y - 52, 8, 15, '#c9784f', 2)),
]
const chimneys =
  (brick: string, pots?: number) =>
  (w: number, h: number, deep: number): Mark[] => [
    ...chimney(14, -h - deep + 12, brick, pots),
    ...(w > 260 ? chimney(w - 62, -h - deep + 12, brick, pots) : []),
  ]

/** A tank on the roof, for when the water's off */
const tank = (w: number, h: number, deep: number): Mark[] => [
  box(w - 74, -h - deep - 22, 44, 40, '#2c3238', 6),
  box(w - 78, -h - deep - 26, 52, 9, '#3c444b', 4),
  box(w - 74, -h - deep - 6, 44, 4, '#4a535b'),
]
/** What's under the plaster shows where it's thin */
const patches =
  (colour: string, alpha: number) =>
  (w: number, h: number, seed: number): Mark[] => {
    const roll = dice(seed)
    const d = Array.from({ length: 9 }, () => {
      const [x, y] = [roll() * (w - 34), -20 - roll() * (h - 40)]
      return `M${x} ${y}h${12 + roll() * 20}v5h${-10 - roll() * 9}z`
    })
    return [{ fill: colour, d: d.join(''), alpha }]
  }

type TownLook = NonNullable<Land['looks']>
type Wall = NonNullable<TownLook['wall']>

const wallOf = (wall: Wall): NonNullable<Local['wall']> =>
  wall.kind === 'courses'
    ? courses(wall.high, wall.wide, wall.dark, wall.alpha)
    : wall.kind === 'blocks'
      ? blocks(wall.high, wall.wide, wall.light, wall.dark)
      : patches(wall.dark, wall.alpha)

/** What the buildings have in common in a town that looks like this */
export function localTo({ home, roof, chimneys: on, tank: dry, wall }: TownLook): Local {
  const pots = on && chimneys(on.colour, on.pots)
  return {
    home,
    roof,
    ...(wall && { wall: wallOf(wall) }),
    top: (w, h, deep) => [
      ...(pots?.(w, h, deep) ?? []),
      // Only a big building has one
      ...(dry && w >= 300 ? tank(w, h, deep) : []),
    ],
  }
}

/** A house nobody can go into, in one of the looks they have in this town */
export function houseIn({ house, ...town }: TownLook, look: number): Mark[] {
  const { colours = {}, wall } = house.looks[look % house.looks.length] ?? {}
  const named = (colour: string) => colours[colour] ?? colour
  const { wall: _, ...local } = localTo({ ...town, house })
  return building({
    local: { ...local, ...(wall && { wall: wallOf(wall) }) },
    w: house.wide,
    h: house.high,
    wall: named('wall'),
    shade: named('shade'),
    rd: house.roof,
    ...(house.flat && { roof: 'flat', rc: named('roof') }),
    front: house.front.map((each) =>
      'stroke' in each
        ? { ...each, stroke: named(each.stroke) }
        : { ...each, fill: named(each.fill) },
    ),
  })
}

const TUFTS = (from: number, to: number): string => {
  let d = ''
  for (let x = from; x < to; x += 17) d += `M${x} 2l-3 -9M${x + 3} 2l1 -11M${x + 6} 2l4 -8`
  return d
}

/** A length of fence, a length that goes away from us, or an open gate. Each tile's 32 across */
export function fence(look: number, kind: TownLook['fence'] = 'rail'): Mark[] {
  const wood = kind === 'poles' ? '#8a6a48' : '#94704a'
  const pale = shade(wood, 0.22)
  const post = (x: number, y: number, high = 40): Mark[] => [
    box(x - 4, y - high, 8, high, wood, 2),
    box(x - 4, y - high, 4, high, pale, 2),
  ]
  if (look >= GATE_LOOK)
    // Swung back into the field, so there's a way in
    return [
      ...post(3, 0, 48),
      ...post(61, 0, 48),
      fill('M5 -42L22 -62V-26L5 -6z', shade(wood, -0.12)),
      fill('M8 -34L19 -47V-41L8 -28zM8 -20L19 -33V-27L8 -14z', '#6f8a4a'),
    ]
  if (look > GOING_AWAY) {
    const long = (look - GOING_AWAY) * 32
    if (kind === 'stone') return stoneAway(long)
    const rails = kind === 'poles' ? [-32, -21, -10] : [-31, -16]
    return [
      ...rails.map((y) => box(-2.5, y - long + 2, 5, long, shade(wood, -0.1))),
      ...Array.from({ length: look - GOING_AWAY }, (_, i) =>
        post(0, -long + 32 * (i + 1) - 4),
      ).flat(),
    ]
  }
  const long = look * 32
  const left = -long / 2
  if (kind === 'stone') return stoneAcross(left, long)
  const posts = Array.from({ length: look }, (_, i) => post(left + 16 + i * 32, 0)).flat()
  if (kind === 'poles')
    return [
      ...[-33, -22, -11].map((y, i) =>
        line(`M${left} ${y}q${long / 2} ${i % 2 ? 4 : -4} ${long} 0`, i % 2 ? pale : wood, 5),
      ),
      ...posts,
      line(TUFTS(left + 6, -left), '#7f8f4a', 2.2),
    ]
  return [
    box(left, -34, long, 7, pale),
    box(left, -29, long, 2, wood),
    box(left, -19, long, 7, pale),
    box(left, -14, long, 2, wood),
    ...posts,
    line(TUFTS(left + 6, -left), '#6f9a4a', 2.2),
  ]
}

const one = <T>(from: readonly T[], look: number): T => from[look % from.length] as T
const STONE = ['#a8a297', '#979186', '#b8b2a5', '#8b867c'] as const
/** A wall with no mortar, and stones on end along its top */
function stoneAcross(left: number, long: number): Mark[] {
  const roll = dice(long)
  const marks = [box(left, -30, long, 32, '#77726a')]
  for (let row = 0; row < 3; row++)
    for (let x = left; x < left + long - 2; ) {
      const wide = Math.min(12 + roll() * 12, left + long - x)
      marks.push(
        box(x + 0.8, -9.5 - row * 10, wide - 1.6, 8.8, one(STONE, Math.floor(roll() * 4)), 3),
      )
      x += wide
    }
  for (let x = left; x < left + long - 3; x += 8)
    marks.push(box(x + 0.5, -40 + roll() * 3, 7, 12, one(STONE, Math.floor(roll() * 4)), 2))
  return marks
}
function stoneAway(long: number): Mark[] {
  const roll = dice(long + 1)
  const marks = [box(-9, -32 - long + 2, 18, long + 30, '#77726a', 3)]
  for (let y = -34 - long + 4; y < -36; y += 9)
    marks.push(box(-8, y, 16, 8, one(STONE, Math.floor(roll() * 4)), 3))
  for (let row = 0; row < 3; row++)
    marks.push(
      box(-8, -9.5 - row * 10, 9, 8.8, one(STONE, row), 3),
      box(1.5, -9.5 - row * 10, 6.5, 8.8, one(STONE, row + 2), 3),
    )
  return marks
}

const wheel = (x: number): Mark[] => [oval(x, -13, 14, 14, INK), oval(x, -13, 6, 6, '#b9c0c2')]

/** What's only in some streets */
export const STREETS: Record<string, (look: number, town?: TownLook) => Mark[]> = {
  phone: () => [
    box(-24, -116, 48, 116, '#c42f2a', 3),
    box(-26, -124, 52, 12, '#a62420', 3),
    fill('M-22 -124Q0 -136 22 -124z', '#c42f2a'),
    box(-17, -112, 34, 8, '#fff6e0'),
    box(-17, -98, 34, 74, '#bcd5d6'),
    line(
      'M-17 -86h34M-17 -74h34M-17 -62h34M-17 -50h34M-17 -38h34M-8 -98V-24M8 -98V-24',
      '#c42f2a',
      3,
    ),
    box(17, -116, 7, 116, '#000000', 0, 0.16),
    box(-27, -6, 54, 8, '#8f1f1c', 1),
  ],
  postbox: () => [
    box(-15, -62, 30, 62, '#c42f2a', 3),
    box(6, -62, 9, 62, '#000000', 0, 0.16),
    fill('M-18 -62Q-16 -74 0 -75Q16 -74 18 -62z', '#a62420'),
    box(-10, -52, 20, 5, INK, 2),
    box(-7, -43, 14, 14, '#fff6e0', 1),
    box(-17, -7, 34, 8, '#2a2326', 1),
  ],
  flag: (_, town) => [
    box(-3, -190, 6, 190, '#d9dcd8', 2),
    box(1, -190, 2, 190, '#a5aaa8'),
    oval(0, -192, 5, 5, '#e9bf62'),
    box(-9, -8, 18, 9, '#a39a8c', 2),
    ...(town ? [put(town.flag, 3, -186)] : []),
  ],
  // A matatu, which is never plain
  minibus: () => [
    box(-78, -74, 150, 62, '#7a3fa0', 12),
    fill('M52 -74Q78 -70 84 -40V-14H52z', '#7a3fa0'),
    box(-78, -40, 162, 9, '#f3c145'),
    box(-78, -30, 162, 5, '#3fb0a8'),
    box(-70, -68, 30, 24, GLASS, 4),
    box(-36, -68, 30, 24, GLASS, 4),
    box(-2, -68, 30, 24, GLASS, 4),
    fill('M34 -68H56Q68 -64 73 -44H34z', GLASS),
    box(-66, -82, 110, 8, '#d9dcd8', 3),
    box(-54, -96, 34, 15, '#c9784f', 3),
    box(-16, -92, 24, 11, '#5f8f45', 3),
    box(-78, -16, 164, 7, '#3a2a48', 3),
    oval(80, -26, 5, 5, '#ffe9ae'),
    ...wheel(-48),
    ...wheel(50),
  ],
  // A small boat drawn up on the quay
  boat: () => [
    box(-44, -6, 90, 8, '#000000', 4, 0.2),
    fill('M-54 -34Q0 -24 56 -38Q48 -4 24 -2H-28Q-48 -6 -54 -34z', '#2b6f9c'),
    fill('M-54 -34Q0 -24 56 -38L54 -30Q0 -16 -52 -27z', CREAM),
    fill('M-44 -32Q0 -24 46 -34Q0 -40 -44 -32z', '#7d5533'),
    line('M-20 -32L-34 -50M14 -33L34 -52', '#c58250', 4),
  ],
  trough: () => [
    box(-26, -16, 52, 16, '#8b9094', 3),
    box(-23, -18, 46, 7, '#9fc6cf', 3),
    box(-20, -2, 7, 5, '#6a6f73'),
    box(13, -2, 7, 5, '#6a6f73'),
  ],
}
