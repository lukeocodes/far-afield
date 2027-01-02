import type { WorldFile } from '@far-afield/world-data/types'
import { painted } from './built.ts'
import { type Mark, shade } from './pen.ts'
import type { Looks } from './person.ts'

/** Pictures of everything someone can carry or wear. Each fits a square 64 across. */

export function kitPicture({ kit, pictures }: Pick<WorldFile, 'kit' | 'pictures'>, id: string) {
  const { picture = '' } = kit.find((each) => each.id === id) ?? {}
  return painted(pictures[picture] ?? [], {})
}

/** A hat, a coat or a pair of boots, in the colour they've chosen for it */
export function wearPicture(
  { people, pictures, dyes }: Pick<WorldFile, 'people' | 'pictures' | 'dyes'>,
  part: string,
  looks: Looks,
): Mark[] {
  const { dye = '', options = [] } = people[part] ?? {}
  const shown = options.find(({ id }) => id === looks[part])
  const marks = pictures[shown?.picture ?? ''] ?? []
  const cloths = people[dye]?.options ?? []
  const cloth = cloths.find(({ id }) => id === looks[dye]) ?? cloths[0]
  const colour = shown?.own ?? cloth?.colour ?? '#888888'
  const colours = Object.fromEntries(
    Object.entries(dyes).map(([name, by]) => [name, shade(colour, -by)]),
  )
  // Patches take turns
  const patches = shown?.patches?.colours ?? []
  for (const mark of marks)
    for (const i of ('body' in mark && mark.over?.keys()) || [])
      colours[`patch-${i + 1}`] = patches[i % patches.length] ?? colour
  return painted(marks, colours)
}
