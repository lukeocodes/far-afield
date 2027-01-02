import type { Land, Thing } from '@far-afield/world/land'
import type { Building, StreetThing } from '@far-afield/world-data/types'
import { building, painted, put } from './built.ts'
import { fence, houseIn, localTo } from './local.ts'
import type { Mark } from './pen.ts'

/** Drawings of a town. Everything stands on 0, and it's centred on 0 too. What they're of is world data. */

type Landmark = NonNullable<Thing['landmark']>
/** A landmark, centred like everything else */
export const drawLandmark = ({ wide, marks }: Landmark): Mark[] => [put(marks, -wide / 2, 0)]
/** How far a landmark reaches from its foot: left, up, right and down */
export const landmarkReach = ({ wide, high }: Landmark): [number, number, number, number] => {
  const half = wide / 2 + 16
  return [half, high + 20, half, 10]
}

type Look = Land['looks']
function drawBuilding(built: Building, look: number, town: Look): Mark[] {
  const local = town && !built.plain ? localTo(town) : undefined
  const colours = built.looks[look % built.looks.length] ?? {}
  const [wall = colours.wall, shade = colours.shade] = (built.home && local?.home) || []
  return building({
    local,
    w: built.wide,
    h: built.high,
    rd: built.roof,
    wall: wall ?? '',
    shade: shade ?? '',
    flat: built.flat,
    roof: [colours.roof ?? '', colours['roof-shade'] ?? ''],
    sign: built.sign,
    front: painted(built.marks, colours),
  })
}
function drawPiece({ marks, looks, flag, words }: StreetThing, look: number, town: Look): Mark[] {
  return [
    ...painted(marks, looks[look % Math.max(1, looks.length)] ?? {}),
    ...(town && flag ? [put(town.flag, ...flag)] : []),
    ...(words ? [words] : []),
  ]
}

type InTown = Pick<Thing, 'kind' | 'building' | 'piece'>
/** Something in a town that looks like this. Without `town` it's as they all were at first */
export function townThing(
  { kind, look, building: built, piece }: InTown & Pick<Thing, 'look'>,
  town?: Look,
): Mark[] | undefined {
  if (built) {
    // Houses nobody can go into are the town's own
    const marks = kind === 'house' && town ? houseIn(town, look) : drawBuilding(built, look, town)
    return [put(marks, -built.wide / 2, 0)]
  }
  if (piece) return drawPiece(piece, look, town)
  // Towns had no fields at first
  return kind === 'fence' && town ? fence(look, town.fence) : undefined
}

/** How far something in a town reaches from its foot: left, up, right and down */
export function townReach({
  kind,
  building: built,
  piece,
}: InTown): StreetThing['reach'] | undefined {
  if (built) {
    const half = built.wide / 2 + 16
    return [half, built.reach, half, 10]
  }
  // A fence is as long as its longest length, whichever way it goes
  return piece?.reach ?? (kind === 'fence' ? [70, 176, 70, 6] : undefined)
}
