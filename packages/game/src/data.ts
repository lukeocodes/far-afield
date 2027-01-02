import { grow, type Land } from '@far-afield/world/land'
import { growSea } from '@far-afield/world/sea'
import { growTown } from '@far-afield/world/town'
import type {
  AnimalSeed,
  GameData,
  Landscape,
  MapSeed,
  PlantSeed,
  RouteSeed,
  SeaSeed,
  Stop,
  Travel,
  WorldFile,
} from '@far-afield/world-data/types'
import { wardrobeOf } from './clothes.ts'
import type { Items } from './effects.ts'
import { wordsFrom } from './words.ts'

export type Guide = ReturnType<typeof guideTo>
export type RarityOf = Guide['rarityOf']

/** The seeds, arranged for looking things up. */
export function guideTo({ world, places }: GameData) {
  const held = new Map<string, GameData['places'][string]>()
  const maps = new Map<string, MapSeed>()
  const before = new Map<string, MapSeed>()
  const towns = new Map(world.towns.map((town) => [town.id, town]))
  const seas = new Map(world.seas.map((sea) => [sea.id, sea]))
  for (const sea of world.seas) maps.set(sea.id, seaMap(sea))
  const kit: Items = new Map(
    world.kit.map((item) => [
      item.id,
      {
        ...item,
        does: world.kitEffects.filter((each) => each.kit === item.id).map(({ effect }) => effect),
      },
    ]),
  )
  const kitAtStart = world.startKit.flatMap((id) => kit.get(id) ?? [])
  const animals = new Map<string, AnimalSeed>()
  let over = new Map<string, number>()
  function add(id: string, place: GameData['places'][string]) {
    held.set(id, place)
    for (const map of place.maps) maps.set(map.id, map)
    for (const map of place.before ?? []) before.set(`${map.id}@${map.edition ?? 1}`, map)
    for (const animal of place.animals) if (!animals.has(animal.id)) animals.set(animal.id, animal)
    over = shores(maps)
  }
  for (const [id, place] of Object.entries(places)) add(id, place)
  const say = wordsFrom(world.words)
  const rarities = new Map(world.rarities.map((each) => [each.id, each]))

  return {
    world,
    /** Put in the rest of a country, in place of the glimpse of it */
    add,
    maps,
    /** A map as it was in another edition, if it's been redrawn since */
    mapBefore: (id: string, edition: number) =>
      (maps.get(id)?.edition ?? 1) === edition ? undefined : before.get(`${id}@${edition}`),
    towns,
    /** The plans a town had before it was laid out again, by their editions */
    plansBefore: (id: string) =>
      new Map(
        world.townsBefore
          .filter(({ town }) => town === id)
          .map((each) => [each.edition, each.plan]),
      ),
    seas,
    kit,
    /** Everything there is to wear */
    wardrobe: wardrobeOf(world.people, kit),
    /** How to say animals' names */
    say,
    /** Where a game can begin, one town for each country. Older releases have only the towns */
    starts: (
      world.starts ?? world.towns.map(({ id }) => ({ town: id, country: '', animals: [] }))
    ).flatMap(({ town, country, animals: met }) => {
      const at = towns.get(town)
      return at ? [{ town: at, country, animals: met.flatMap((id) => animals.get(id) ?? []) }] : []
    }),
    /** What everybody has when they begin */
    start: { kit: kitAtStart, coins: world.rewards.start },
    /** Every species once, however many places it's in */
    animals,
    /** What it means for an animal to be as rare as it is */
    rarityOf: ({ rarity }: Pick<AnimalSeed, 'rarity'>) => {
      const found = rarities.get(rarity)
      if (!found) throw new Error(`Nothing says how rare ${rarity} is`)
      return found
    },
    animalsIn: (place: string) => held.get(place)?.animals ?? [],
    plantsIn: (place: string) => held.get(place)?.plants ?? [],
    /** The place a map or a town is in: `KE` for `KE-05`, and for the sea off Mombasa */
    placeOf: (id: string) => (seas.get(id)?.town ?? id).slice(0, 2),
    /** Whether you can get from one map to another without crossing the sea */
    overland: (a: string, b: string) => over.get(a) === over.get(b),
    /** The picture of a town's countryside, a sea, or something else with this name */
    view: (id: string) => {
      const view = world.views.find((each) => each.id === id)
      if (!view) throw new Error(`There's no picture called ${id}`)
      return view
    },
    townsOn: (map: string) => world.towns.filter((town) => town.map === map),
    seasFrom: (town: string) => world.seas.filter((sea) => sea.town === town),
    /** Flights, trains and ferries from a town, and what each costs */
    routesFrom: (town: string) =>
      world.routes.flatMap((route) => {
        const to = route.from === town ? route.to : route.to === town ? route.from : ''
        const there = towns.get(to)
        const { via } = legsOn(world.routes, town, to, route.kind)
        return there
          ? [{ to: there, kind: route.kind, price: fare(world, town, route, to), via }]
          : []
      }),
  }
}

/** The stops between two towns, in order, and how they travel on each leg */
export function legsOn(
  routes: RouteSeed[],
  from: string,
  to: string,
  kind: RouteSeed['kind'],
): { via: Stop[]; by: Travel[] } {
  for (const route of routes) {
    if (route.kind !== kind) continue
    const back = route.from === to && route.to === from
    if (!back && !(route.from === from && route.to === to)) continue
    const via = route.via ?? []
    const by: Travel[] = [kind]
    for (const { onward } of via) by.push(onward ?? (by.at(-1) as Travel))
    return back ? { via: via.toReversed(), by: by.toReversed() } : { via, by }
  }
  return { via: [], by: [kind] }
}

function fare(world: GameData['world'], from: string, { kind }: RouteSeed, to: string): number {
  const abroad = from.slice(0, 2) !== to.slice(0, 2)
  // A train costs the same wherever it goes
  return world.prices[abroad && kind !== 'train' ? `${kind}-abroad` : kind] ?? 0
}

const seaMap = (sea: SeaSeed): MapSeed => ({
  id: sea.id,
  part: '',
  name: sea.name,
  biome: sea.reach,
  size: sea.reach === 'inshore' ? 'small' : 'medium',
  sea: 'NESW',
  at: sea.at,
  nextTo: [],
})

/** Number each stretch of land that you can walk all over. */
function shores(maps: Map<string, MapSeed>) {
  const over = new Map<string, number>()
  let n = 0
  for (const id of maps.keys()) {
    if (over.has(id)) continue
    const reached = new Set([id])
    for (const each of reached) {
      over.set(each, n)
      for (const { to } of maps.get(each)?.nextTo ?? []) if (maps.has(to)) reached.add(to)
    }
    n++
  }
  return over
}

/** A map, a town or a sea: anywhere someone can be. Each is a zone, and loads on its own */
export type Where = MapSeed & {
  kind: 'map' | 'town' | 'sea'
  /** The landscape its ground and trees come from */
  grows: string
  /** What that's like: its weather, its colours, and how it grows */
  landscape: Landscape
  /** A town's streets and looks */
  plan?: string
}

/** What a landscape is like, or what it was like when it grew another way */
function landscapeOf({ world }: Guide, id: string, edition?: number): Landscape {
  const landscape = world.landscapes[id]
  if (!landscape) throw new Error(`Nothing says what ${id} is like`)
  const before = edition && landscape.growthBefore?.[edition]
  return before ? { ...landscape, growth: before } : landscape
}

/** Somewhere as it is now, or as it was in an older edition of its map or its streets. */
export function whereIs(guide: Guide, id: string, edition?: number): Where | undefined {
  const map = (edition && guide.mapBefore(id, edition)) || guide.maps.get(id)
  if (map)
    return {
      ...map,
      kind: guide.seas.has(id) ? 'sea' : 'map',
      grows: map.biome,
      landscape: landscapeOf(guide, map.biome, map.growth),
    }
  const town = guide.towns.get(id)
  const wild = guide.maps.get(town?.map ?? '')
  if (!town || !wild) return
  const { part } = wild
  const grows = town.grows ?? wild.biome
  const before = guide.plansBefore(id)
  const latest = before.size + 1
  const old = edition && before.get(edition)
  const plan = old || town.plan
  return {
    id,
    part,
    name: town.name,
    biome: 'town',
    size: 'small',
    sea: town.sea ?? wild.sea,
    at: town.at,
    nextTo: [{ to: wild.id, side: 'W', along: 57 }],
    kind: 'town',
    grows,
    landscape: landscapeOf(guide, grows),
    ...(plan && { plan }),
    ...(!old && latest > 1 && { edition: latest }),
  }
}

/** The habitat somewhere is, and what to call it */
export function habitatOf(guide: Guide, id: string): { id: string; name: string } | undefined {
  const biome = whereIs(guide, id)?.biome
  if (!biome) return
  const { words, biomes } = guide.world
  const name = words.habitats[biome] ?? biomes.find((each) => each.id === biome)?.name
  return name ? { id: biome, name } : undefined
}

export function landAt(guide: Guide, where: Where): Land {
  const land = growAt(guide, where)
  const things = land.things.map((each) => {
    const scenery = guide.world.scenery[each.kind]
    const { run } = each
    if (run && !run.gate && guide.world.fences?.[run.fence]?.kind === 'stones')
      return { ...each, run: { ...run, wall: true as const } }
    return scenery ? { ...each, scenery } : each
  })
  const { clearViews, townFishing, fences } = guide.world
  return {
    ...land,
    things,
    ...(clearViews && { clearViews }),
    ...(townFishing && where.kind === 'town' && { townFishing }),
    ...(where.edges && fences && { fences }),
  }
}
function growAt(guide: Guide, where: Where): Land {
  if (where.kind === 'sea') return growSea(where)
  const plants = guide.plantsIn(guide.placeOf(where.id))
  if (where.kind === 'map') {
    const growth = where.landscape.growth
    if (!growth) throw new Error(`Nothing grows in ${where.grows} yet`)
    return grow(where, growth, plants)
  }
  const { world } = guide
  const named = where.plan ?? ''
  const plan = world.plans[named] ?? world.plansBefore[named]
  if (!plan) throw new Error(`${where.id} has no streets`)
  const looks = world.townLooks[named]
  const land = growTown(where, {
    port: guide.seasFrom(where.id).length > 0,
    wild: where.nextTo[0]?.to ?? '',
    biome: where.grows,
    plants,
    plan,
    buildings: world.buildings,
    street: world.street,
    landmarks: world.landmarks,
  })
  return looks ? { ...land, looks } : land
}
