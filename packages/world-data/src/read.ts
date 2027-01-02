import { readdirSync, readFileSync } from 'node:fs'
import { hertz } from '@far-afield/callnote/notes'
import type { Callnote, Instrument, Note, Throat } from '@far-afield/callnote/types'
import { parseCsv } from './csv.ts'
import { createDatabase } from './database.ts'
import type {
  AnimalFacts,
  Article,
  Build,
  Building,
  Fence,
  GameFacts,
  Growth,
  Habit,
  KitEffect,
  Landmark,
  Landscape,
  LookPart,
  MapSeed,
  Mood,
  Music,
  People,
  PlaceFile,
  Plan,
  PlantSeed,
  QuestWords,
  Rarity,
  Rewards,
  RouteSeed,
  Scenery,
  SeaSeed,
  Shape,
  Side,
  Stop,
  StreetThing,
  Topology,
  TownLook,
  TownSeed,
  Tradition,
  Travel,
  Vehicle,
  ViewfinderMark,
  ViewSeed,
  Wall,
  WearEffect,
  Words,
  WorldFile,
} from './types.ts'

/** The seeds as written, one list of rows for each file. */
export type Seeds = ReturnType<typeof readSeeds>

export const BASE = `${import.meta.dirname}/../base`

/** What the tables are called in the files: `animal_biomes` is in `animal-biomes.csv`. */
export const readTable = (name: string, folder = BASE) =>
  // Files keep plain apostrophes, and people see curly ones
  parseCsv(readFileSync(`${folder}/${name.replaceAll('_', '-')}.csv`, 'utf8').replaceAll("'", '’'))
export const readSchema = (folder = BASE) => readFileSync(`${folder}/schema.sql`, 'utf8')

export function readSeeds(folder = BASE) {
  const { all } = createDatabase(readSchema(folder), (name) => readTable(name, folder))
  const json = (name: string) => JSON.parse(readFileSync(`${folder}/${name}.json`, 'utf8'))
  return {
    places: all('places'),
    nations: all('nations'),
    regions: all('regions'),
    decisions: all('decisions'),
    biomes: all('biomes'),
    landscapeWeather: all('landscape_weather'),
    landscapeColours: all('landscape_colours'),
    biomeGrowth: all('biome_growth'),
    maps: all('maps'),
    mapSea: all('map_sea'),
    ways: all('map_ways'),
    before: all('maps_before'),
    seaBefore: all('map_sea_before'),
    waysBefore: all('map_ways_before'),
    startTowns: all('start_towns'),
    startAnimals: all('start_animals'),
    townsBefore: all('towns_before'),
    plans: all('plans'),
    landmarks: all('landmarks'),
    landmarkMarks: all('landmark_marks'),
    walls: all('walls'),
    flagMarks: all('flag_marks'),
    fences: all('fences'),
    mapEdges: all('map_edges'),
    fenceRails: all('fence_rails'),
    fenceStones: all('fence_stones'),
    tanks: all('tanks'),
    tankMarks: all('tank_marks'),
    townLooks: all('town_looks'),
    houses: all('houses'),
    houseWalls: all('house_walls'),
    houseColours: all('house_colours'),
    houseMarks: all('house_marks'),
    scenery: all('scenery'),
    sceneryMarks: all('scenery_marks'),
    planStreets: all('plan_streets'),
    planBuildings: all('plan_buildings'),
    planThings: all('plan_things'),
    buildings: all('buildings'),
    buildingColours: all('building_colours'),
    buildingMarks: all('building_marks'),
    streetThings: all('street_things'),
    streetColours: all('street_colours'),
    streetMarks: all('street_marks'),
    planPens: all('plan_pens'),
    pictures: all('pictures'),
    pictureMarks: all('picture_marks'),
    dyes: all('dyes'),
    towns: all('towns'),
    townSea: all('town_sea'),
    routes: all('routes'),
    routeStops: all('route_stops'),
    vehicles: all('vehicles'),
    animals: all('animals'),
    animalGroups: all('animal_groups'),
    animalWords: all('animal_words'),
    plurals: all('plurals'),
    properWords: all('proper_words'),
    theNames: all('the_names'),
    homes: all('homes'),
    activeTimes: all('active_times'),
    townKinds: all('town_kinds'),
    otherHabitats: all('other_habitats'),
    wild: all('wild'),
    wildLand: all('wild_land'),
    wildHomes: all('wild_homes'),
    wildActive: all('wild_active'),
    wildMaps: all('wild_maps'),
    wildMet: all('wild_met'),
    wildLooks: all('wild_looks'),
    wildColours: all('wild_colours'),
    sounds: all('sounds'),
    soundNotes: all('sound_notes'),
    callHabits: all('call_habits'),
    callTimes: all('call_times'),
    callSeasons: all('call_seasons'),
    instruments: all('instruments'),
    instrumentTones: all('instrument_tones'),
    calls: all('calls'),
    callNotes: all('call_notes'),
    scaleNotes: all('scale_notes'),
    rhythmNotes: all('rhythm_notes'),
    traditions: all('traditions'),
    traditionHomes: all('tradition_homes'),
    traditionScales: all('tradition_scales'),
    traditionPool: all('tradition_pool'),
    traditionChords: all('tradition_chords'),
    traditionStrings: all('tradition_strings'),
    traditionPatterns: all('tradition_patterns'),
    traditionBeats: all('tradition_beats'),
    moods: all('moods'),
    throats: all('throats'),
    throatTears: all('throat_tears'),
    throatMouths: all('throat_mouths'),
    plants: all('plants'),
    plantPlaces: all('plant_places'),
    plantBiomes: all('plant_biomes'),
    plantMaps: all('plant_maps'),
    plantLooks: all('plant_looks'),
    plantColours: all('plant_colours'),
    plantSpots: all('plant_spots'),
    cloths: all('cloths'),
    lookParts: all('look_parts'),
    lookOptions: all('look_options'),
    builds: all('builds'),
    lookPatches: all('look_patches'),
    kit: all('kit'),
    kitWear: all('kit_wear'),
    kitEffects: all('kit_effects'),
    startKit: all('start_kit'),
    shelves: all('shelves'),
    shelfKit: all('shelf_kit'),
    viewfinderMarks: all('viewfinder_marks'),
    zoomPictures: all('zoom_pictures'),
    wearEffects: all('wear_effects'),
    questStories: all('quest_stories'),
    questTitles: all('quest_titles'),
    questSteps: all('quest_steps'),
    rarities: all('rarities'),
    prices: all('prices'),
    rewards: all('rewards'),
    jobs: all('jobs'),
    jobNeeds: all('job_needs'),
    achievements: all('achievements'),
    achievementNeeds: all('achievement_needs'),
    achievementAnimals: all('achievement_animals'),
    sea: all('sea'),
    views: all('views'),
    viewAnimals: all('view_animals'),
    articles: all('articles'),
    settings: json('settings') as {
      minutesPerGameDay: number
      clearViews: boolean
      townFishing: boolean
    },
    world: json('world') as Topology,
    outlines: Object.fromEntries(
      readdirSync(`${folder}/outlines`).map((file) => {
        const id = file.replace('.json', '')
        return [id, json(`outlines/${id}`) as Topology]
      }),
    ),
  }
}

/** The animals drawn by hand, as they are in the file */
export const drawingsFile = () => readFileSync(`${BASE}/drawings.json`, 'utf8')

const released = (seeds: Seeds) =>
  new Set(seeds.places.filter((place) => place.released === 'yes').map((place) => place.id))

/** A map's place is the start of its id: `KE-05` and `GB-SCT-02`. */
const placeOf = (id = '') => id.slice(0, 2)

function countOf(seeds: Seeds, id = '') {
  const file = placeFile(seeds, id)
  return file.open ? { animals: file.animals.length } : {}
}

/** Where a route goes on the way. Its towns may be in places that aren't open yet */
const stopsOn = (seeds: Seeds, route: string): Stop[] =>
  seeds.routeStops
    .filter((stop) => stop.route === route)
    .toSorted((a, b) => Number(a.n) - Number(b.n))
    .map(({ town, onward, ...turn }) => {
      const { name = '', lon, lat } = seeds.towns.find(({ id }) => id === town) ?? turn
      return { name, at: [Number(lon), Number(lat)], ...(onward && { onward: onward as Travel }) }
    })

/** Where a game can begin. A nation with maps of its own is a country here */
const startsOf = (seeds: Seeds): WorldFile['starts'] & {} =>
  seeds.startTowns.map(({ town = '' }) => {
    const on = seeds.towns.find(({ id }) => id === town)?.map
    const map = seeds.maps.find(({ id }) => id === on)
    const country =
      seeds.nations.find(({ id }) => id === map?.part) ??
      seeds.places.find(({ id }) => id === map?.place)
    const animals = seeds.startAnimals.filter((each) => each.town === town)
    return {
      town,
      country: country?.name ?? '',
      animals: animals.map(({ animal = '' }) => animal),
    }
  })

/** What the globe needs. It names every place, but says nothing of a locked one's maps except their landscapes. */
export function worldFile(seeds: Seeds): WorldFile {
  const open = released(seeds)
  const wear = rowsBy(seeds.kitWear, 'kit')
  const townSea = linksOf(seeds.townSea, 'side', 'town')
  const jobRule = rulesOf(seeds.jobNeeds, [], 'job')
  const achievementRule = rulesOf(seeds.achievementNeeds, seeds.achievementAnimals, 'achievement')
  const inView = rowsBy(seeds.viewAnimals, 'view')
  const maps = new Map<string | undefined, number>()
  for (const { place } of seeds.maps) maps.set(place, (maps.get(place) ?? 0) + 1)
  const plans = plansOf(
    seeds,
    seeds.towns.filter((town) => open.has(placeOf(town.id))).map(({ plan = '' }) => plan),
  )
  const townsBefore = seeds.townsBefore
    .filter(({ town }) => open.has(placeOf(town)))
    .map(({ edition, town = '', plan = '' }) => ({ edition: Number(edition), town, plan }))
  const plansBefore = plansOf(
    seeds,
    townsBefore.map(({ plan }) => plan),
  )
  const everyPlan = { ...plans, ...plansBefore }
  return {
    places: seeds.places.map((place) => ({
      id: place.id ?? '',
      name: place.name ?? '',
      at: [Number(place.lon), Number(place.lat)],
      maps: maps.get(place.id) ?? 0,
      open: open.has(place.id),
      ...countOf(seeds, place.id),
    })),
    areas: seeds.decisions
      .filter((row) => row.kind === 'area' && !row.shown_in)
      .map((row) => ({ id: row.id ?? '', label: row.label ?? '' })),
    biomes: seeds.biomes.map(({ id = '', name = '', colour = '' }) => ({ id, name, colour })),
    spots: spotsOf(seeds),
    landscapes: landscapesOf(seeds),
    towns: seeds.towns
      .filter((town) => open.has(placeOf(town.id)))
      .map((town) => townOf(seeds, town, townSea(town.id))),
    starts: startsOf(seeds).filter(({ town }) => open.has(placeOf(town))),
    plans,
    plansBefore,
    townsBefore,
    landmarks: landmarksOf(
      seeds,
      Object.values(everyPlan).flatMap(({ buildings }) => buildings.map(([id]) => id)),
    ),
    townLooks: townLooksOf(seeds, Object.keys(everyPlan)),
    buildings: buildingsOf(seeds),
    street: streetOf(seeds),
    scenery: sceneryOf(seeds),
    music: musicOf(seeds, open),
    words: wordsOf(seeds, open),
    routes: seeds.routes
      .filter((route) => open.has(placeOf(route.from)) && open.has(placeOf(route.to)))
      .map(({ id = '', from = '', to = '', kind }) => {
        const via = stopsOn(seeds, id)
        return { from, to, kind: kind as RouteSeed['kind'], ...(via.length && { via }) }
      }),
    seas: seeds.sea
      .filter((sea) => open.has(placeOf(sea.town)))
      .map((sea) => ({
        id: sea.id ?? '',
        town: sea.town ?? '',
        name: sea.name ?? '',
        reach: sea.reach as SeaSeed['reach'],
        sea: sea.sea ?? '',
        at: [Number(sea.lon), Number(sea.lat)],
        boat: Number(sea.boat),
      })),
    views: seeds.views
      .filter(({ id, map }) =>
        open.has(placeOf(seeds.sea.find((sea) => sea.id === id)?.town ?? map)),
      )
      .map((row) => viewOf(row, inView(row.id))),
    people: peopleOf(seeds),
    pictures: picturesOf(seeds),
    vehicles: Object.fromEntries(
      seeds.vehicles.map(({ way = '', picture = '', faces }) => [
        way,
        { picture, faces: faces as Vehicle['faces'] },
      ]),
    ),
    dyes: Object.fromEntries(seeds.dyes.map(({ id, darker }) => [id, Number(darker)])),
    kit: seeds.kit.map((row) => ({
      id: row.id ?? '',
      shop: row.shop ?? '',
      kind: row.kind ?? '',
      name: row.name ?? '',
      price: Number(row.price),
      about: row.about ?? '',
      mm: [Number(row.from_mm), Number(row.to_mm)],
      strength: Number(row.strength),
      wear: Object.fromEntries(wear(row.id).map(({ part, value }) => [part, value])),
      ...(row.picture && { picture: row.picture }),
    })),
    startKit: seeds.startKit.map(({ kit = '' }) => kit),
    shelves: seeds.shelves.map(({ id, name = '' }) => ({
      name,
      kit: seeds.shelfKit.flatMap(({ kit = '', shelf }) => (shelf === id ? [kit] : [])),
    })),
    viewfinders: viewfindersOf(seeds),
    zoomPictures: seeds.zoomPictures.map(({ kit = '', zoom, words = '' }) => ({
      kit,
      zoom: zoom as 'from' | 'to',
      words,
    })),
    kitEffects: seeds.kitEffects.map(({ kit = '', effect }) => ({
      kit,
      effect: effect as KitEffect,
    })),
    wearEffects: seeds.wearEffects.map(({ part = '', value = '', effect }) => ({
      part,
      value,
      effect: effect as WearEffect,
    })),
    quests: questsOf(seeds),
    prices: Object.fromEntries(seeds.prices.map((row) => [row.id, Number(row.coins)])),
    rewards: Object.fromEntries(
      seeds.rewards.map(({ id, amount }) => [id, Number(amount)]),
    ) as Rewards,
    rarities: seeds.rarities.map((row) => ({
      id: row.id as Rarity,
      odds: Number(row.odds),
      bites: [Number(row.hooked), Number(row.soonest_bite), Number(row.longer_bite)],
      knownFor: Number(row.known_for),
      questBonus: Number(row.quest_bonus),
      everyday: row.everyday === 'yes',
      rumoured: row.rumoured === 'yes',
      inQuests: row.in_quests === 'yes',
      secret: row.secret === 'yes',
    })),
    jobs: seeds.jobs.map((row) => ({
      id: row.id ?? '',
      text: row.text ?? '',
      rule: jobRule(row),
      pay: Number(row.pay),
    })),
    achievements: seeds.achievements.map((row) => ({
      id: row.id ?? '',
      name: row.name ?? '',
      about: row.about ?? '',
      rule: achievementRule(row),
      gift: row.gift ?? '',
    })),
    outline: seeds.world,
    minutesPerGameDay: seeds.settings.minutesPerGameDay,
    clearViews: seeds.settings.clearViews,
    townFishing: seeds.settings.townFishing,
    fences: Object.fromEntries(seeds.fences.map((row) => [row.id ?? '', fenceOf(seeds, row)])),
  }
}

/**
 * One place's maps. A locked place only gets its outline, so there's nothing in the page or on
 * the server for anyone to open early.
 */
export function placeFile(seeds: Seeds, id: string): PlaceFile<AnimalFacts> {
  const outline = seeds.outlines[id]
  if (!outline) throw new Error(`No outline for ${id}`)
  if (!released(seeds).has(id)) return { open: false, outline }
  const ways = waysFrom(seeds.ways)
  const waysBefore = waysFrom(seeds.waysBefore)
  const sea = linksOf(seeds.mapSea, 'side', 'map')
  const edges = rowsBy(seeds.mapEdges, 'map')
  const seaBefore = linksOf(seeds.seaBefore, 'side', 'edition', 'map')
  return {
    open: true,
    outline,
    nations: seeds.nations
      .filter((nation) => nation.place === id)
      .map(({ id = '', name = '' }) => ({ id, name })),
    maps: seeds.maps
      .filter((map) => map.place === id)
      .map((row) => {
        const around = edges(row.id)
        return {
          ...mapOf(row, editionOf(seeds, row), ways(row), sea(row.id)),
          ...(around.length && {
            edges: around.map(({ fence = '', hedge, many }) => ({
              fence,
              hedge: hedge === 'yes',
              many: Number(many),
            })),
          }),
        }
      }),
    before: seeds.before
      .filter((map) => map.place === id)
      .map((row) =>
        mapOf(row, Number(row.edition), waysBefore(row), seaBefore(row.edition, row.id)),
      ),
    animals: animalsOf(seeds, id),
    plants: plantsOf(seeds, id),
  }
}

/** Everything the rules need, without the outlines. */
export function gameFacts(seeds: Seeds): GameFacts {
  const { outline: _, ...world } = worldFile(seeds)
  const places: GameFacts['places'] = {}
  for (const id of released(seeds)) {
    const file = placeFile(seeds, id ?? '')
    if (file.open)
      places[id ?? ''] = {
        maps: file.maps,
        before: file.before ?? [],
        animals: file.animals,
        plants: file.plants,
      }
  }
  return { world, places }
}

/** The trees and bushes of one place */
function plantsOf(seeds: Seeds, place: string): PlantSeed[] {
  const places = linksOf(seeds.plantPlaces, 'place', 'plant')
  const biomes = linksOf(seeds.plantBiomes, 'biome', 'plant')
  const spots = linksOf(seeds.plantSpots, 'spot', 'plant')
  const looks = plantLooks(seeds)
  const maps = rowsBy(seeds.plantMaps, 'plant')
  return seeds.plants
    .filter((row) => places(row.id).includes(place))
    .map((row) => ({
      id: row.id ?? '',
      name: row.name ?? '',
      scientific: row.scientific ?? '',
      ...looks(row.shape, row.id),
      biomes: biomes(row.id),
      maps: maps(row.id).map(({ map, grows }) => `${grows === 'no' ? '!' : ''}${map}`),
      where: spots(row.id),
      many: Number(row.many),
    }))
}

/**
 * What to read about each habitat, each area, and each animal in an open place. Animals are looked up by
 * scientific name, unless `articles.csv` knows a better title.
 */
export function articlesFile(seeds: Seeds): Record<string, Article> {
  const { places } = gameFacts(seeds)
  const chosen = new Map(seeds.articles.map((row) => [`${row.kind}/${row.id}`, row.title ?? '']))
  const wild = new Set(seeds.animals.filter(({ kind }) => kind === 'Wild').map(({ id }) => id))
  const articles: Record<string, Article> = {}
  for (const [key, title] of chosen)
    if (/^(habitat|area|landmark)\//.test(key)) articles[key] = { title }
  for (const { id, scientific } of Object.values(places).flatMap(({ animals }) => animals)) {
    const key = `animal/${id}`
    articles[key] = {
      title: chosen.get(key) || scientific,
      ...(wild.has(id) ? { wild: scientific } : {}),
    }
  }
  return articles
}

/** The rows of a table that are about each thing, by the columns that name it */
function rowsBy(rows: Record<string, string>[], ...columns: string[]) {
  const own = new Map<string, Record<string, string>[]>()
  for (const row of rows) {
    const key = columns.map((name) => row[name]).join('/')
    const found = own.get(key) ?? []
    own.set(key, found)
    found.push(row)
  }
  return (...ids: (string | undefined)[]) => own.get(ids.join('/')) ?? []
}

/** What a link table joins each thing to */
function linksOf(rows: Record<string, string>[], to: string, ...columns: string[]) {
  const own = rowsBy(rows, ...columns)
  return (...ids: (string | undefined)[]) => own(...ids).map((row) => row[to] ?? '')
}

/** Rules as the game reads them: `photo group=Bird stars=3 times=10` */
function rulesOf(
  needs: Record<string, string>[],
  animals: Record<string, string>[],
  column: string,
) {
  const needsOf = rowsBy(needs, column)
  const each = linksOf(animals, 'animal', column)
  return ({ id, what = '', times }: Record<string, string>) => {
    const either = new Map<string, string[]>()
    for (const { need = '', value = '' } of needsOf(id))
      either.set(need, [...(either.get(need) ?? []), value.replaceAll(' ', '-')])
    return [
      what,
      ...each(id),
      ...[...either].map(([need, values]) => `${need}=${values.join('|')}`),
      ...(times ? [`times=${times}`] : []),
    ].join(' ')
  }
}

/** What each thing is drawn from, as the drawing code reads it: `cat leg=.85 rings tip` */
function looksOf(
  looks: Record<string, string>[],
  colours: Record<string, string>[],
  ...columns: string[]
) {
  const features = rowsBy(looks, ...columns)
  const shades = linksOf(colours, 'colour', ...columns)
  return (shape = '', ...ids: (string | undefined)[]) => ({
    look: [
      shape,
      ...features(...ids).map(({ feature, value }) => (value ? `${feature}=${value}` : feature)),
    ].join(' '),
    colours: shades(...ids),
  })
}
export const wildLooks = (seeds: Seeds) =>
  looksOf(seeds.wildLooks, seeds.wildColours, 'animal', 'place')
export const plantLooks = (seeds: Seeds) => looksOf(seeds.plantLooks, seeds.plantColours, 'plant')

/** The wild animals of one place, with what the big list says about each. */
function animalsOf(seeds: Seeds, place: string): AnimalFacts[] {
  const all = new Map(seeds.animals.map((animal) => [animal.id, animal]))
  const far = new Map(seeds.sounds.map((row) => [row.id, Number(row.far)]))
  const calls = callsOf(seeds)
  const habits = habitsOf(seeds)
  const lands = linksOf(seeds.wildLand, 'land', 'animal', 'place')
  const homes = linksOf(seeds.wildHomes, 'home', 'animal', 'place')
  const times = linksOf(seeds.wildActive, 'time', 'animal', 'place')
  const maps = rowsBy(seeds.wildMaps, 'animal', 'place')
  const met = rowsBy(seeds.wildMet, 'animal', 'place')
  const isSpread = seeds.wildMet.some((row) => row.place === place)
  /** Where it's met. Without a list for the country, that's wherever it lives */
  const mapsOf = (id: string | undefined) => {
    if (!isSpread)
      return maps(id, place).map(
        ({ map, nation, town, lives }) => `${lives === 'no' ? '-' : ''}${map || nation || town}`,
      )
    const own = met(id, place).map(({ map, town, sea }) => map || town || sea || '')
    if (!own.length) throw new Error(`${id} has nowhere to be met in ${place}. See wild-met.csv`)
    return own
  }
  const looks = wildLooks(seeds)
  return seeds.wild
    .filter((row) => row.place === place)
    .map((row) => {
      const animal = all.get(row.id)
      if (!animal) throw new Error(`${row.id} isn't in animals.csv`)
      const call = calls.get(row.id)
      const carries = far.get(row.id)
      const habit = habits.get(row.id)
      return {
        id: row.id ?? '',
        place,
        name: animal.name ?? '',
        scientific: animal.scientific_name ?? '',
        group: animal.group ?? '',
        rarity: animal.rarity as Rarity,
        points: Number(animal.points),
        seen: row.seen ?? '',
        land: lands(row.id, place),
        home: homes(row.id, place),
        active: times(row.id, place),
        season: row.season ? [row.season] : [],
        herd: Number(row.herd) || 1,
        fight: Number(row.fight),
        shy: Number(row.shy),
        cm: Number(row.cm),
        ...looks(row.shape, row.id, place),
        maps: mapsOf(row.id),
        ...(call && { call }),
        ...(carries && { far: carries }),
        ...(habit && { habit }),
      }
    })
}

/** When the animals that people know a place by call from far off */
function habitsOf(seeds: Seeds): Map<string | undefined, Habit> {
  const times = linksOf(seeds.callTimes, 'time', 'animal')
  const seasons = linksOf(seeds.callSeasons, 'season', 'animal')
  return new Map(
    seeds.callHabits.map(({ animal, often, rest, boat }) => [
      animal,
      {
        often: Number(often),
        ...(rest && { rest: Number(rest) }),
        ...(boat && { boat: true }),
        times: times(animal),
        seasons: seasons(animal),
      },
    ]),
  )
}

/** What each animal sounds like. One that's been tuned by ear wins over a description */
export const callsOf = (seeds: Seeds): Map<string | undefined, Callnote> =>
  new Map([...describedOf(seeds), ...tunedOf(seeds)])

function describedOf(seeds: Seeds): [string | undefined, Callnote][] {
  const notes = rowsBy(seeds.soundNotes, 'animal')
  return seeds.sounds.map((row) => [
    row.id,
    {
      callnote: 1,
      voice: { base: Number(row.base), pure: Number(row.pure), rough: Number(row.rough) },
      notes: notes(row.id).map(({ pitches = '', ms, gap, times, loud, flutter }) => ({
        hz: pitches.split('-').map(Number),
        ms: Number(ms),
        ...(Number(gap) && { gap: Number(gap) }),
        ...(times && { times: Number(times) }),
        ...(loud && { loud: Number(loud) }),
        ...(flutter && { flutter: { hz: Number(flutter), depth: 0.85 } }),
      })),
      times: Number(row.times),
      rest: Number(row.rest),
      ...(row.varies && { varies: true }),
    },
  ])
}

/** These are written in notes and beats, and played on an instrument or a throat of their own */
function tunedOf(seeds: Seeds): [string | undefined, Callnote][] {
  const [tones, notes, tears, mouths] = [
    rowsBy(seeds.instrumentTones, 'instrument'),
    rowsBy(seeds.callNotes, 'animal'),
    rowsBy(seeds.throatTears, 'animal'),
    rowsBy(seeds.throatMouths, 'animal'),
  ]
  const instruments = new Map(
    seeds.instruments.map((row): [string, Instrument] => [
      row.id ?? '',
      {
        tone: tones(row.id).map(({ loud }) => Number(loud)),
        breath: Number(row.breath),
        around: Number(row.around),
        ...(row.rough && { rough: { much: Number(row.rough), hz: Number(row.rough_hz) } }),
        ...(row.push && { push: Number(row.push) }),
        start: Number(row.start),
        stop: Number(row.stop),
      },
    ]),
  )
  const throats = new Map(
    seeds.throats.map(({ animal, ...row }): [string | undefined, Throat] => {
      const open: number[][] = []
      for (const { syllable, open: wide } of mouths(animal)) {
        const i = Number(syllable) - 1
        open[i] = [...(open[i] ?? []), Number(wide)]
      }
      const throat = {
        long: Number(row.long),
        breath: Number(row.breath),
        rough: Number(row.rough),
        double: Number(row.double),
        tear: tears(animal).map(({ much }) => Number(much)),
        dull: Number(row.dull),
        push: Number(row.push),
        mouths: open,
      }
      return [animal, throat]
    }),
  )
  return seeds.calls.map(({ animal, instrument = '', tempo, times, gap }) => {
    const beat = 60_000 / Number(tempo)
    return [
      animal,
      {
        callnote: 1,
        voice: throats.get(animal) ?? (instruments.get(instrument) as Instrument),
        notes: notes(animal).map((row) => noteOf(row, beat)),
        ...(times && { times: Number(times) }),
        ...(gap && { rest: Number(gap) * beat }),
      },
    ]
  })
}
const noteOf = (row: Record<string, string>, beat: number): Note => ({
  hz: (row.pitches ?? '').split(' ').map(hertz),
  ms: Number(row.beats) * beat,
  ...(row.rest && { gap: Number(row.rest) * beat }),
  ...(row.loud && { loud: Number(row.loud) }),
  shape: (row.shape || 'swell') as NonNullable<Note['shape']>,
  ...(row.flutter && { flutter: { hz: Number(row.flutter), depth: Number(row.flutter_depth) } }),
  ...(row.vibrato && {
    vibrato: { hz: Number(row.vibrato), semitones: Number(row.vibrato_semitones) },
  }),
})

const viewOf = (row: Record<string, string>, animals: Record<string, string>[]): ViewSeed => ({
  id: row.id ?? '',
  map: row.map ?? '',
  day: Number(row.day),
  hour: Number(row.hour),
  wide: Number(row.wide),
  tall: Number(row.tall),
  animals: animals.map(({ animal = '', x, y, facing }) => ({
    id: animal,
    x: Number(x),
    y: Number(y),
    flip: facing === 'W',
  })),
  about: row.about ?? '',
})

const townOf = (seeds: Seeds, row: Record<string, string>, sea: string[]): TownSeed => ({
  id: row.id ?? '',
  map: row.map ?? '',
  name: row.name ?? '',
  nation: seeds.nations.find(({ id }) => row.id?.startsWith(`${id}-`))?.name ?? '',
  kind: row.kind as TownSeed['kind'],
  at: [Number(row.lon), Number(row.lat)],
  ...(row.plan && { plan: row.plan }),
  ...(row.landmark && { landmark: row.landmark }),
  ...(sea.length && { sea: sea.join('') }),
  ...(row.grows && { grows: row.grows }),
})

/** The plans with these names */
function plansOf(seeds: Seeds, names: string[]): Record<string, Plan> {
  const numbers = (row: Record<string, string>, ...columns: string[]) =>
    columns.map((name) => Number(row[name]))
  const streets = rowsBy(seeds.planStreets, 'plan')
  const buildings = rowsBy(seeds.planBuildings, 'plan')
  const things = rowsBy(seeds.planThings, 'plan')
  const pens = rowsBy(seeds.planPens, 'plan')
  return Object.fromEntries(
    seeds.plans
      .filter(({ id = '' }) => names.includes(id))
      .map((row) => [
        row.id,
        {
          size: Number(row.size),
          ...(row.sea_side && {
            sea: { side: row.sea_side as 'N' | 'E' | 'S', at: Number(row.sea_at) },
          }),
          ...(row.loch_x && {
            loch: numbers(row, 'loch_x', 'loch_y', 'loch_across', 'loch_down') as Plan['loch'],
          }),
          ...(row.bare && { bare: true }),
          ...(row.overgrown && { overgrown: true }),
          streets: streets(row.id).map(
            (each) => numbers(each, 'x0', 'y0', 'x1', 'y1') as Plan['streets'][0],
          ),
          buildings: buildings(row.id).map(
            (each) => [each.building ?? '', ...numbers(each, 'x', 'row')] as Plan['buildings'][0],
          ),
          street: things(row.id).map((each): Plan['street'][0] => [
            each.thing ?? '',
            Number(each.x),
            Number(each.y),
            Number(each.scale || 100),
            Number(each.look),
          ]),
          pens: pens(row.id).map(
            (each) =>
              [...numbers(each, 'x0', 'y0', 'x1', 'y1'), each.gate ?? ''] as Plan['pens'][0],
          ),
          out: Number(row.out),
          start: numbers(row, 'start_x', 'start_y') as Plan['start'],
        },
      ]),
  )
}

/** The landmarks with these names */
function landmarksOf(seeds: Seeds, names: string[]): Record<string, Landmark> {
  const marks = rowsBy(seeds.landmarkMarks, 'landmark')
  return Object.fromEntries(
    seeds.landmarks
      .filter(({ id = '' }) => names.includes(id))
      .map((row) => [
        row.id,
        {
          wide: Number(row.wide),
          high: Number(row.high),
          ...(row.arch && { arch: true }),
          marks: marks(row.id).map(shapeOf),
        },
      ]),
  )
}
/** The words for animals, with their own only for those in places that are open */
function wordsOf(seeds: Seeds, open: Set<string | undefined>): Words {
  const met = new Set(seeds.wild.filter(({ place }) => open.has(place)).map(({ id }) => id))
  return {
    groups: Object.fromEntries(
      seeds.animalGroups.map(({ id, together = '', feels = '' }) => [id, { together, feels }]),
    ),
    animals: Object.fromEntries(
      seeds.animalWords
        .filter(({ animal }) => met.has(animal))
        .map(({ animal, together, one }) => [
          animal,
          { ...(together && { together }), ...(one && { one }) },
        ]),
    ),
    plurals: Object.fromEntries(seeds.plurals.map(({ word, plural = '' }) => [word, plural])),
    proper: seeds.properWords.map(({ word = '' }) => word),
    the: seeds.theNames.map(({ name = '' }) => name),
    homes: Object.fromEntries(seeds.homes.map(({ id, words = '' }) => [id, words])),
    times: Object.fromEntries(
      seeds.activeTimes.flatMap(({ id, words }) => (words ? [[id, words]] : [])),
    ),
    towns: seeds.townKinds.map(({ id = '', several = '' }) => ({ kind: id, several })),
    habitats: Object.fromEntries(seeds.otherHabitats.map(({ id, name = '' }) => [id, name])),
  }
}

/** What quests say */
function questsOf(seeds: Seeds): Record<string, QuestWords> {
  const titles = linksOf(seeds.questTitles, 'title', 'story')
  const steps = linksOf(seeds.questSteps, 'words', 'story')
  return Object.fromEntries(
    seeds.questStories.map(({ id = '', story = '', bonus }) => [
      id,
      { titles: titles(id), story, steps: steps(id), bonus: Number(bonus) },
    ]),
  )
}

const buildOf = (row: Record<string, string>): Build => ({
  shoulders: Number(row.shoulders),
  chest: Number(row.chest),
  waist: Number(row.waist),
  hips: Number(row.hips),
  chestDeep: Number(row.chest_deep),
  waistDeep: Number(row.waist_deep),
  hipsDeep: Number(row.hips_deep),
})

/** Every way that someone can look */
export function peopleOf(seeds: Seeds): People {
  const options = rowsBy(seeds.lookOptions, 'part')
  const builds = new Map(seeds.builds.map((row) => [row.option, buildOf(row)]))
  const patches = linksOf(seeds.lookPatches, 'colour', 'part', 'option')
  const cloths = new Map(seeds.cloths.map((cloth) => [cloth.id, cloth]))
  return Object.fromEntries(
    seeds.lookParts.map(({ id: part = '', name = '', kind, many, dye }) => [
      part,
      {
        name,
        kind: kind as LookPart['kind'],
        ...(many && { many: true }),
        ...(dye && { dye }),
        options: options(part).map(
          ({ id = '', cloth, own_colour: own, patch_size, picture, ...row }) => {
            const { name = '', colour } = cloths.get(cloth) ?? row
            const colours = patches(part, id)
            const build = part === 'shape' && builds.get(id)
            return {
              id,
              name,
              ...(colour && { colour }),
              ...(own && { own }),
              ...(colours.length && { patches: { colours, size: Number(patch_size || 1) } }),
              ...(picture && { picture }),
              ...(row.size && { size: Number(row.size) }),
              ...(build && { build }),
              ...(row.covers_ears && { coversEars: true }),
              ...(row.scarf && { scarf: true }),
              ...(row.treat && { treat: true }),
              ...(row.place && { place: Number(row.place) }),
            }
          },
        ),
      },
    ]),
  )
}

/** What things look like by themselves */
function picturesOf(seeds: Seeds): Record<string, Shape[]> {
  const marks = rowsBy(seeds.pictureMarks, 'picture')
  return Object.fromEntries(
    seeds.pictures.map(({ id = '' }) => {
      const shapes: Shape[] = []
      for (const row of marks(id)) {
        const shape = shapeOf(row)
        if (!row.inside) {
          shapes.push(shape)
          continue
        }
        const edge = shapes.at(-1)
        if (!edge || !('body' in edge))
          throw new Error(`${id} has nothing for ${row.n} to be inside`)
        edge.over = [...(edge.over ?? []), shape]
      }
      return [id, shapes]
    }),
  )
}

/** What each camera shows over the photo */
function viewfindersOf(seeds: Seeds): Record<string, ViewfinderMark[]> {
  const marks = rowsBy(seeds.viewfinderMarks, 'camera')
  return Object.fromEntries(
    [...new Set(seeds.viewfinderMarks.map(({ camera = '' }) => camera))].map((camera) => [
      camera,
      marks(camera).map(({ kind, x, y, size, colour = '', alpha, width }) => ({
        kind: kind as ViewfinderMark['kind'],
        at: [Number(x), Number(y)],
        size: Number(size),
        colour,
        alpha: Number(alpha),
        width: Number(width),
      })),
    ]),
  )
}

/** How the towns with these plans look */
/** Numbers in groups, such as the notes of each bar, by the column that says which group */
function groupsOf(rows: Record<string, string>[], group: string, value: string): number[][] {
  const groups = new Map<string | undefined, number[]>()
  for (const row of rows)
    groups.set(row[group], [...(groups.get(row[group]) ?? []), Number(row[value])])
  return [...groups.values()]
}

/** The music of the places that are open */
function musicOf(seeds: Seeds, open: Set<string | undefined>): Music {
  const scales = rowsBy(seeds.scaleNotes, 'scale')
  const rhythms = rowsBy(seeds.rhythmNotes, 'rhythm')
  const modes = rowsBy(seeds.traditionScales, 'tradition')
  const pool = rowsBy(seeds.traditionPool, 'tradition')
  const chords = rowsBy(seeds.traditionChords, 'tradition')
  const strings = rowsBy(seeds.traditionStrings, 'tradition', 'hand')
  const patterns = rowsBy(seeds.traditionPatterns, 'tradition', 'hand')
  const beats = rowsBy(seeds.traditionBeats, 'tradition', 'part')
  const numbers = (rows: Record<string, string>[], column: string) =>
    rows.map((row) => Number(row[column]))
  const traditionOf = (row: Record<string, string>) => {
    const { id, kind, lead, under, answers } = row
    const shared = { root: Number(row.root), step: Number(row.step), level: Number(row.level) }
    const stepsOf = (part: string) => numbers(beats(id, part), 'step')
    const drum = stepsOf('drum')
    if (kind === 'round')
      return {
        ...shared,
        kind,
        plucked: lead,
        low: numbers(strings(id, 'low'), 'semitones'),
        high: numbers(strings(id, 'high'), 'semitones'),
        lows: groupsOf(patterns(id, 'low'), 'pattern', 'step'),
        highs: groupsOf(patterns(id, 'high'), 'pattern', 'step'),
        drum,
        bell: stepsOf('bell'),
      } as Tradition
    const shaker = stepsOf('shaker')
    return {
      ...shared,
      kind,
      modes: modes(id).map(({ scale }) => numbers(scales(scale), 'semitones')),
      pool: numbers(pool(id), 'note'),
      bar: Number(row.bar),
      rhythms: groupsOf(rhythms(row.rhythm), 'way', 'steps'),
      chords: groupsOf(chords(id), 'phrase', 'chord'),
      lead,
      graces: Number(row.graces),
      ...(under && { under }),
      ...(answers && { answers }),
      ...(row.drone && { drone: true }),
      ...(row.falls && { falls: true }),
      ...((drum.length > 0 || shaker.length > 0) && { beat: { drum, shaker } }),
    } as Tradition
  }
  const homes = Object.fromEntries(
    seeds.traditionHomes
      .map(({ place, nation, map, town, tradition = '' }) => [
        place || nation || map || town || '',
        tradition,
      ])
      .filter(([home]) => open.has(placeOf(home))),
  )
  const played = new Set(Object.values(homes))
  return {
    homes,
    traditions: Object.fromEntries(
      seeds.traditions.filter(({ id }) => played.has(id)).map((row) => [row.id, traditionOf(row)]),
    ),
    moods: Object.fromEntries(
      seeds.moods.map(({ land, drone, drums, ...row }): [string, Mood] => [
        land ?? '',
        {
          full: Number(row.full),
          pace: Number(row.pace),
          shift: Number(row.shift),
          echo: Number(row.echo),
          ...(drone && { drone: true }),
          ...(drums && { drums: true }),
        },
      ]),
    ),
  }
}

function spotsOf(seeds: Seeds): Record<string, number[]> {
  const spots: Record<string, number[]> = {}
  for (const { biome = '', lon, lat } of seeds.maps) {
    spots[biome] ??= []
    spots[biome].push(Math.round(Number(lon) * 10) / 10, Math.round(Number(lat) * 10) / 10)
  }
  return spots
}

function landscapesOf(seeds: Seeds): Record<string, Landscape> {
  const growth = rowsBy(seeds.biomeGrowth, 'biome')
  const coloursOf = rowsBy(seeds.landscapeColours, 'land')
  const everywhere = coloursOf('everywhere')
  return Object.fromEntries(
    seeds.landscapeWeather.map(({ land = '', wet, cooler, fog }) => {
      const editions = growth(land).toSorted((a, b) => Number(a.edition) - Number(b.edition))
      const grows = editions.pop()
      const colours: Landscape['colours'] = {}
      for (const { season = '', part = '', colour = '' } of [...everywhere, ...coloursOf(land)])
        colours[season] = { ...colours[season], [part]: colour }
      return [
        land,
        {
          wet: Number(wet),
          colours,
          ...(cooler && { cooler: Number(cooler) }),
          ...(fog === 'no' && { clear: true }),
          ...(grows && { growth: growthOf(grows) }),
          ...(editions.length && {
            growthBefore: Object.fromEntries(
              editions.map((row) => [row.edition ?? '', growthOf(row)]),
            ),
          }),
        },
      ]
    }),
  )
}
const growthOf = ({
  bushes,
  lone,
  edge,
  crags,
  cliffs,
  fields,
  bridges,
  ...row
}: Record<string, string>): Growth => ({
  spacing: Number(row.spacing),
  cover: Number(row.cover),
  lakes: Number(row.lakes),
  river: Number(row.river),
  rocks: Number(row.rocks),
  ...(bushes && { bushes: Number(bushes) }),
  ...(lone && { lone: Number(lone) }),
  ...(edge && { edge: edge as 'bushes' | 'rocks' }),
  ...(crags && { crags: Number(crags) }),
  ...(cliffs && { cliffs: cliffs as 'chalk' | 'rock' }),
  ...(fields && { fields: Number(fields) }),
  ...(bridges && { bridges: true }),
})
function fenceOf(seeds: Seeds, row: Record<string, string>): Fence {
  const { id = '', kind, wood = '', gate_grass: gateGrass = '', grass = '', gap = '' } = row
  if (kind === 'stones')
    return { kind, wood, gateGrass, gap, stones: linksOf(seeds.fenceStones, 'colour', 'fence')(id) }
  const rails = rowsBy(seeds.fenceRails, 'fence')(id)
  return {
    kind: kind as 'rails' | 'poles',
    wood,
    gateGrass,
    grass,
    rails: rails.map(({ across, away }) => [Number(across), Number(away)]),
  }
}
function townLooksOf(seeds: Seeds, names: string[]): Record<string, TownLook> {
  const walls = new Map(seeds.walls.map((row) => [row.id, wallOf(row)]))
  const wallNamed = (id?: string) => {
    const wall = id && walls.get(id)
    return wall ? { wall } : {}
  }
  const flags = rowsBy(seeds.flagMarks, 'flag')
  const fences = new Map(seeds.fences.map((row) => [row.id, fenceOf(seeds, row)]))
  const tanks = rowsBy(seeds.tankMarks, 'tank')
  const houses = new Map(seeds.houses.map((row) => [row.plan, row]))
  const [houseWalls, colours, marks] = [
    rowsBy(seeds.houseWalls, 'plan'),
    rowsBy(seeds.houseColours, 'plan'),
    rowsBy(seeds.houseMarks, 'plan'),
  ]
  const houseOf = (plan?: string): TownLook['house'] => {
    const house = houses.get(plan)
    const looks = new Map<string, Record<string, string>>()
    for (const { look = '', part = '', colour = '' } of colours(plan))
      looks.set(look, { ...looks.get(look), [part]: colour })
    return {
      wide: Number(house?.wide),
      high: Number(house?.high),
      roof: Number(house?.roof),
      ...(house?.flat && { flat: true }),
      looks: [...looks]
        .sort(([a], [b]) => Number(a) - Number(b))
        .map(([look, colours]) => ({
          colours,
          ...wallNamed(houseWalls(plan).find((each) => each.look === look)?.wall),
        })),
      front: marks(plan).map(shapeOf),
    }
  }
  return Object.fromEntries(
    seeds.townLooks
      .filter(({ plan = '' }) => names.includes(plan))
      .map((row) => [
        row.plan,
        {
          home: [row.home ?? '', row.home_shade ?? ''],
          roof: [row.roof ?? '', row.roof_shade ?? ''],
          fence: fences.get(row.fence) as Fence,
          ...wallNamed(row.wall),
          ...(row.chimney && {
            chimneys: { colour: row.chimney, pots: Number(row.pots), pot: row.pot ?? '' },
          }),
          ...(row.tank && { tank: tanks(row.tank).map(shapeOf) }),
          flag: flags(row.flag).map(shapeOf),
          house: houseOf(row.plan),
        },
      ]),
  )
}

/** The colours of something's parts, for each of its looks in order */
function paintOf(rows: Record<string, string>[], column: string) {
  const colours = rowsBy(rows, column)
  return (id?: string): Record<string, string>[] => {
    const looks: Record<string, string>[] = []
    for (const { look, part = '', colour = '' } of colours(id))
      looks[Number(look)] = { ...looks[Number(look)], [part]: colour }
    return looks
  }
}
function buildingsOf(seeds: Seeds): Record<string, Building> {
  const looks = paintOf(seeds.buildingColours, 'building')
  const marks = rowsBy(seeds.buildingMarks, 'building')
  return Object.fromEntries(
    seeds.buildings.map((row) => [
      row.id,
      {
        wide: Number(row.wide),
        high: Number(row.high),
        roof: Number(row.roof),
        reach: Number(row.reach),
        ...(row.flat && { flat: true }),
        ...(row.door && { door: Number(row.door) }),
        ...(row.home && { home: true }),
        ...(row.plain && { plain: true }),
        ...(row.sign && {
          sign: {
            words: row.sign,
            wide: Number(row.sign_wide),
            up: Number(row.sign_up),
            back: row.sign_back ?? '',
            ink: row.sign_ink ?? '',
          },
        }),
        looks: looks(row.id),
        marks: marks(row.id).map(shapeOf),
      },
    ]),
  )
}
const reachOf = (row: Record<string, string>): StreetThing['reach'] => [
  Number(row.left_reach),
  Number(row.up_reach),
  Number(row.right_reach),
  Number(row.down_reach),
]
function sceneryOf(seeds: Seeds): Record<string, Scenery> {
  const marks = rowsBy(seeds.sceneryMarks, 'thing')
  return Object.fromEntries(
    seeds.scenery.map((row) => {
      const looks: Shape[][] = []
      for (const mark of marks(row.id))
        looks[Number(mark.look)] = [...(looks[Number(mark.look)] ?? []), shapeOf(mark)]
      return [
        row.id,
        {
          reach: reachOf(row),
          ...(row.cover_across && {
            cover: [Number(row.cover_across), Number(row.cover_down), Number(row.cover_up)],
          }),
          ...(row.spreads && { spreads: true }),
          ...(row.turns && { turns: true }),
          looks,
        },
      ]
    }),
  )
}
function streetOf(seeds: Seeds): Record<string, StreetThing> {
  const looks = paintOf(seeds.streetColours, 'thing')
  const marks = rowsBy(seeds.streetMarks, 'thing')
  return Object.fromEntries(
    seeds.streetThings.map((row) => [
      row.id,
      {
        reach: reachOf(row),
        beside: Number(row.beside),
        ...(row.small && { small: true }),
        ...(row.hides && { hides: true }),
        ...(row.flag_x && { flag: [Number(row.flag_x), Number(row.flag_y)] }),
        ...(row.words && {
          words: {
            text: row.words,
            x: Number(row.words_x),
            y: Number(row.words_y),
            size: Number(row.words_size),
            fill: row.words_colour ?? '',
          },
        }),
        looks: looks(row.id),
        marks: marks(row.id).map(shapeOf),
      },
    ]),
  )
}
function wallOf({ kind, light = '', dark = '', ...row }: Record<string, string>): Wall {
  const [high, wide, alpha] = [Number(row.high), Number(row.wide), Number(row.alpha)]
  if (kind === 'blocks') return { kind, high, wide, light, dark }
  return kind === 'courses' ? { kind, high, wide, dark, alpha } : { kind: 'patches', dark, alpha }
}
function shapeOf(row: Record<string, string>): Shape {
  const { d = '', fill = '', stroke, shade } = row
  if (shade) return { fill, shade, body: [d], dx: Number(row.dx), dy: Number(row.dy) }
  const alpha = row.alpha ? { alpha: Number(row.alpha) } : {}
  return stroke ? { stroke, d, width: Number(row.width), ...alpha } : { fill, d, ...alpha }
}

/** Where you can walk from each map, for a list of ways */
export function waysFrom(rows: Record<string, string>[]) {
  const key = (edition = '', map = '') => `${edition}/${map}`
  const own = new Map<string, MapSeed['nextTo']>()
  for (const { edition, map, to = '', side, along } of rows) {
    const found = own.get(key(edition, map)) ?? []
    own.set(key(edition, map), found)
    found.push({ to, side: side as Side, along: Number(along) })
  }
  return ({ edition, id }: Record<string, string>) => own.get(key(edition, id)) ?? []
}

/** A map's edition is one more than the last one that was put away. */
const editionOf = ({ before }: Seeds, { id }: Record<string, string>) =>
  1 + Math.max(0, ...before.filter((row) => row.id === id).map((row) => Number(row.edition)))

const mapOf = (
  row: Record<string, string>,
  edition: number,
  nextTo: MapSeed['nextTo'],
  sea: string[],
): MapSeed => ({
  id: row.id ?? '',
  part: row.part ?? '',
  name: row.name ?? '',
  biome: row.biome ?? '',
  sea: sea.join(''),
  size: row.size as MapSeed['size'],
  at: [Number(row.lon), Number(row.lat)],
  nextTo,
  ...(edition > 1 && { edition }),
  ...(row.growth && { growth: Number(row.growth) }),
})
