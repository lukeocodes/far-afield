import type { Callnote } from '@far-afield/callnote/types'

/** The files the page asks for. `read.ts` makes them from the seeds. */

/** Longitude, then latitude. */
export type LonLat = [number, number]

/** Shapes that share their borders. See https://github.com/topojson/topojson-specification */
export type Topology = {
  transform: { scale: [number, number]; translate: [number, number] }
  arcs: number[][][]
  objects: {
    shapes: {
      geometries: (
        | { type: 'Polygon'; id: string; arcs: number[][] }
        | { type: 'MultiPolygon'; id: string; arcs: number[][][] }
      )[]
    }
  }
}

export type PlaceSeed = {
  id: string
  name: string
  at: LonLat
  maps: number
  open: boolean
  /** How many kinds of animal live there, if it's open */
  animals?: number
}
/** `nation` is the name of the part of its country it's in, such as Wales, if it has one */
/** Where everything goes in a town. All of it's counted in tiles, from the top left. */
export type Plan = {
  size: number
  /** The side the sea's on, and the first tile of it. It's only wet if boats leave from there */
  sea?: { side: 'N' | 'E' | 'S'; at: number }
  /** A small lake: its middle, and how far it reaches across and down */
  loch?: [x: number, y: number, rx: number, ry: number]
  /** Somewhere with too much wind for many trees */
  bare?: true
  /** Trees can grow in front of what's in its street */
  overgrown?: true
  /** Paved from one corner to another */
  streets: [x0: number, y0: number, x1: number, y1: number][]
  /** Each building's left side, and the row it stands on. Its door opens on the row below */
  buildings: [id: string, x: number, row: number][]
  /** What's in the street. Some things come in a few kinds */
  street: [kind: string, x: number, y: number, scale?: number, look?: number][]
  /** Fields, by the grass inside their fences, and the side their gate's on */
  pens: [x0: number, y0: number, x1: number, y1: number, gate: 'N' | 'S'][]
  /** The row of the road out, which is always to the west */
  out: number
  start: [x: number, y: number]
}

/** A shape in a drawing, as `Mark` in the drawing package has it */
export type Shape =
  | { fill: string; d: string; alpha?: number }
  | { stroke: string; d: string; width: number; alpha?: number }
  | { fill: string; shade: string; body: string[]; dx: number; dy: number; over?: Shape[] }
/** What a town's famous for. It stands on 0, and it's drawn from its left edge */
export type Landmark = {
  wide: number
  high: number
  /** People walk under it, and only its feet stand in the way */
  arch?: true
  marks: Shape[]
}

/** What's drawn on the front of something: shapes in a colour, or in the name of a part that has one */
type Painted = {
  /** The colours of its parts in each look */
  looks: Record<string, string>[]
  marks: Shape[]
}
/** A building that any town can have. It stands on 0, and it's drawn from its left edge */
export type Building = Painted & {
  wide: number
  /** How high its walls are, how far back its roof goes, and how far up the drawing does */
  high: number
  roof: number
  reach: number
  flat?: true
  /** How far along its door is, if people can go in */
  door?: number
  /** It has the town's colours for a home */
  home?: true
  /** It has its own walls and roof, whatever the town's are like */
  plain?: true
  sign?: { words: string; wide: number; up: number; back: string; ink: string }
}
/** Something that stands in a street. Its foot is at 0, 0 */
export type StreetThing = Painted & {
  /** How far its drawing goes: left, up, right and down */
  reach: [left: number, up: number, right: number, down: number]
  /** How many tiles each side of its middle it stands on */
  beside: number
  /** Nobody minds if a tree hides it */
  small?: true
  /** It hides an animal behind it */
  hides?: true
  /** Where the town's flag flies from */
  flag?: [x: number, y: number]
  words?: { text: string; x: number; y: number; size: number; fill: string }
}

/** What stands on any map besides plants, such as a rock */
export type Scenery = {
  reach: StreetThing['reach']
  /** The part that hides an animal: half its width and height, and how high up its middle is */
  cover?: [across: number, down: number, up: number]
  /** There's more of it past the edge of the map */
  spreads?: true
  /** Its second look is its first, pointing the other way */
  turns?: true
  /** The shapes of each look, in the names of colours that landscapes have */
  looks: Shape[][]
}

/** What a wall looks like close up: lines of mortar, blocks of stone, or patches in thin plaster */
export type Wall =
  | { kind: 'courses'; high: number; wide: number; dark: string; alpha: number }
  | { kind: 'blocks'; high: number; wide: number; light: string; dark: string }
  | { kind: 'patches'; dark: string; alpha: number }
/** What's round a field. Its gate is always wood, with grass showing through */
export type Fence = { wood: string; gateGrass: string } & (
  | {
      kind: 'rails' | 'poles'
      /** What grows along the bottom */
      grass: string
      /** How high up each is, from the top, on a length that goes across and one that goes away */
      rails: [across: number, away: number][]
    }
  | { kind: 'stones'; gap: string; stones: string[] }
)
/** What makes one town look different from another. Each pair of colours is lit, then in shadow */
export type TownLook = {
  /** The player's own home */
  home: [string, string]
  roof: [string, string]
  /** What's round its fields */
  fence: Fence
  wall?: Wall
  chimneys?: { colour: string; pots: number; pot: string }
  /** The water tank on big buildings. The roof's top right corner is at 0, 0 */
  tank?: Shape[]
  flag: Shape[]
  /** The houses nobody can go into */
  house: {
    wide: number
    high: number
    /** How far back its roof goes */
    roof: number
    flat?: true
    /** The colours of its parts in each look, and what shows on its walls */
    looks: { colours: Record<string, string>; wall?: Wall }[]
    /** Each is in a colour, or in the name of a part that has one */
    front: Shape[]
  }
}

export type TownSeed = {
  id: string
  map: string
  name: string
  nation: string
  /** What to call it. A camp is somewhere nobody lives */
  kind: 'city' | 'town' | 'village' | 'camp'
  at: LonLat
  /** Its streets and its looks, by the name of its plan */
  plan?: string
  /** What it's famous for, which its plan has a drawing of */
  landmark?: string
  /** Its own sea and landscape, if they aren't its map's */
  sea?: string
  grows?: string
}
/** A way of getting from one town to another */
export type Travel = 'flight' | 'train' | 'road' | 'ferry'
/** What one looks like, by its name in `pictures`, and where that picture is facing */
export type Vehicle = { picture: string; faces: 'up' | 'right' }
/** Somewhere a route stops on the way, and how it goes on from there if that's different. It has no
 * name if it's only where the route turns */
export type Stop = { name: string; at: LonLat; onward?: Travel }
export type RouteSeed = {
  from: string
  to: string
  kind: 'flight' | 'train' | 'ferry'
  /** In order, from `from` to `to`. It isn't there if it goes straight there */
  via?: Stop[]
}
export type BiomeSeed = { id: string; name: string; colour: string }
/** What a landscape or a kind of sea is like */
export type Landscape = {
  /** How often it rains, from 0 to 1 */
  wet: number
  /** How many degrees colder it is for being high up */
  cooler?: number
  /** It never has fog */
  clear?: true
  /** In each season, and in `all` of them. Landscapes that aren't in open places only have ground */
  colours: Record<string, Record<string, string>>
  /** Only landscapes in open places have one */
  growth?: Growth
  /** How it grew in older editions, for the maps that had them */
  growthBefore?: Record<string, Growth>
}
/** How a landscape grows. Numbers are out of 255 unless they say otherwise. */
export type Growth = {
  /** Tiles between trees */
  spacing: number
  /** How much of the land has trees on it */
  cover: number
  /** How much of the land is lakes and ponds */
  lakes: number
  /** How wide rivers are. 0 is none */
  river: number
  /** Out of 1,000 */
  rocks: number
  /** Out of 1,000 */
  bushes?: number
  /** How often there's a tree out in the open, where one could stand. Out of 100 */
  lone?: number
  /** What's thick round the edge. Woods, if it doesn't say */
  edge?: 'bushes' | 'rocks'
  /** How much of the land is bare rock and boulders */
  crags?: number
  /** What the land falls into the sea over, between its coves */
  cliffs?: 'chalk' | 'rock'
  /** Tiles across each field. Hedges go round them, with a gap for a gate */
  fields?: number
  /** Whether paths cross the water to anywhere big that it cuts off */
  bridges?: true
}
/** Where to read about something: a Wikipedia title, and for a wild animal its scientific name */
export type Article = { title: string; wild?: string }
export type Side = 'N' | 'E' | 'S' | 'W'
export type MapSeed = {
  id: string
  size: 'small' | 'medium' | 'large'
  /** Its middle, which sets where the sun is */
  at: LonLat
  /** The nation or region it's in, if it has one */
  part: string
  name: string
  biome: string
  /** The sides that are sea, such as `NE` for north and east */
  sea: string
  /** Maps you can walk to, the side they're on, and how far along it out of 100 */
  nextTo: { to: string; side: Side; along: number }[]
  /** Which edition of the map it is, if it's been redrawn. Photos keep the one they were taken on */
  edition?: number
  /** What's round its fields, if it has any, and how many in every so many have it */
  edges?: { fence: string; hedge: boolean; many: number }[]
  /** Which edition of its landscape's growth it had, if that isn't the newest */
  growth?: number
}

/** An animal in one place: what it is, and how to find it there */
export type AnimalFacts = {
  id: string
  place: string
  name: string
  scientific: string
  group: string
  rarity: Rarity
  points: number
  /** `walk`, `binoculars`, `rod` or `boat` */
  seen: string
  /** Landscapes, and `coast` or `town` */
  land: string[]
  /** The kinds of spot it's found in */
  home: string[]
  /** `any`, `day`, `night` or `dusk`, which is dawn as well */
  active: string[]
  season: string[]
  /** How many keep together */
  herd: number
  /** How strong a rod it takes to land it */
  fight: number
  /** How easily it's frightened. 1 is ordinary */
  shy: number
  /** Its length or its height, whichever is more */
  cm: number
  look: string
  colours: string[]
  /** The starts of ids of maps it's on, or with a `-`, that it isn't */
  maps: string[]
  /** What it sounds like, unless it's silent */
  call?: Callnote
  /** How many metres away it can be heard. It's only known for low ones, which carry */
  far?: number
  /** How it calls from far off, if people know a place by it or it only calls at some times */
  habit?: Habit
}
/** Left, top, right and bottom */
type Box = [number, number, number, number]
/** An animal, with how much room its drawing takes up */
export type AnimalSeed = AnimalFacts & {
  box: Box
  /** How the rest of a group look, if it isn't the same */
  partner?: { look: string; box: Box }
}
export type Habit = {
  /** How often it's picked, next to the others */
  often: number
  /** Seconds before the same one calls again */
  rest?: number
  /** Heard from a boat near the shore as well */
  boat?: true
  /** The only times of day and seasons that it calls, or none if it's whenever it's about */
  times: string[]
  seasons: string[]
}
/** A tree or a bush, and where in a place it really grows */
export type PlantSeed = {
  id: string
  name: string
  scientific: string
  /** Read by `packages/drawing/src/living.ts`, with colours for bark, leaves, blossom, fruit and autumn */
  look: string
  colours: string[]
  biomes: string[]
  /** The maps it's on, or with a `!`, that it isn't. None means all of them */
  maps: string[]
  /** `wild`, `water` for beside it, and `town` */
  where: string[]
  /** How many there are, next to the others */
  many: number
}
/** What being this rare means */
export type RaritySeed = {
  id: Rarity
  /** How often an animal is this rare, out of 10,000 */
  odds: number
  /** How many out of 100 of its bites are hooked, the soonest in seconds, and how many more it might take */
  bites: [hooked: number, soonest: number, more: number]
  /** How much likelier it is to be one that an area is known for */
  knownFor: number
  /** Coins on top for a quest to find one */
  questBonus: number
  /** Anybody could go out and find one */
  everyday: boolean
  /** People tell stories about seeing one */
  rumoured: boolean
  inQuests: boolean
  /** Nobody's told about it until they've found one */
  secret: boolean
}

export type Rarity = 'Common' | 'Uncommon' | 'Rare' | 'Very rare' | 'Once in a lifetime'

export type KitSeed = {
  id: string
  shop: string
  kind: string
  name: string
  price: number
  about: string
  /** A camera's or a lens's shortest and longest zoom */
  mm: [number, number]
  /** A rod's or a boat's strength, or the photos on a roll */
  strength: number
  /** For clothes: what someone looks like in them, as in `people`. An outfit has several pieces */
  wear: Record<string, string>
  /** Its picture, as in `pictures`. Clothes have one for each piece */
  picture?: string
}
/** One thing someone can choose about a part of how they look */
export type LookOption = {
  id: string
  name: string
  colour?: string
  /** The only colour it comes in */
  own?: string
  /** The colours of the patches all over it, and how big they are next to the usual */
  patches?: { colours: string[]; size: number }
  /** What it looks like by itself, as in `pictures` */
  picture?: string
  /** How tall a height is, where 1 is middling, or how far a chest comes out */
  size?: number
  build?: Build
  /** Hair that goes over someone's ears, and hair with a scarf or beads in it */
  coversEars?: true
  scarf?: true
  /** Dyed hair, which few people who are made by chance have */
  treat?: true
  /** Where it goes among the choices, if that isn't where it is in the list */
  place?: number
}
/** How wide someone is from the front, and how deep they are from the side */
export type Build = Record<
  'shoulders' | 'chest' | 'waist' | 'hips' | 'chestDeep' | 'waistDeep' | 'hipsDeep',
  number
>
export type LookPart = {
  name: string
  kind: 'body' | 'head' | 'clothes'
  /** The first is what someone has if nobody says */
  options: LookOption[]
  /** Any number of these go together */
  many?: true
  /** The part that says what colour this one is */
  dye?: string
}
/**
 * Every way someone can look, by the part of them. They choose all but their clothes when they
 * start, and clothes are things to own.
 */
export type People = Record<string, LookPart>
/** A line that a camera shows over the photo before it's taken */
export type ViewfinderMark = {
  kind: 'frame' | 'corners' | 'thirds' | 'box' | 'cross' | 'ring' | 'split'
  /** For a box, how far it is from the middle, from −1 to 1 */
  at: [x: number, y: number]
  size: number
  colour: string
  alpha: number
  width: number
}
/** What owning a thing does. `kit_effects` in the schema says what each one means */
export type KitEffect =
  | 'film'
  | 'far-off'
  | 'close-up'
  | 'small-birds'
  | 'bites'
  | 'hides'
  | 'lights'
  | 'cycles'
  | 'abroad'
export type KitEffectSeed = { kit: string; effect: KitEffect }
/** What clothes do while someone has them on */
export type WearEffect = 'quiet' | 'blends-in' | 'rain' | 'water'
export type WearEffectSeed = { part: string; value: string; effect: WearEffect }
export type JobSeed = { id: string; text: string; rule: string; pay: number }
export type AchievementSeed = {
  id: string
  name: string
  about: string
  rule: string
  /** Clothes that come with it, and can't be bought */
  gift: string
}
/** A sea you can reach from a town, and the size of boat it needs */
export type SeaSeed = {
  id: string
  town: string
  name: string
  reach: 'inshore' | 'offshore'
  sea: string
  at: LonLat
  boat: number
}

/** A picture of a town's countryside or of a sea, for anywhere that sells the way there */
export type ViewSeed = {
  id: string
  map: string
  day: number
  hour: number
  /** The least it has to show of the map */
  wide: number
  tall: number
  /** What's in it, and how far from its middle. They face right unless they're turned round */
  animals: { id: string; x: number; y: number; flip: boolean }[]
  /** A line about a town */
  about: string
}

/** Something that's plucked or struck */
export type Pluck = 'harp' | 'lyre' | 'oud' | 'bars'
/** Anything that can hold a note */
export type Held = 'flute' | 'reed' | 'pipes' | 'voices'

type Style = {
  /** The note everything comes home to, as a MIDI number */
  root: number
  /** Seconds for the shortest step */
  step: number
  /** Turns it up or down, so they all come out about as loud as each other */
  level: number
}
/** A slow air: a melody in phrases, over chords */
export type Air = Style & {
  kind: 'air'
  /** Each is seven notes, in semitones above the root. A piece picks one and stays in it */
  modes: number[][]
  /** Which of the seven the melody uses */
  pool: number[]
  /** Steps in a bar, and ways to fill one */
  bar: number
  rhythms: number[][]
  /** The chord for each bar of a phrase, as notes of the mode */
  chords: number[][]
  /** What carries the melody */
  lead: Held | Pluck
  /** What plays the chords, if anything does */
  under?: Held | 'harp'
  drone?: boolean
  /** Steps with a soft drum and a shaker, even out in the country */
  beat?: { drum: number[]; shaker: number[] }
  /** Who sings every other bar back to whoever's leading */
  answers?: Held
  /** How often a long note gets a quick one before it, from 0 to 1 */
  graces: number
  /** Its tunes start high and fall, like a call across a valley */
  falls?: boolean
}
/** A pattern that goes round and round, with two hands that fit between each other */
export type Round = Style & {
  kind: 'round'
  plucked: Pluck
  /** Semitones above the root. The tune's in the lower ones and the decoration's in the higher */
  low: number[]
  high: number[]
  /** Which of the 12 steps each hand can play on */
  lows: number[][]
  highs: number[][]
  drum: number[]
  bell: number[]
}
export type Tradition = Air | Round

/** How a landscape changes the music */
export type Mood = {
  /** How many of the notes are played, from 0 to 1 */
  full: number
  /** How fast. 1 is as written */
  pace: number
  /** Semitones up or down */
  shift: number
  /** How far away the walls are, from 0 to 1 */
  echo: number
  drone?: boolean
  drums?: boolean
  night?: boolean
}

export type Music = {
  traditions: Record<string, Tradition>
  /** Which one each area has, by the start of the ids of its maps and towns */
  homes: Record<string, string>
  /** By landscape, and for towns and each kind of sea */
  moods: Record<string, Mood>
}

/** The words for animals */
export type Words = {
  /** What to call several of each group, and how one feels */
  groups: Record<string, { together: string; feels: string }>
  /** By an animal's id, if it has words of its own */
  animals: Record<string, { together?: string; one?: string }>
  /** By the word at the end of a name, if it doesn't just get an s */
  plurals: Record<string, string>
  /** First words of names that keep their capital */
  proper: string[]
  /** Names of places that have `the` before them in a sentence */
  the: string[]
  /** Where to look for an animal, by its `home`, such as `in long grass` */
  homes: Record<string, string>
  /** When to look, by its `active` */
  times: Record<string, string>
  /** What to call several of each kind of town, in the order a heading lists them */
  towns: { kind: string; several: string }[]
  /** The names of habitats that aren't landscapes */
  habitats: Record<string, string>
}

/** What a quest says, with words to fill in such as `{animal}` */
export type QuestWords = {
  /** One of these, by chance */
  titles: string[]
  story: string
  steps: string[]
  /** Coins on top of what every quest pays */
  bonus: number
}

/** What people earn. `rewards.csv` says what each one is */
export type Rewards = Record<
  | 'start'
  | 'new-species'
  | 'tenth-species'
  | 'again'
  | 'wanted-species'
  | 'wanted-group'
  | 'first-quest'
  | 'quest'
  | 'quest-step'
  | 'quest-leg',
  number
>

export type WorldFile = {
  places: PlaceSeed[]
  /** Areas whose status isn't settled. They belong to no place. */
  areas: { id: string; label: string }[]
  biomes: BiomeSeed[]
  /** The middles of the maps in each landscape, so that any land can be drawn roughly: lon, lat, lon,
   * lat… Older releases don't have any */
  spots?: Record<string, number[]>
  /** What each landscape is like, and each kind of sea, by its id */
  landscapes: Record<string, Landscape>
  towns: TownSeed[]
  /** The town where a game begins in each country, and a few animals to meet there. Older releases
   * don't have any */
  starts?: { town: string; country: string; animals: string[] }[]
  /** The streets of towns, by the names of their plans */
  plans: Record<string, Plan>
  /** The plans that towns had before they were laid out again, for the photos taken there */
  plansBefore: Record<string, Plan>
  townsBefore: { edition: number; town: string; plan: string }[]
  /** Each landmark, by its name in those plans */
  landmarks: Record<string, Landmark>
  /** How each town looks, by the name of its plan */
  townLooks: Record<string, TownLook>
  buildings: Record<string, Building>
  street: Record<string, StreetThing>
  scenery: Record<string, Scenery>
  music: Music
  words: Words
  routes: RouteSeed[]
  /** Older releases don't have any */
  vehicles?: Partial<Record<string, Vehicle>>
  seas: SeaSeed[]
  views: ViewSeed[]
  people: People
  /** Things to own, each in a square 64 across. Clothes name `dyes` in place of their colours */
  pictures: Record<string, Shape[]>
  /** How much darker than its cloth each part of a piece of clothing is, from 0 to 1 */
  dyes: Record<string, number>
  kit: KitSeed[]
  /** What everybody has when they begin */
  startKit: string[]
  /** The shelves in the outdoor shop, from the top */
  shelves: { name: string; kit: string[] }[]
  /** By camera */
  viewfinders: Record<string, ViewfinderMark[]>
  /** The camera shop's pictures of one deer, at the shortest or the longest zoom of each thing */
  zoomPictures: { kit: string; zoom: 'from' | 'to'; words: string }[]
  kitEffects: KitEffectSeed[]
  wearEffects: WearEffectSeed[]
  /** By the kind of quest */
  quests: Record<string, QuestWords>
  prices: Record<string, number>
  rewards: Rewards
  /** The commonest first */
  rarities: RaritySeed[]
  jobs: JobSeed[]
  achievements: AchievementSeed[]
  outline: Topology
  /** Real minutes for each day in the game */
  minutesPerGameDay: number
  /** What can be round a field */
  fences?: Record<string, Fence>
  /** Whether animals keep to where nothing's in front of them. Data from before they did hasn't got it */
  clearViews?: boolean
  /** Whether people can fish in towns with water. Data from before they could hasn't got it */
  townFishing?: boolean
}

export type OpenPlace<Animal = AnimalSeed> = {
  open: true
  outline: Topology
  nations: { id: string; name: string }[]
  maps: MapSeed[]
  /** Maps as they were before they were redrawn, for the photos that were taken on them */
  before?: MapSeed[]
  animals: Animal[]
  plants: PlantSeed[]
}
export type PlaceFile<Animal = AnimalSeed> = OpenPlace<Animal> | { open: false; outline: Topology }

/** The seeds that both the page and the server play by. */
export type GameData<Animal = AnimalSeed> = {
  world: Omit<WorldFile, 'outline'>
  places: Record<
    string,
    { maps: MapSeed[]; before?: MapSeed[]; animals: Animal[]; plants: PlantSeed[] }
  >
}
/** The same, before the animals are drawn */
export type GameFacts = GameData<AnimalFacts>
