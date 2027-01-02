import { blocked, type Land, TILE } from '@far-afield/world/land'
import { isOver } from './cover.ts'
import { canReach } from './spots.ts'

/**
 * Where someone stands when they begin in a town: in front of its landmark, or as near as there's
 * room, with nothing over them or close in front.
 */
export function beginsAt(land: Land): { x: number; y: number } {
  const famous = land.things.find(({ landmark }) => landmark)
  if (!famous) return { ...land.start }
  const isClear = (x: number, y: number) =>
    !blocked(land, x, y) &&
    land.things.every(
      (each) =>
        !isOver(each, { x, y }) && (Math.abs(each.x - x) > 60 || Math.abs(each.y - 20 - y) > 40),
    )
  const near: { x: number; y: number; far: number }[] = []
  const aim = { x: famous.x, y: famous.y + 30 }
  for (let down = -1; down <= 6; down++)
    for (let along = -14; along <= 14; along++) {
      const [x, y] = [Math.round(aim.x + (along * TILE) / 2), Math.round(aim.y + (down * TILE) / 2)]
      near.push({ x, y, far: Math.hypot(x - aim.x, (y - aim.y) * 1.5) })
    }
  near.sort((a, b) => a.far - b.far)
  const best = near.find(({ x, y }) => isClear(x, y) && canReach(land, x, y))
  return best ? { x: best.x, y: best.y } : { ...land.start }
}
