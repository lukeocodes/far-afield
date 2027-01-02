import { at as chance, hashOf } from '@far-afield/world/random'
import type { AnimalSeed } from '@far-afield/world-data/types'
import { type Guide, whereIs } from './data.ts'
import { canDo, fitsSlot, type Items, itemFor } from './effects.ts'
import { livesOn } from './meet.ts'
import { isQuarry } from './nature.ts'
import { counts, type Facts, type News, pay, ruleFrom, type Save } from './save.ts'
import { isSong, type SpotKind } from './spots.ts'
import { type Way, waysFrom } from './ways.ts'

/**
 * Everybody's own line of quests. A quest, or a lead, is made up on the spot from where someone
 * is, what they carry and what they've photographed. There's never a delivery, and never ten of
 * anything: each step is somewhere to go or something to see once. When one ends they choose from
 * a few more, so no two lines go the same way, and any journey that costs money is already paid
 * for. New countries join in by themselves when they open.
 */

export type QuestStep = {
  /** `at place`, `sell`, or a photo rule like the ones for jobs */
  rule: string
  words: string
  /** Where to go for it */
  place: string
  /** The species that will be there for them */
  target?: string
  /** Something to own, which they're given for doing it */
  gives?: string
}
export type Quest = {
  id: string
  theme: string
  title: string
  story: string
  steps: QuestStep[]
  /** The step they're on */
  step: number
  pay: number
  /** Journeys it pays for: `from>to` */
  tickets: string[]
  passport?: boolean
}

type Draft = Pick<Quest, 'title' | 'story' | 'steps'> & { bonus: number }
export type Asking = {
  guide: Guide
  save: Save
  player: string
  /** The kinds of spot there are on a map */
  kindsOn: (place: string) => Set<SpotKind>
}
type Making = Asking & {
  ways: Map<string, Way>
  roll: (limit: number) => number
  pick: <T>(from: T[]) => T | undefined
}

/** How many leads they choose from */
export const CHOICE = 3
/** Finished quests before a lead can take them to another country */
const ABROAD_AFTER = 2

const nameOf = (guide: Guide, id: string) => guide.say.place(whereIs(guide, id)?.name ?? id)
const strength = (guide: Guide, kit: string[], kind: string) =>
  Math.max(
    0,
    ...kit.map((id) => (guide.kit.get(id)?.kind === kind ? (guide.kit.get(id)?.strength ?? 0) : 0)),
  )

/** Everything on a map that a quest could be about */
function livesIn({ guide, kindsOn }: Making, place: string): AnimalSeed[] {
  const where = whereIs(guide, place)
  if (!where) return []
  return livesOn(guide.animalsIn(guide.placeOf(place)), where, [...kindsOn(place)]).filter(
    (animal) => isQuarry(animal, guide.rarityOf),
  )
}

/** Everything on a map that they could find and photograph with what they have */
function within(
  making: Making,
  place: string,
  test: (animal: AnimalSeed) => boolean,
): AnimalSeed[] {
  const { guide, save } = making
  const { kit } = save
  const rod = strength(guide, kit, 'rod')
  return livesIn(making, place).filter((animal) => {
    const { seen, cm, fight } = animal
    if (seen === 'rod' ? fight > rod : cm < (canDo(guide.kit, kit, 'close-up') ? 2 : 28))
      return false
    if (seen === 'binoculars' && !canDo(guide.kit, kit, 'small-birds')) return false
    return test(animal)
  })
}

/** Every map they could get to, the fewest legs away first */
const nearest = ({ guide, ways }: Making, from: string): string[] => {
  const beside = new Set(guide.maps.get(from)?.nextTo.map(({ to }) => to))
  const far = (id: string) => (beside.has(id) ? 0 : (ways.get(id)?.legs.length ?? 99))
  return [...guide.maps.keys()]
    .filter((id) => !guide.seas.has(id) && guide.placeOf(id) === guide.placeOf(from))
    .sort((a, b) => far(a) - far(b))
}

const go = (place: string, words = ''): QuestStep => ({ rule: `at ${place}`, words, place })
const find = (animal: AnimalSeed, place: string, words = '', more = ''): QuestStep => ({
  rule: `photo id=${animal.id} at=${place}${more}`,
  words,
  place,
  target: animal.id,
})

/** What a quest says, with everything filled in. `roll` chooses its title, if there are several. */
function tell(
  guide: Guide,
  id: string,
  about: Record<string, string>,
  roll: (limit: number) => number = () => 0,
): { title: string; story: string; steps: string[]; bonus: number } {
  const { titles = [], story = '', steps = [], bonus = 0 } = guide.world.quests[id] ?? {}
  const fill = (text = '') =>
    text.replace(/\{([^}]+)\}/g, (whole, name: string) => {
      const said = about[name]
      if (said !== undefined) return said
      // At the start of a sentence
      const inside = about[name.charAt(0).toLowerCase() + name.slice(1)]
      return inside ? inside.charAt(0).toUpperCase() + inside.slice(1) : whole
    })
  const title = titles[titles.length > 1 ? roll(titles.length) : 0]
  return { title: fill(title), story: fill(story), steps: steps.map(fill), bonus }
}

const last = (name: string) => name.toLowerCase().split(/[ -]/).at(-1) ?? ''

type Theme = (making: Making, place: string) => Draft | undefined
const THEMES: Record<string, Theme> = {
  /** Somewhere after sunset, when different things are about */
  dark(making, place) {
    const { guide, save, pick, roll } = making
    const animal = pick(
      within(making, place, (each) => each.active.includes('night') && !save.best[each.id]),
    )
    if (!animal) return
    const { steps, ...told } = tell(
      guide,
      'dark',
      {
        place: nameOf(guide, place),
        animal: guide.say.aNamed(animal.name),
        size: guide.say.sizeWords(animal),
        where: guide.say.whereWords({ ...animal, active: [] }),
      },
      roll,
    )
    return {
      ...told,
      steps: [go(place, steps[0]), find(animal, place, steps[1], ' when=night')],
      bonus: told.bonus + guide.rarityOf(animal).questBonus,
    }
  },

  /** The hour either side of the sun */
  dawn(making, place) {
    const { guide, save, pick, roll } = making
    const animal = pick(
      within(making, place, (each) => {
        const { active } = each
        return (active.includes('dusk') || active.includes('any')) && !save.best[each.id]
      }),
    )
    if (!animal) return
    const about = { place: nameOf(guide, place), animal: guide.say.aNamed(animal.name) }
    const { steps, ...told } = tell(guide, 'dawn', about, roll)
    return {
      ...told,
      steps: [go(place, steps[0]), find(animal, place, steps[1], ' when=dusk')],
      bonus: told.bonus + guide.rarityOf(animal).questBonus,
    }
  },

  /** Something unusual, and only a description of it */
  rumour(making, place) {
    const { guide, save, pick, roll } = making
    const animal = pick(
      within(making, place, (each) => guide.rarityOf(each).rumoured && !save.best[each.id]),
    )
    if (!animal) return
    const { steps, ...told } = tell(
      guide,
      'rumour',
      {
        place: nameOf(guide, place),
        size: guide.say.sizeWords(animal),
        length: sizeOf(animal.cm),
        where: guide.say.whereWords(animal),
      },
      roll,
    )
    return {
      ...told,
      steps: [go(place, steps[0]), find(animal, place, steps[1])],
      bonus: told.bonus + guide.rarityOf(animal).questBonus,
    }
  },

  /** Two relatives that live apart */
  family(making, place) {
    const { guide, save, pick, ways } = making
    const near = within(making, place, () => true)
    const others = nearest(making, place).filter((id) => id !== place && ways.has(id))
    for (const id of others.slice(0, 5)) {
      const pairs = within(making, id, (each) => !save.best[each.id]).flatMap((b) =>
        near
          .filter((a) => a.id !== b.id && a.group === b.group && last(a.name) === last(b.name))
          .map((a) => [a, b] as const),
      )
      const pair = pick(pairs)
      if (!pair) continue
      const [a, b] = pair
      const { steps, ...told } = tell(guide, 'family', {
        name: guide.say.plain(a.name),
        animal: guide.say.aNamed(a.name),
        'other name': guide.say.plain(b.name),
        'other animal': guide.say.aNamed(b.name),
        relatives: guide.say.many(last(a.name)),
      })
      return { ...told, steps: [find(a, place, steps[0]), find(b, id, steps[1])] }
    }
    return
  },

  /** One they've met, done properly this time */
  portrait(making, place) {
    const { guide, save, pick } = making
    const longer = canDo(guide.kit, save.kit, 'far-off')
    const animal = pick(
      within(making, place, ({ id, cm }) => {
        const stars = save.best[id]?.stars ?? 3
        return stars < 2 || (stars < 3 && (longer || cm > 70))
      }),
    )
    if (!animal) return
    const stars = (save.best[animal.id]?.stars ?? 1) + 1
    const { steps, ...told } = tell(guide, 'portrait', {
      place: nameOf(guide, place),
      animal: guide.say.aNamed(animal.name),
      stars: stars === 2 ? 'one star' : 'two stars',
      'more stars': stars === 2 ? 'two stars' : 'three stars',
    })
    return { ...told, steps: [find(animal, place, steps[0], ` stars=${stars}`)] }
  },

  /** A map they've never set foot on */
  ground(making, place) {
    const { guide, save, pick, roll } = making
    if (save.maps.includes(place)) return
    const fresh = within(making, place, ({ id }) => !save.best[id])
    if (fresh.length < 8) return
    const animal = pick(fresh)
    if (!animal) return
    const { steps, ...told } = tell(
      guide,
      'ground',
      {
        place: nameOf(guide, place),
        animal: guide.say.aNamed(animal.name),
        count: String(fresh.length),
        where: guide.say.whereWords(animal),
      },
      roll,
    )
    return {
      ...told,
      steps: [
        go(place, steps[0]),
        { rule: `photo new=1 at=${place}`, words: steps[1] ?? '', place },
        find(animal, place, steps[2]),
      ],
    }
  },

  /** On foot from one map to the next, to see what changes */
  trail(making, place) {
    const { guide, save, pick } = making
    const next = guide.maps
      .get(place)
      ?.nextTo.map(({ to }) => to)
      .filter((id) => guide.maps.has(id))
    const to = pick(next ?? [])
    if (!to) return
    const a = pick(within(making, place, ({ id }) => !save.best[id]))
    const b = pick(within(making, to, ({ id }) => id !== a?.id && !save.best[id]))
    if (!a || !b) return
    const { steps, ...told } = tell(guide, 'trail', {
      place: nameOf(guide, place),
      animal: guide.say.aNamed(a.name),
      'other place': nameOf(guide, to),
      'other animal': guide.say.aNamed(b.name),
      where: guide.say.whereWords(b),
    })
    return {
      ...told,
      steps: [
        go(place, steps[0]),
        find(a, place, steps[1]),
        go(to, steps[2]),
        find(b, to, steps[3]),
      ],
    }
  },

  /** Birds, for anyone with binoculars */
  wings(making, place) {
    const { guide, save, pick, roll } = making
    if (!canDo(guide.kit, save.kit, 'small-birds')) return
    const animal = pick(
      within(making, place, ({ id, seen }) => seen === 'binoculars' && !save.best[id]),
    )
    if (!animal) return
    const about = { place: nameOf(guide, place), animal: guide.say.aNamed(animal.name) }
    const { steps, ...told } = tell(guide, 'wings', about, roll)
    return {
      ...told,
      steps: [go(place, steps[0]), find(animal, place, steps[1])],
      bonus: told.bonus + guide.rarityOf(animal).questBonus,
    }
  },

  /** Something under the water, for anyone with a rod */
  line(making, place) {
    const { guide, save, pick, roll } = making
    if (!strength(guide, save.kit, 'rod')) return
    const animal = pick(within(making, place, ({ id, seen }) => seen === 'rod' && !save.best[id]))
    if (!animal) return
    const { steps, ...told } = tell(
      guide,
      'line',
      {
        place: nameOf(guide, place),
        animal: guide.say.aNamed(animal.name),
        name: guide.say.plain(animal.name),
        kind: last(animal.name),
        where: guide.say.whereWords(animal),
      },
      roll,
    )
    return {
      ...told,
      steps: [go(place, steps[0]), find(animal, place, steps[1])],
      bonus: told.bonus + guide.rarityOf(animal).questBonus,
    }
  },

  /** Out to sea, in a boat that's paid for */
  sea(making, place) {
    const { guide, save, pick, ways } = making
    const towns = guide.world.towns.filter(({ map, id }) => map === place && ways.has(id))
    const seas = towns.flatMap(({ id }) => guide.seasFrom(id))
    const sea = pick(seas.filter(({ reach }) => reach === 'inshore' || save.maps.length > 8))
    if (!sea) return
    const animal = pick(within(making, sea.id, ({ id, seen }) => seen === 'boat' && !save.best[id]))
    if (!animal) return
    const { steps, ...told } = tell(guide, 'sea', {
      sea: nameOf(guide, sea.id),
      town: nameOf(guide, sea.town),
      animal: guide.say.aNamed(animal.name),
    })
    return {
      ...told,
      steps: [go(sea.id, steps[0]), find(animal, sea.id, steps[1])],
      bonus: told.bonus + guide.rarityOf(animal).questBonus,
    }
  },

  /** The same kind of animal, a world away */
  abroad(making, place) {
    const { guide, save, pick, roll } = making
    const met = new Map(
      Object.keys(save.best).flatMap((id) => {
        const animal = guide.animals.get(id)
        return animal ? [[`${animal.group} ${last(animal.name)}`, animal] as const] : []
      }),
    )
    const all = within(making, place, ({ id }) => !save.best[id])
    const kin = pick(all.filter(({ name, group }) => met.has(`${group} ${last(name)}`)))
    const animal = kin ?? pick(all)
    if (!animal) return
    const home = met.get(`${animal.group} ${last(animal.name)}`)
    const country = guide.world.places.find(({ id }) => id === guide.placeOf(place))?.name ?? ''
    const { steps, ...told } = tell(
      guide,
      kin ? 'abroad-relative' : 'abroad',
      {
        place: nameOf(guide, place),
        country: guide.say.place(country),
        animal: guide.say.aNamed(animal.name),
        name: guide.say.plain(animal.name),
        kind: last(animal.name),
        relative: guide.say.aNamed(home?.name ?? ''),
        where: guide.say.whereWords(animal),
      },
      roll,
    )
    return {
      ...told,
      steps: [go(place, steps[0]), find(animal, place, steps[1])],
    }
  },
}

const sizeOf = (cm: number) =>
  cm < 100 ? `${Math.round(cm)} cm` : `${(Math.round(cm / 10) / 10).toLocaleString('en-GB')} m`

/** The first thing anyone does, wherever they start */
export function opening({ guide, save }: Asking): Quest {
  const town = guide.towns.get(save.place) ?? guide.towns.get(save.home)
  const map = town?.map ?? save.place
  const place = town?.id ?? map
  const { steps, title, story } = tell(guide, 'opening', {
    town: nameOf(guide, place),
    kind: town?.kind ?? 'town',
    place: nameOf(guide, map),
  })
  return {
    id: 'opening',
    theme: 'opening',
    title,
    story,
    steps: [
      { rule: 'photo', words: steps[0] ?? '', place },
      { rule: 'sell', words: steps[1] ?? '', place },
      go(map, steps[2]),
      { rule: `photo new=1 at=${map}`, words: steps[3] ?? '', place: map },
    ],
    step: 0,
    pay: guide.world.rewards['first-quest'],
    tickets: [],
  }
}

/** The simplest rod there is */
const firstRod = (items: Items) =>
  [...items.values()]
    .filter(({ kind }) => kind === 'rod')
    .sort((a, b) => a.strength - b.strength)[0]

/**
 * What opens next for someone. Birds come first, with binoculars, and then fishing, with a rod.
 * Neither's for sale, so this is how everybody gets them.
 */
const openerFor = ({ guide, save }: Asking): 'birds' | 'fishing' | undefined =>
  !canDo(guide.kit, save.kit, 'small-birds')
    ? 'birds'
    : !strength(guide, save.kit, 'rod')
      ? 'fishing'
      : undefined

/** The quest that opens birds or fishing, in the nearest town that has them */
function opener(making: Making, theme: 'birds' | 'fishing'): Draft | undefined {
  const { guide, save, ways, pick } = making
  const gift = theme === 'birds' ? itemFor(guide.kit, 'small-birds') : firstRod(guide.kit)
  if (!gift) return
  const given = { ...making, save: { ...save, kit: [...save.kit, gift.id] } }
  const here = guide.placeOf(save.place)
  const towns = [...guide.towns.keys()]
    .filter((id) => guide.placeOf(id) === here && ways.get(id)?.price === 0)
    .sort((a, b) => (ways.get(a)?.legs.length ?? 0) - (ways.get(b)?.legs.length ?? 0))
  for (const place of towns) {
    // However small it is, because it's as close as the nearest tree
    const birds = livesIn(given, place).filter(({ seen }) => seen === 'binoculars')
    const fresh = birds.filter(({ id }) => !save.best[id])
    const bird = pick(fresh.length ? fresh : birds)
    if (!bird) continue
    const about = {
      town: nameOf(guide, place),
      place: nameOf(guide, place),
      bird: guide.say.aNamed(bird.name),
    }
    if (theme === 'birds') {
      const { steps, ...told } = tell(guide, theme, { ...about, animal: about.bird })
      return {
        ...told,
        steps: [
          go(place, steps[0]),
          { rule: `photo at=${place}`, words: steps[1] ?? '', place, gives: gift.id },
          find(bird, place, steps[2]),
        ],
      }
    }
    const fish = pick(within(given, place, ({ seen }) => seen === 'rod'))
    if (!fish) continue
    const { steps, ...told } = tell(guide, theme, {
      ...about,
      animal: guide.say.aNamed(fish.name),
    })
    return {
      ...told,
      steps: [
        go(place, steps[0]),
        { ...find(bird, place, steps[1]), gives: gift.id },
        find(fish, place, steps[2]),
      ],
    }
  }
  return
}

/** Whether someone's leads leave out the one that opens birds or fishing for them */
export function lacksOpener(asking: Asking): boolean {
  const theme = openerFor(asking)
  const { offers } = asking.save.quest
  return !!theme && !!offers.length && !offers.some((each) => each.theme === theme)
}

/** A few leads to choose from: one close by, one further off, and one a long way away. */
export function leadsFor(asking: Asking): Quest[] {
  const { guide, save, player } = asking
  const { done, tries, log } = save.quest
  const seed = hashOf(`quest:${player}:${save.began}:${done}:${tries}`)
  let n = 0
  const roll = (limit: number) => chance(seed, n++, 3) % limit
  const making: Making = {
    ...asking,
    ways: waysFrom(guide, save.place, save),
    roll,
    pick: (from) => from[roll(Math.max(1, from.length))],
  }
  const here = guide.placeOf(save.place)
  const seen = new Set(log.map(({ place }) => place))
  const maps = [...guide.maps.keys()].filter((id) => !guide.seas.has(id) && making.ways.has(id))
  // Where they've been matters: places that are new to them come up more often
  const shuffled = maps
    .map((id) => ({
      id,
      order: roll(1000) + (save.maps.includes(id) ? 500 : 0) + (seen.has(id) ? 700 : 0),
      way: making.ways.get(id) as Way,
      home: guide.placeOf(id) === here,
    }))
    .sort((a, b) => a.order - b.order)
  const close = shuffled.filter(({ home, way }) => home && !way.price && way.legs.length < 3)
  const far = shuffled.filter(({ home, way }) => home && (way.price || way.legs.length > 1))
  const abroad = shuffled.filter(({ home }) => !home)
  const offers: Quest[] = []
  const lately = log.slice(-3).map(({ theme }) => theme)
  const add = (places: typeof shuffled, only?: string) => {
    const used = offers.flatMap(({ steps }) => steps.map(({ place }) => place))
    const themes = only
      ? [only]
      : Object.keys(THEMES)
          .filter((theme) => theme !== 'abroad' && !offers.some((each) => each.theme === theme))
          .map((theme) => ({ theme, order: roll(1000) + (lately.includes(theme) ? 1000 : 0) }))
          .sort((a, b) => a.order - b.order)
          .map(({ theme }) => theme)
    for (const theme of themes)
      for (const { id } of places.filter((each) => !used.includes(each.id)).slice(0, 6)) {
        const draft = THEMES[theme]?.(making, id)
        if (!draft) continue
        offers.push(finish(making, theme, draft, `${seed.toString(36)}${offers.length}`))
        return
      }
  }
  const opens = openerFor(asking)
  const first = opens && opener(making, opens)
  if (opens && first) offers.push(finish(making, opens, first, `${seed.toString(36)}0`))
  else add(close)
  add(far.length ? far : close)
  if (done >= ABROAD_AFTER && abroad.length) add(abroad, 'abroad')
  while (offers.length < CHOICE) {
    const before = offers.length
    add(shuffled.filter(({ home }) => home))
    if (offers.length === before) break
  }
  return offers
}

/** Work out what it pays, and which journeys it covers. */
function finish({ guide, save, ways }: Making, theme: string, draft: Draft, id: string): Quest {
  const tickets = new Set<string>()
  let longest = 0
  for (const { place } of draft.steps) {
    const legs = ways.get(place)?.legs ?? []
    longest = Math.max(longest, legs.length)
    let from = save.place
    for (const { to, by, price } of legs) {
      if (price) tickets.add(`${from}>${to}`)
      if (price && by !== 'boat') tickets.add(`${to}>${from}`)
      from = to
    }
  }
  const { bonus, ...rest } = draft
  const { rewards } = guide.world
  const passport = draft.steps.some(
    ({ place }) => guide.placeOf(place) !== guide.placeOf(save.place),
  )
  return {
    id,
    theme,
    ...rest,
    step: 0,
    pay:
      rewards.quest +
      rewards['quest-step'] * draft.steps.length +
      rewards['quest-leg'] * Math.min(6, longest) +
      bonus,
    tickets: [...tickets],
    ...(passport && !canDo(guide.kit, save.kit, 'abroad') ? { passport } : {}),
  }
}

/** Whether everything that's left of a quest can still be done, now that maps and animals may have changed */
export function canFinish({ guide, kindsOn }: Asking, { steps, step }: Quest): boolean {
  return steps.slice(step).every(({ place, target }) => {
    const where = whereIs(guide, place)
    if (!where || !target) return !!where
    return livesOn(guide.animalsIn(guide.placeOf(place)), where, [...kindsOn(place)]).some(
      (animal) => animal.id === target && isQuarry(animal, guide.rarityOf),
    )
  })
}

/** Follow one of the leads. */
export function follow(save: Save, id: string, items: Items): boolean {
  const { quest } = save
  const chosen = quest.offers.find((each) => each.id === id)
  if (!chosen || quest.now) return false
  quest.now = chosen
  quest.offers = []
  // Tickets they haven't used yet, such as the way home, are still good
  quest.tickets = [...new Set([...quest.tickets, ...chosen.tickets])].slice(-12)
  const passport = itemFor(items, 'abroad')
  if (chosen.passport && passport && !canDo(items, save.kit, 'abroad')) save.kit.push(passport.id)
  return true
}

/** Put something in their kit, and in a slot if there's one free. Says whether it was new to them */
function give({ guide, save }: Asking, id: string): boolean {
  const item = guide.kit.get(id)
  if (!item || save.kit.includes(id)) return false
  save.kit.push(id)
  const free = save.slots.indexOf('')
  if (fitsSlot(item) && free >= 0) save.slots[free] = id
  return true
}

export type Happened = { sold?: true; photo?: Facts }

/** See whether what just happened finishes a step, or the whole quest. */
export function advance(asking: Asking, { sold, photo }: Happened, now: number): News[] {
  const { save } = asking
  const { quest } = save
  const { now: lead } = quest
  if (!lead) return []
  // One photo or one sale is worth one step
  let left = true
  const before = lead.step
  let gift: string | undefined
  for (let step = lead.steps[lead.step]; step; step = lead.steps[lead.step]) {
    const rule = ruleFrom(step.rule)
    if (rule.what === 'at') {
      if (save.place !== rule.of[0]) break
    } else {
      const fits = rule.what === 'sell' ? sold : photo && counts(rule, photo)
      if (!fits || !left) break
      left = false
    }
    lead.step++
    if (step.gives && give(asking, step.gives)) gift = step.gives
  }
  if (lead.step === before) return []
  if (lead.step < lead.steps.length)
    return [
      {
        kind: 'step',
        id: lead.steps[lead.step]?.words ?? '',
        pay: 0,
        ...(gift ? { gift } : {}),
      },
    ]
  pay(save, lead.pay)
  quest.now = undefined
  quest.done++
  quest.tries = 0
  // The way home stays paid for, so nobody is stuck abroad
  quest.log.push({
    title: lead.title,
    theme: lead.theme,
    place: lead.steps.at(-1)?.place ?? save.place,
    at: now,
  })
  quest.log.splice(0, quest.log.length - 60)
  quest.offers = leadsFor(asking)
  return [{ kind: 'quest', id: lead.title, pay: lead.pay }]
}

/** The spot where a lead's animal waits for them, if they're on the right map for it. */
export function lureOf(
  guide: Guide,
  { quest, place }: Pick<Save, 'quest' | 'place'>,
  spots: { i: number; kind: SpotKind }[],
): { spot: number; animal: AnimalSeed } | undefined {
  const step = quest.now?.steps[quest.now.step]
  if (!step?.target || step.place !== place) return
  const animal = guide.animalsIn(guide.placeOf(place)).find(({ id }) => id === step.target)
  if (!animal) return
  const home = spots.filter(
    ({ kind }) => animal.home.includes(kind) && isSong(kind) === (animal.seen === 'binoculars'),
  )
  const spot = home[hashOf(`${quest.now?.id}:${quest.now?.step}`) % Math.max(1, home.length)]
  return spot && { spot: spot.i, animal }
}
