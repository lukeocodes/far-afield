# Add an animal or a plant

[Open an issue](https://github.com/lukeocodes/far-afield/issues/new/choose) first. Then [run the game](run-the-game.md), so that you can see what you're adding.

Files are in [`packages/world-data/base`](../../packages/world-data/base), and [`types.ts`](../../packages/world-data/src/types.ts) explains every column. Each has a table in `schema.sql`, which refuses an id that doesn't exist. Copy the row of something similar and change it.

## An animal

1. **Say what it is** with a row in `animals.csv`. Most are there already, so look first. Say where it lives with a row in `animal-places.csv` for each country, and one in `animal-biomes.csv` for each landscape. If several of them have a word of their own, such as a pride, put it in `animal-words.csv`. If the end of its name doesn't just get an s, as with geese, add that to `plurals.csv`.
2. **Put it in a country** with a row in `wild.csv`. This says how it's seen, how long it is and how shy. Then give it rows in `wild-land.csv` for its landscapes, `wild-homes.csv` for the kinds of spot it uses, and `wild-active.csv` for the times it's about. If it's only in some areas, list them in `wild-maps.csv`. If it lives in two open countries, it needs a row for each. In the UK, choose two to four areas where people meet it and add them to `wild-met.csv`, in place of something else there ([why](../decisions/0043-spread-animals-out-from-cities.md)).
3. **Say how it looks.** `shape` in the same row is the base. Its features go in `wild-looks.csv`, one to a line, and its colours in `wild-colours.csv`, in the base's own order. These show what you can choose:

   ```sh
   pnpm draw --shapes        # Every base
   pnpm draw --shapes pony   # What one base can have
   ```

   Try it until it looks right. This saves a picture you can open:

   ```sh
   pnpm draw "pony pattern=stripes" --png
   ```

4. **Give it a call**, if it makes one people would notice. Follow [the guide to sounds](../../packages/world-data/tools/sounds/README.md). An animal with no row in `sounds.csv` is silent.
5. **Check its article.** The game looks it up on Wikipedia by its scientific name. If that goes to the wrong page, put the right title in `articles.csv`.

## A plant

Add a row to `plants.csv`, which says what kind of plant it is and how common. Then give it rows in `plant-looks.csv` and `plant-colours.csv` for how it looks, `plant-places.csv` for its countries, `plant-biomes.csv` for its landscapes, and `plant-spots.csv` for whether it grows in the wild, in towns or by water. If it only grows in some areas, list them in `plant-maps.csv`. `pnpm draw` works for plants too, and shows every season:

```sh
pnpm draw english-oak --png
```

## If nothing fits

Every base stands for one real kind of animal, so a horse and a zebra share one. If yours isn't there, draw a new base in [`packages/drawing`](../../packages/drawing/src) and list it in [`shapes.ts`](../../packages/drawing/src/shapes.ts). Name it in [`beasts.ts`](../../packages/drawing/src/beasts.ts) too. Coats are in [`patterns.ts`](../../packages/drawing/src/patterns.ts), and each of them goes on any animal.

## Before you send it

Run `pnpm test`, then find it in the game. Put your sources in the PR.
