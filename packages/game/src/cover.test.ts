import { gameData } from '@far-afield/drawing/files'
import { readSeeds } from '@far-afield/world-data/read'
import { expect, it } from 'vitest'
import { hides } from './cover'
import { guideTo, landAt, type Where, whereIs } from './data'

const guide = guideTo(gameData(readSeeds()))

it('hides what’s behind a rock, and nothing behind a signpost', () => {
  const find = (kind: string) => {
    for (const id of guide.maps.keys()) {
      const { things } = landAt(guide, whereIs(guide, id) as Where)
      const found = things.find((each) => each.kind === kind)
      if (found) return found
    }
  }
  const [rock, sign] = [find('rock'), find('sign')]
  if (!rock || !sign) throw new Error('There’s no rock or signpost to look behind')
  const behind = ({ x, y }: { x: number; y: number }) => [x, y - 14, y - 30] as const
  expect(hides(rock, ...behind(rock))).toBe(true)
  expect(hides(rock, rock.x + 100, rock.y - 14, rock.y - 30)).toBe(false)
  expect(hides(sign, ...behind(sign))).toBe(false)
})
