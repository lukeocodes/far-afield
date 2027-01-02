import type { AnimalSeed, TownSeed, Words } from '@far-afield/world-data/types'

const or = (words: string[]) =>
  new Intl.ListFormat('en-GB', { type: 'disjunction' }).format([...new Set(words)])

export type Say = ReturnType<typeof wordsFrom>

/** How to say the names of animals and places inside a sentence, from the words in the world data. */
export function wordsFrom({
  groups,
  animals,
  plurals,
  proper,
  the,
  homes,
  times,
  towns: kinds,
}: Words) {
  const names = new Set(proper)
  const definite = new Set(the)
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
    /** `in long grass or in trees, at night` */
    whereWords({ home, active }: Pick<AnimalSeed, 'home' | 'active'>): string {
      const places = or(home.map((each) => homes[each] ?? each))
      const always = active.includes('any') || active.length > 2
      const when = always ? [] : active.map((each) => times[each] ?? each)
      if (when.length > 1 && active.includes('dusk'))
        return `${places}, ${active.includes('night') ? 'at night, dawn or dusk' : 'by day, from dawn to dusk'}`
      return [places, or(when)].filter(Boolean).join(', ')
    },
    /** What some places are, for a heading: `City`, `Towns`, or `Cities and towns` */
    sortsOf(towns: Pick<TownSeed, 'kind'>[]): string {
      const names = kinds.flatMap(({ kind, several }) => {
        const many = towns.filter((town) => town.kind === kind).length
        return many ? [many > 1 || towns.length > many ? several : kind] : []
      })
      const all = new Intl.ListFormat('en-GB').format(names)
      return all.charAt(0).toUpperCase() + all.slice(1)
    },
    /** A place's name: `the Weald` */
    place: (name: string) => (definite.has(name) ? `the ${name}` : name.replace(/^The /, 'the ')),
  }
}
