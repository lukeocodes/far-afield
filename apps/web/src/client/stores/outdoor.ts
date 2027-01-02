import type { KitSeed } from '@far-afield/world-data/types'
import { forSale, openStore, type Shop } from './pieces.ts'
import { shelf, till } from './shelves.ts'

export function openOutdoor(shop: Shop, chosen?: string) {
  const { guide, me } = shop.context
  const { kit } = me
  const named = guide.world.shelves
  const items = forSale(shop, 'outdoor')
  const item = items.find(({ id }) => id === chosen) ?? items.find(({ id }) => !kit.includes(id))
  const shown = item ?? items[0]
  const known = new Set(named.flatMap((each) => each.kit))
  const shelves: [string, KitSeed[]][] = [
    ...named.map(({ name, kit: ids }): [string, KitSeed[]] => [
      name,
      items.filter(({ id }) => ids.includes(id)),
    ]),
    ['And the rest', items.filter(({ id }) => !known.has(id))],
  ]
  openStore(
    shop,
    {
      id: 'outdoor',
      name: 'Outdoor shop',
      line: 'For getting close, staying dry, getting about and going fishing.',
      till: shown && till(shop, shown, () => openOutdoor(shop, shown.id)),
    },
    shelves
      .filter(([, on]) => on.length)
      .map(([name, on]) => shelf(shop, name, on, shown, (id) => openOutdoor(shop, id))),
  )
}
