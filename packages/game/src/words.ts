import type { AnimalSeed, TownSeed, Words } from '@far-afield/world-data/types'

/** Where to look for each kind of animal */
export const HOMES: Record<string, string> = {
  grass: 'in long grass',
  open: 'on open ground',
  water: 'at the water’s edge',
  tree: 'in trees',
  flowers: 'among flowers',
  song: 'in treetops, with binoculars',
  shore: 'on the shore, with binoculars',
  river: 'in rivers and lakes, with a rod',
  surf: 'off the beach, with a rod',
  inshore: 'at sea near port',
  offshore: 'in the open sea',
  town: 'in the streets',
  pen: 'in fields at the edge of towns',
  pet: 'in the streets',
}
export const TIMES: Record<string, string> = {
  day: 'by day',
  night: 'at night',
  dusk: 'at dawn or dusk',
}

const SORTS: [TownSeed['kind'], string][] = [
  ['city', 'cities'],
  ['town', 'towns'],
  ['village', 'villages'],
  ['camp', 'camps'],
]
/** What some places are, for a heading: `City`, `Towns`, or `Cities and towns` */
export function sortsOf(towns: Pick<TownSeed, 'kind'>[]): string {
  const names = SORTS.flatMap(([kind, several]) => {
    const many = towns.filter((town) => town.kind === kind).length
    return many ? [many > 1 || towns.length > many ? several : kind] : []
  })
  const all = new Intl.ListFormat('en-GB').format(names)
  return all.charAt(0).toUpperCase() + all.slice(1)
}

const or = (words: string[]) =>
  new Intl.ListFormat('en-GB', { type: 'disjunction' }).format([...new Set(words)])

/** `in long grass or in trees, at night` */
export function whereWords({ home, active }: AnimalSeed): string {
  const always = active.includes('any') || active.length > 2
  const times = always ? [] : active.map((each) => TIMES[each] ?? each)
  if (times.length > 1 && active.includes('dusk'))
    return `${or(home.map((each) => HOMES[each] ?? each))}, ${active.includes('night') ? 'at night, dawn or dusk' : 'by day, from dawn to dusk'}`
  return [or(home.map((each) => HOMES[each] ?? each)), or(times)].filter(Boolean).join(', ')
}

export type Say = ReturnType<typeof wordsFrom>

/** How to say animals' names inside a sentence, from the words in the world data. */
export function wordsFrom({ groups, animals, plurals, proper }: Words) {
  const names = new Set(proper)
  /** `red fox`, but `European hedgehog` and `Grevy’s zebra` */
  const plain = (name: string) => {
    const [first = ''] = name.split(' ')
    return names.has(first) || /’s?$/.test(first)
      ? name
      : name.charAt(0).toLowerCase() + name.slice(1)
  }
  /** `a red fox`, `an otter`, `a European hedgehog` */
  const aNamed = (name: string) =>
    `${/^[aeio]|^u(?!ni)/i.test(name) && !/^eu/i.test(name) ? 'an' : 'a'} ${plain(name)}`

  /** `foxes`, `geese`, `deer`, `Canada geese` */
  function many(kind: string): string {
    // The longest that it ends with: `wild boar`, then `boar`
    for (let at = 0; ; at++) {
      const plural = plurals[kind.slice(at).toLowerCase()]
      if (plural) return kind.slice(0, at) + plural
      const next = kind.slice(at).search(/[ -]/)
      if (next < 0) break
      at += next
    }
    if (/[^aeiou]y$/.test(kind)) return kind.replace(/y$/, 'ies')
    return `${kind}${/(s|x|sh|ch)$/.test(kind) ? 'es' : 's'}`
  }

  return {
    plain,
    aNamed,
    many,
    /** What to call one of them: `Highland cow` */
    oneOf: ({ id, name }: Pick<AnimalSeed, 'id' | 'name'>) => animals[id]?.one ?? name,
    /** What to call several of them: `pride` */
    together: ({ id, group }: Pick<AnimalSeed, 'id' | 'group'>) =>
      animals[id]?.together ?? groups[group]?.together ?? 'group',
    /** What kind of thing it is, for a hint that gives nothing away */
    sizeWords({ cm, group }: Pick<AnimalSeed, 'cm' | 'group'>): string {
      const size = cm < 8 ? 'tiny' : cm < 40 ? 'small' : cm < 130 ? 'good-sized' : 'big'
      const feels = groups[group]?.feels
      return feels ? `${size} and ${feels}` : size
    },
  }
}

/** A place's name inside a sentence: `the Weald` */
export const placeName = (name: string) =>
  /Pennines|District|Cotswolds|New Forest|Coast|Mournes|Lakes|Hebrides|Caledonian|Highlands|North East|Cairngorms|Mountains|Mau Forest|Mara$|Estuary|Firth|Sea$|Bristol Channel|Sounds|Frontier|Reefs|Bank$|Ocean$|Uplands|Lowlands|Downs$|Dales$|Moors$|Broads$|Levels$|Heaths$|Sperrins|Flow Country|^(Vale|Forest|Isle) of/.test(
    name,
  )
    ? `the ${name}`
    : name.replace(/^The /, 'the ')
