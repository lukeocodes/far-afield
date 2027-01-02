# Add clothes or a badge

[Open an issue](https://github.com/lukeocodes/far-afield/issues/new/choose) first. Files are in [`packages/world-data/base`](../../packages/world-data/base).

## Clothes

1. Add a row to `kit.csv` with `wear` as its kind.
2. Say what it looks like in `kit-wear.csv`, one part to a line, such as `hat` and `cap`, then `hatColour` and `red`. Something with several pieces is an outfit, and each piece can be worn with anything else. The choices are in `look-options.csv`.
3. If it does something, such as keep the rain off, say so in `wear-effects.csv`. What it can do is in `wear_effects` in [`schema.sql`](../../packages/world-data/base/schema.sql).
4. Pick its shop:

   | `shop`    | Where it is                                                 |
   | --------- | ----------------------------------------------------------- |
   | `clothes` | The clothes shop                                            |
   | `outdoor` | The outdoor shop, for clothes that do something             |
   | `start`   | The outfits people choose from when they begin              |
   | Empty     | Nowhere. It comes with an achievement, which has to name it |

For a new colour of cloth, add it to `cloths.csv`, then to `look-options.csv` once for each part it's for.

If it's a new shape:

1. Add it to the end of its part in `look-options.csv`. If it only comes in one colour, put that in `own_colour`.
2. Draw it in [`person.ts`](../../packages/drawing/src/person.ts). Each part says how near it is from every side, and the nearest is drawn last. Give yours a depth too.
3. Draw how it looks in a shop. Add its picture to `pictures.csv`, and its shapes to `picture-marks.csv`, from the back to the front, in a square 64 across. Where a shape has the colour of the cloth, write `dye`, or one of the darker ones in `dyes.csv`. Then put the picture's name in `picture` in `look-options.csv`.
4. Look at it from all eight sides, and on someone in a wheelchair.

## A badge

A badge is the picture for an achievement.

1. Add a row to `achievements.csv`. Copy one that works in a similar way, with its lines in `achievement-needs.csv` and `achievement-animals.csv`. If it comes with clothes, put their id in `gift`.
2. Add its picture to [`src/client/badges`](../../apps/web/src/client/badges), named after the achievement's id, such as `first-fish.webp`. Luke makes these in the design system, so ask for one in your issue. The tests fail until it's there.

An achievement for seeing everywhere is for one country, so that opening another never undoes it.

## Before you send it

Run `pnpm test`, then wear it or earn it in the game.
