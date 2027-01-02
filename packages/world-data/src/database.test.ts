import { expect, test } from 'vitest'
import { createDatabase } from './database.ts'
import { readSchema, readTable } from './read.ts'

/** The real data, with some more lines in one table */
const withMore = (table: string, ...more: Record<string, string>[]) =>
  createDatabase(readSchema(), (name) => [...readTable(name), ...(name === table ? more : [])])

const lion = { animal: 'lion', place: 'KE' }
const fox = { id: 'moon-fox', name: 'Moon fox', scientific_name: '', group: 'Mammal' }
const rest = { kind: 'Legendary', rarity: 'Rare', points: '100', shore: '', lives_in: '' }

test('gives back what’s in the files, in the same order', () => {
  const { all, tables } = withMore('')
  expect(tables).toContain('animal_biomes')
  for (const table of tables) {
    const same = (rows: Record<string, string>[]) =>
      rows.map((row) =>
        Object.fromEntries(
          Object.entries(row).map(([name, value]) => [
            name,
            /^(lon|lat|shy|cm|hour|pure|rough|loud)$/.test(name) && value ? Number(value) : value,
          ]),
        ),
      )
    expect(same(all(table)), table).toMatchObject(same(readTable(table)))
  }
})

test('takes a new animal', () => {
  expect(
    withMore('animals', { ...fox, ...rest })
      .all('animals')
      .at(-1),
  ).toMatchObject(fox)
})

test.each([
  ['a landscape that isn’t there', 'animal_biomes', { animal: 'lion', biome: 'the-moon' }],
  ['an animal that isn’t there', 'animal_places', { animal: 'moon-fox', place: 'KE' }],
  [
    'trees with no space between',
    'biome_growth',
    { biome: 'desert', spacing: '0', cover: '1', lakes: '1', river: '0', rocks: '1' },
  ],
  ['rain more often than always', 'landscape_weather', { land: 'inshore', wet: '2', fog: 'yes' }],
  [
    'a colour in no season',
    'landscape_colours',
    { land: 'fen', season: 'monsoon', part: 'leaf', colour: '#000000' },
  ],
  ['the same link twice', 'animal_places', { animal: 'lion', place: 'KE' }],
  ['a landscape for the wild', 'wild_land', { animal: 'lion', place: 'KE', land: 'the-moon' }],
  ['a habit in a country it isn’t in', 'wild_homes', { animal: 'lion', place: 'GB', home: 'open' }],
  ['a time it doesn’t know', 'wild_active', { animal: 'lion', place: 'KE', time: 'noon' }],
  [
    'a way to a map that isn’t there',
    'map_ways',
    { map: 'KE-01', to: 'KE-99', side: 'N', along: '50' },
  ],
  ['a way to itself', 'map_ways', { map: 'KE-01', to: 'KE-01', side: 'N', along: '50' }],
  ['a way out at a corner', 'map_ways', { map: 'KE-01', to: 'GB-ENG-01', side: 'N', along: '95' }],
  ['a flight to nowhere', 'routes', { id: 'x', from: 'KE-T1', to: 'KE-T99', kind: 'flight' }],
  [
    'a stop in a town that isn’t there',
    'route_stops',
    { route: 'fly-london-nairobi', n: '1', town: 'AE-T99' },
  ],
  [
    'a stop that’s in a town and also somewhere else',
    'route_stops',
    { route: 'fly-london-nairobi', n: '1', town: 'AE-T1', lon: '1', lat: '1' },
  ],
  ['a stop that isn’t anywhere', 'route_stops', { route: 'fly-london-nairobi', n: '1' }],
  ['a plant on a map that isn’t there', 'plant_maps', { plant: 'ash', map: 'GB-99', grows: 'yes' }],
  [
    'a shape that’s filled and a line',
    'landmark_marks',
    { landmark: 'broch', n: '99', d: 'M0 0', fill: '#000000', stroke: '#000000', width: '1' },
  ],
  [
    'a wall of bricks with no size',
    'walls',
    { id: 'x', kind: 'courses', dark: '#000', alpha: '1' },
  ],
  ['two hats at once', 'kit_wear', { kit: 'safari', part: 'hat', value: 'cap' }],
  ['a group of animals that isn’t there', 'animals', { ...fox, ...rest, group: 'Robot' }],
  ['words for an unknown animal', 'animal_words', { animal: 'x', together: 'pride' }],
  ['an animal’s words without any', 'animal_words', { animal: 'red-fox' }],
  ['a shelf that isn’t there', 'shelf_kit', { kit: 'small-boat', shelf: 'x' }],
  ['a thing on two shelves', 'shelf_kit', { kit: 'hide', shelf: 'dry' }],
  ['a start in a town that isn’t there', 'start_towns', { town: 'x' }],
  ['a start with an animal nobody made', 'start_animals', { town: 'KE-T1', animal: 'x' }],
  ['a start with something nobody made', 'start_kit', { kit: 'x' }],
  [
    'a focus box that isn’t anywhere',
    'viewfinder_marks',
    {
      camera: 'first-camera',
      n: '9',
      kind: 'box',
      size: '9',
      colour: '#ffffff',
      alpha: '1',
      width: '1',
    },
  ],
  ['kit that flies', 'kit_effects', { kit: 'hide', effect: 'flies' }],
  ['an effect of kit that isn’t there', 'kit_effects', { kit: 'x', effect: 'hides' }],
  ['clothes nobody can draw', 'kit_wear', { kit: 'quiet-boots', part: 'hat', value: 'x' }],
  [
    'clothes that do something but aren’t there',
    'wear_effects',
    { part: 'feet', value: 'x', effect: 'rain' },
  ],
  ['a hat in a cloth that isn’t there', 'look_options', { part: 'hatColour', id: 'x', cloth: 'x' }],
  [
    'a cloth by another name',
    'look_options',
    { part: 'top', id: 'straw', cloth: 'straw', name: 'Hay' },
  ],
  ['a look with no name', 'look_options', { part: 'hat', id: 'x' }],
  [
    'patches on a coat that isn’t there',
    'look_patches',
    { part: 'coat', option: 'x', n: '1', colour: '#ffffff' },
  ],
  ['a height that isn’t any size', 'look_options', { part: 'height', id: 'x', name: 'X' }],
  [
    'a hat that covers ears',
    'look_options',
    { part: 'hat', id: 'x', name: 'X', covers_ears: 'yes' },
  ],
  ['clothes that fly', 'wear_effects', { part: 'feet', value: 'waders', effect: 'flies' }],
  ['a title for no quest', 'quest_titles', { story: 'x', n: '1', title: 'Lost' }],
  ['a first step twice', 'quest_steps', { story: 'dark', n: '1', words: 'Go' }],
  [
    'a fish that gets hooked too often',
    'rarities',
    {
      id: 'x',
      odds: '1',
      hooked: '101',
      soonest_bite: '1',
      longer_bite: '1',
      known_for: '0',
      quest_bonus: '0',
    },
  ],
  ['a rail on no fence', 'fence_rails', { fence: 'x', n: '1', across: '30', away: '30' }],
  ['a stone in no fence', 'fence_stones', { fence: 'x', n: '1', colour: '#ffffff' }],
  [
    'a stone wall with nothing between its stones',
    'fences',
    { id: 'x', kind: 'stones', wood: '#ffffff', gate_grass: '#ffffff' },
  ],
  ['a shape on no tank', 'tank_marks', { tank: 'x', n: '1', d: 'M0 0z', fill: '#fff' }],
  [
    'an animal that lives on the moon',
    'wild_homes',
    { animal: 'red-fox', place: 'GB', home: 'moon' },
  ],
  ['somewhere to live that the game can’t look in', 'homes', { id: 'moon', words: 'on the moon' }],
  ['a shape in no picture', 'picture_marks', { picture: 'x', n: '1', d: 'M0 0z', fill: '#fff' }],
  ['a colour darker than black', 'dyes', { id: 'x', darker: '2' }],
  [
    'kit that nobody has drawn',
    'kit',
    { id: 'x', kind: 'tool', name: 'X', price: '1', about: 'X' },
  ],
  ['a shape on no building', 'building_marks', { building: 'x', n: '1', d: 'M0 0z', fill: '#fff' }],
  [
    'something in the street that isn’t drawn',
    'plan_things',
    { plan: 'london', thing: 'x', x: '1', y: '1' },
  ],
  ['an old plan that isn’t there', 'towns_before', { edition: '2', town: 'KE-T1', plan: 'x' }],
  [
    'a shape on no scenery',
    'scenery_marks',
    { thing: 'x', look: '0', n: '1', d: 'M0 0z', fill: 'rock' },
  ],
  ['a reward for nothing the game knows', 'rewards', { id: 'x', amount: '1', about: 'Luck' }],
  ['a price below nothing', 'prices', { id: 'x', coins: '-1', about: 'Free money' }],
  [
    'a picture of an unknown animal',
    'view_animals',
    { view: 'KE-T1', animal: 'x', x: '1', y: '1' },
  ],
  [
    'an animal kept to a map that isn’t there',
    'wild_maps',
    { ...lion, map: 'KE-99', lives: 'yes' },
  ],
  ['a line with two maps', 'wild_maps', { ...lion, map: 'KE-01', town: 'KE-T1', lives: 'yes' }],
  ['an animal met nowhere', 'wild_met', { ...lion }],
  ['a colour that isn’t one', 'wild_colours', { ...lion, n: '9', colour: 'golden' }],
  ['the same feature twice', 'plant_looks', { plant: 'ash', feature: 'trunk', value: 'twisted' }],
  [
    'an achievement for an unknown animal',
    'achievement_animals',
    { achievement: 'x', animal: 'y' },
  ],
  ['a fifth side of a map', 'map_sea', { map: 'KE-01', side: 'X' }],
  ['a habit of an animal that’s silent', 'call_habits', { animal: 'x', often: '1' }],
  ['a call at a time that isn’t one', 'call_times', { animal: 'lion', time: 'noon' }],
  [
    'a call from an unknown animal',
    'sound_notes',
    { animal: 'x', n: '1', pitches: '9', ms: '9', gap: '0' },
  ],
  [
    'a pitch that isn’t a number',
    'sound_notes',
    { animal: 'lion', n: '99', pitches: 'high', ms: '9', gap: '0' },
  ],
  ['a note that isn’t one', 'call_notes', { animal: 'lion', n: '99', pitches: 'H4', beats: '1' }],
  [
    'a call on a missing instrument',
    'calls',
    { animal: 'red-fox', instrument: 'kazoo', tempo: '60' },
  ],
  ['an animal with no id', 'animals', { ...fox, ...rest, id: '' }],
  ['a rarity it doesn’t know', 'animals', { ...fox, ...rest, rarity: 'Quite rare' }],
  ['points that aren’t a number', 'animals', { ...fox, ...rest, points: 'lots' }],
])('refuses %s, and says which line', (_, table, line) => {
  expect(() => withMore(table, line)).toThrow(`${table} can't have`)
})
