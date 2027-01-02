import type { Plan } from '@far-afield/world-data/types'

const lamps = (...at: [x: number, y: number][]): Plan['street'] =>
  at.map(([x, y]) => ['lamp', x, y, 85])
/** Every town before each had a plan of its own. Old photos were taken there, so it can't change. */
export function firstPlan(sea: string, port: boolean, trains: boolean): Plan {
  const east = sea.includes('E')
  const south = port && !east
  const low = lamps([6, 42], [14, 42], [21, 42], [33, 42])
  return {
    size: 48,
    ...(port && { sea: east ? { side: 'E', at: 41 } : { side: 'S', at: 43 } }),
    streets: [
      [2, 13, 38, 16],
      [0, 26, 38, 29],
      [2, 39, 38, 41],
      [2, 13, 4, 41],
      [22, 13, 24, 41],
      [36, 13, 38, 41],
      [25, 19, 36, 25],
      ...(port ? [(east ? [38, 13, 41, 41] : [2, 41, 38, 43]) as Plan['streets'][0]] : []),
    ],
    buildings: [
      ['picture', 5, 12],
      ['camera', 13, 12],
      ['outdoor', 25, 12],
      ['home', 33, 12],
      ['passport', 5, 25],
      [trains ? 'station' : 'house', 14, 25],
      ['airport', 5, 38],
      ['clothes', 15, 38],
      port ? ['harbour', 27, 38] : ['house', 26, 38],
    ],
    street: [
      ['board', 27, 21],
      ['stall', 33, 21],
      ['planter', 29, 24, 90, 2],
      ['planter', 34, 24, 90, 1],
      ['planter', 30, 20, 90, 0],
      ['bench', 31, 24, 80],
      ['bench', 9, 30, 80],
      ['bench', 18, 30, 80],
      ['busstop', 8, 30, 80],
      ...lamps([5, 17], [13, 17], [21, 17], [30, 17], [6, 30], [15, 30], [26, 30], [34, 30]),
      ...(south ? [] : low),
      ...lamps([25, 22], [36, 22]),
    ],
    pens: [],
    out: 27,
    start: [28, 27],
  }
}
