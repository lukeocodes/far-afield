import type { Alive } from './alive.ts'
import type { Maker } from './recipe.ts'
import { toSvg } from './svg.ts'

/** What every file says about itself: that anyone can use it, and how to draw it again */
export const aboutOf = (recipe: string) =>
  `Free to use for anything (CC0). Made with https://github.com/lukeocodes/far-afield from: ${recipe}`

/** The SVG for something in the game */
export const fileFor = ({ id, name, scientific, recipe }: Alive, maker: Maker): string =>
  toSvg(maker.draw(maker.readRecipe(recipe).recipe), {
    title: scientific ? `${name} (${scientific})` : name,
    about: aboutOf(recipe),
    id,
  })
