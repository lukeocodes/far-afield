import { gameData } from '@far-afield/drawing/files'
import { TILE } from '@far-afield/world/land'
import { hashOf } from '@far-afield/world/random'
import { articlesFile, readSeeds } from '@far-afield/world-data/read'
import { expect, it } from 'vitest'
import { guideTo, landAt, whereIs } from './data'
import { livesAt, membersOf } from './meet'
import { spotsOn } from './spots'

const seeds = readSeeds()
const guide = guideTo(gameData(seeds))
const towns = [...guide.towns.values()].filter(({ id }) => whereIs(guide, id))
const placeOf = (id: string, edition?: number) => {
  const where = whereIs(guide, id, edition)
  if (!where) throw new Error(`No ${id}`)
  const land = landAt(guide, where)
  return { where, land, spots: spotsOn(where, land) }
}

it('keeps every town as it was for photos from before they had plans', () => {
  // If this changes, old photos are drawn in the wrong street
  const before = towns.map(({ id }) => {
    const { where, land } = placeOf(id, 1)
    // The data from then didn't say to keep to clear views, or to fish in towns
    const spots = spotsOn(where, { ...land, clearViews: false, townFishing: false })
    const things = land.things.map(({ kind, look, x, y }) => [kind, look, x, y])
    return [id, hashOf(JSON.stringify([things, [...land.solid], land.start, spots]))]
  })
  expect(Object.fromEntries(before)).toMatchInlineSnapshot(`
    {
      "GB-ENG-T1": 4143634637,
      "GB-NIR-T1": 801268280,
      "GB-SCT-T1": 493318095,
      "GB-SCT-T2": 3971583058,
      "GB-WLS-T1": 4187700532,
      "KE-T1": 4027358495,
      "KE-T2": 3035143667,
    }
  `)
})

it('gives every open town its own streets, one landmark, and something to read about it', () => {
  const articles = articlesFile(seeds)
  const drawn = towns.map((town) => {
    expect(guide.world.plans[town.plan ?? ''], town.id).toBeDefined()
    expect(town.landmark, town.id).toBeTruthy()
    expect(articles[`landmark/${town.id}`], town.id).toBeDefined()
    const famous = placeOf(town.id).land.things.filter(({ landmark }) => landmark)
    expect(famous.length, town.id).toBe(1)
    return famous[0]?.kind
  })
  expect(new Set(drawn).size).toBe(towns.length)
  for (const { id } of towns)
    expect(
      placeOf(id).land.things.some(({ kind }) => kind === 'stall'),
      `${id} has a market`,
    ).toBe(true)
})

it('makes every open town look like itself, with every part of its houses painted', () => {
  for (const { id, plan = '' } of towns) {
    const { looks } = placeOf(id).land
    expect(looks, plan).toBeDefined()
    expect(looks?.flag.length, plan).toBeGreaterThan(0)
    expect(looks?.house.looks.length, plan).toBeGreaterThan(1)
    const parts = (looks?.house.front ?? [])
      .map((each) => ('stroke' in each ? each.stroke : each.fill))
      .filter((colour) => !colour.startsWith('#'))
    for (const { colours } of looks?.house.looks ?? [])
      expect(Object.keys(colours), plan).toEqual(
        expect.arrayContaining(['wall', 'shade', ...parts]),
      )
  }
})

it('has farm animals in fields, inside the fence, and pets in the streets', () => {
  for (const { id } of towns) {
    const { where, land, spots } = placeOf(id)
    const natives = guide.animalsIn(guide.placeOf(id))
    const fields = spots.filter(({ kind }) => kind === 'pen')
    expect(fields.length, id).toBe(land.pens?.length)
    expect(fields.length, id).toBeGreaterThan(1)
    expect(spots.filter(({ kind }) => kind === 'pet').length, id).toBeGreaterThan(1)
    const farm = livesAt(natives, where, 'pen', 'night', 20)
    // So that no two fields in a town have the same
    expect(farm.length, id).toBeGreaterThanOrEqual(fields.length)
    expect(livesAt(natives, where, 'pet', 'day', 190).length, id).toBeGreaterThan(1)
    expect(livesAt(natives, where, 'town', 'day', 190).map((each) => each.id)).not.toContain(
      'domestic-cattle',
    )
    for (const [i, spot] of fields.entries())
      for (const animal of farm)
        for (const seed of [1, 2, 3, 4]) {
          const [x0, y0, x1, y1] = land.pens?.[i] ?? [0, 0, 0, 0]
          for (const { x, y } of membersOf(animal, spot, seed, land)) {
            expect(x, `${id} ${animal.id}`).toBeGreaterThan(x0 * TILE)
            expect(x, `${id} ${animal.id}`).toBeLessThan((x1 + 1) * TILE)
            expect(y, `${id} ${animal.id}`).toBeGreaterThan(y0 * TILE)
            expect(y, `${id} ${animal.id}`).toBeLessThan((y1 + 1) * TILE)
          }
        }
  }
})

it('has every building that a town can have, and everything in its streets', () => {
  const { buildings, street, landmarks, plans, plansBefore } = guide.world
  for (const { looks, marks } of Object.values({ ...buildings, ...street })) {
    const named = marks.map((each) => ('stroke' in each ? each.stroke : each.fill))
    // Every part that's named has a colour in each look
    for (const part of named.filter((each) => !each.startsWith('#'))) {
      expect(looks.length, part).toBeGreaterThan(0)
      for (const colours of looks) expect(colours).toHaveProperty(part)
    }
  }
  for (const plan of Object.values({ ...plans, ...plansBefore })) {
    for (const [id] of plan.buildings) expect({ ...buildings, ...landmarks }).toHaveProperty(id)
    for (const [id] of plan.street) expect(street).toHaveProperty(id)
  }
  for (const { looks } of Object.values(buildings)) {
    expect(looks.length).toBeGreaterThan(0)
    for (const colours of looks)
      expect(Object.keys(colours)).toEqual(expect.arrayContaining(['wall', 'shade', 'roof']))
  }
})
