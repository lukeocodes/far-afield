import type { Looks } from '@far-afield/drawing/person'
import type { KitSeed, People } from '@far-afield/world-data/types'
import type { Save } from './save.ts'

/**
 * Clothes are things to own. People choose their body when they start, and never again, but they
 * can change into any clothes they have. An outfit is one thing to buy, with several pieces that
 * can each be worn with anything else.
 */

export type Piece = {
  part: string
  /** What it is, and its colour if it comes in several */
  looks: Looks
  name: string
}

/** Whether they have this on */
export const isOn = (piece: Piece, looks: Looks) =>
  Object.entries(piece.looks).every(([part, id]) => looks[part] === id)

const keyOf = ({ looks }: Piece) => Object.entries(looks).join()

/** The outfits that someone can start in */
export const startersIn = (items: Iterable<KitSeed>) =>
  [...items].filter(({ shop }) => shop === 'start')

export type Wardrobe = ReturnType<typeof wardrobeOf>

/** All there is to wear, and ways to put it on */
export function wardrobeOf(people: People, items: Map<string, KitSeed>) {
  const isClothes = (part: string) => people[part]?.kind === 'clothes'
  const optionOf = (part: string, id = '') => people[part]?.options.find((each) => each.id === id)
  const dyes = new Set(Object.entries(people).map(([part, { dye }]) => dye !== part && dye))
  /** Everywhere clothes go. The rest are only what colour those are */
  const worn = Object.keys(people).filter((part) => isClothes(part) && !dyes.has(part))

  /** What's worn on each part of the body, in order. */
  function piecesIn(looks: Looks, name = ''): Piece[] {
    const pieces = worn.flatMap((part): Piece[] => {
      const option = optionOf(part, looks[part])
      if (!option || option.id === 'none') return []
      const { dye } = people[part] ?? {}
      const shade = option.own || !dye ? undefined : optionOf(dye, looks[dye])
      // A top is only a colour, so it goes by the name of its part
      const plain = dye === part ? (people[part]?.name ?? '') : option.name
      return [
        {
          part,
          looks: { [part]: option.id, ...(dye && shade ? { [dye]: shade.id } : {}) },
          name: shade ? `${shade.name} ${plain.toLowerCase()}` : plain,
        },
      ]
    })
    // Something bought by itself goes by its name in the shop
    return name && pieces.length === 1 ? pieces.map((piece) => ({ ...piece, name })) : pieces
  }

  /** All the clothes they have, each piece once. */
  function piecesOf({ kit, clothes }: Pick<Save, 'kit' | 'clothes'>): Piece[] {
    const all = [
      ...kit.flatMap((id) => {
        const item = items.get(id)
        return item?.kind === 'wear' ? piecesIn(item.wear, item.name) : []
      }),
      ...piecesIn(clothes),
    ]
    return [...new Map(all.toReversed().map((each) => [keyOf(each), each])).values()].sort(
      (a, b) => worn.indexOf(a.part) - worn.indexOf(b.part),
    )
  }

  /**
   * Only choices that exist, and clothes that they have. It's the first of each for anything
   * missing, apart from clothes that people can do without.
   */
  function looksFrom(value: unknown, pieces: Piece[]): Looks {
    const asked = Object.fromEntries(
      Object.entries(value && typeof value === 'object' ? value : {}).map(([part, id]) => [
        part,
        String(id),
      ]),
    )
    const looks = Object.fromEntries(
      Object.entries(people).map(([part, { options, many }]) => {
        const chosen = (asked[part] ?? '').split(' ')
        const some = options.filter(({ id }) => chosen.includes(id)).map(({ id }) => id)
        return [part, many ? some.join(' ') : (some[0] ?? options[0]?.id ?? '')]
      }),
    )
    for (const part of worn) {
      const own = pieces.filter((each) => each.part === part)
      const needed = !canGoWithout(part)
      const on = own.find((each) => isOn(each, asked)) ?? (needed ? own[0] : undefined)
      Object.assign(looks, on?.looks ?? (needed ? {} : { [part]: 'none' }))
    }
    return looks
  }

  /** Whether someone can have nothing there */
  const canGoWithout = (part: string) => optionOf(part, 'none') !== undefined

  return {
    piecesIn,
    piecesOf,
    looksFrom,
    canGoWithout,

    /** Whether they have every piece of something already, whichever way they came by it */
    hasAll(pieces: Piece[], item: KitSeed) {
      const own = new Set(pieces.map(keyOf))
      return piecesIn(item.wear).every((each) => own.has(keyOf(each)))
    },

    /** How many pieces are theirs to keep. What could still go back to the shop doesn't count. */
    countClothes: ({ kit, clothes, receipt }: Pick<Save, 'kit' | 'clothes' | 'receipt'>) =>
      piecesOf({ kit: kit.filter((id) => !receipt.includes(id)), clothes }).length,

    /** Change their clothes, and nothing else about them. */
    dressed(looks: Looks, value: unknown, pieces: Piece[]): Looks {
      const asked = (value && typeof value === 'object' ? value : {}) as Looks
      const body = Object.entries(looks).filter(([part]) => !isClothes(part))
      return looksFrom({ ...looks, ...asked, ...Object.fromEntries(body) }, pieces)
    },

    /** What someone had on before clothes were things to own, which is theirs to keep. */
    clothesBefore(looks: Looks): Looks {
      const clothes = Object.fromEntries(Object.entries(looks).filter(([part]) => isClothes(part)))
      // These two came from a shop, so they're in their kit. They'd have had other shoes as well
      if (clothes.coat === 'camouflage-jacket') clothes.coat = 'none'
      if (clothes.feet === 'quiet-boots') clothes.feet = 'walking-boots'
      return clothes
    },
  }
}
