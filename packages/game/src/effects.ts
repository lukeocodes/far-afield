import type { Looks } from '@far-afield/drawing/person'
import type { KitEffect, KitSeed, WearEffect, WearEffectSeed } from '@far-afield/world-data/types'

/** Something to own, and what it does for whoever has it */
export type Kit = KitSeed & { does: KitEffect[] }
export type Items = Map<string, Kit>

/** These only work while they're out, and go away again */
const SWITCHED: KitEffect[] = ['hides', 'lights', 'cycles']
export const isSwitched = (item: Kit | undefined) =>
  !!item?.does.some((each) => SWITCHED.includes(each))

/** What can go in a slot: anything they hold, and anything that goes on and off */
export const fitsSlot = (item: Kit) =>
  ['camera', 'lens', 'rod'].includes(item.kind) || does(item, 'small-birds') || isSwitched(item)

export const does = (item: Kit | undefined, effect: KitEffect) => !!item?.does.includes(effect)

/** The first thing someone has that does this */
export const ownFor = (items: Items, kit: string[], effect: KitEffect) =>
  kit.find((id) => does(items.get(id), effect))
export const canDo = (items: Items, kit: string[], effect: KitEffect) =>
  ownFor(items, kit, effect) !== undefined

/** The thing to buy that does this */
export const itemFor = (items: Items, effect: KitEffect) =>
  [...items.values()].find((item) => does(item, effect))

/** Whether something they have on does this. Owning it isn't enough */
export const wearsFor = (looks: Looks, clothes: WearEffectSeed[], effect: WearEffect) =>
  clothes.some((each) => each.effect === effect && looks[each.part] === each.value)
