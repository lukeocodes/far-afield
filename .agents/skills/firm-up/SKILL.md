---

name: firm-up
description: Firm up any of Far Afield's world data from sources. Use to make or add something, or make it more accurate - a country, region, area, landscape, town, landmark, animal, plant, call, music, route, sea, border or article.
---

# Firm up

Far Afield turns raw data into a place you can walk around, so that it feels like the real one. It's an approximation: an area needs the right shape, neighbours, wildlife and look, and not every path and pond. Everything in it stands for something real. Where data runs out, the game's own rules fill the gap, and we never make up a place, a species or a landmark.

Point this at anything in the world data: "firm up Kenya", "make Samburu more accurate", "add Kisumu", "check the red fox". It's **firm** when its facts agree with good sources, and a person who knows it well would recognise it.

What you already know tells you where to look, and a source decides.

Read the [rules for world data](../../../packages/world-data/AGENTS.md) first. They say how to change it, and what's data and what's code.

**The result is better raw data, and an updated list of sources.** Nothing else is kept: no notes on which facts are right, wrong or checked. Raw data is what the game runs on: names, numbers, ids, places, months and the short codes in the seeds. What people read about an animal, a plant or a place comes from Wikipedia while they play, so all we keep for that is the article's title. If a source gives you a good description, take the facts the seeds have columns for and leave the rest.

## Steps

1. **Find what it covers.** Use the table below to list every fact the thing has, and the things inside it. A country has areas, an area has animals and plants, and a town has a landmark. For something new, the list is what it will need.
   _Done when_ you have the whole list. Keep it to yourself while you work, and don't save it.
2. **Agree the size.** For a country or a region, show Luke the gaps and the areas and towns you'd add, before you look anything up. For anything smaller, carry on.
3. **Look each fact up** in [SOURCES.md](SOURCES.md), which lists every source we use, what for, and what its licence allows. Try the country's own sources first. Where two disagree, take the one closer to the subject and note the other.
   _Done when_ you've looked up every fact on the list.
4. **Change the data** the way those rules say. Correct what's wrong and add what's missing. If no source has a fact, leave what's there, and leave out anything new.
5. **Check it** with the tests, and by looking at it in the game: the map beside a real one, the animal beside photos, the town beside its streets. Open every article title.
6. **Update [SOURCES.md](SOURCES.md)** with any source you used that isn't there, and what it was for.
7. **Say what changed** in the PR, in a few lines, with the sources you used.

## What each thing needs

Files are in `packages/world-data/base` unless they have a path. Columns are explained in `types.ts` in `packages/world-data/src`, and the files in [its README](../../../packages/world-data/README.md).

| Thing                   | Facts to firm up                                                                                                                                                                                                                                                                                   | Where                                                                                                                            |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Country                 | Name, outline, regions, official animal, and everything below for each part. What it needs before it opens is in record [0006](../../../docs/decisions/0006-places-open-one-at-a-time.md)                                                                                                          | `places`, `nations`, `regions`, `animal-national-of`                                                                             |
| Border or disputed area | What the UN says, and what we decided. Record [0005](../../../docs/decisions/0005-names-and-borders-follow-iso-and-the-un.md)                                                                                                                                                                      | `decisions`                                                                                                                      |
| Area                    | A name people there use, its landscape, size, edges, neighbours and coast                                                                                                                                                                                                                          | `packages/world-data/tools/world/areas/<PLACE>.csv` and `.json`, then `maps`                                                     |
| Landscape               | What it is, its plants, ground, colours and weather. It belongs to no country                                                                                                                                                                                                                      | `biomes`, `landscape-weather`, `landscape-colours`, `biome-growth`, then search `src` for `heath` to see everywhere one is named |
| Town                    | Name, position, map, airport, and whether the country itself calls it a city, town or village. Streets, walls, roofs and flag that look like it                                                                                                                                                    | `towns`, `views`, `plans`, `plan-*`, `town-looks`, `houses`, `house-*`, `walls`, `flags`, `flag-marks`                           |
| Landmark                | One for each town: the sight people picture first, as Big Ben is for London. Whether pictures of it can be sold                                                                                                                                                                                    | `towns`, `landmarks`, `landmark-marks`                                                                                           |
| Animal                  | Name, where it lives, how rare it is. In each place: which areas and habitats, when it's active, season, group size, length, looks. Records [0036](../../../docs/decisions/0036-official-animals-and-both-sexes.md) and [0040](../../../docs/decisions/0040-seasons-come-from-where-a-place-is.md) | `animals`, `animal-*`, `wild`, `wild-*`                                                                                          |
| Plant                   | Name, which areas and landscapes it grows in, flowering months, how common it is, looks                                                                                                                                                                                                            | `plants`, `plant-*`                                                                                                              |
| Call                    | Which call, its pitch, rhythm and tone. Follow the [guide](../../../packages/world-data/tools/sounds/README.md)                                                                                                                                                                                    | `sounds`, `calls`                                                                                                                |
| Music                   | Instruments, rhythm and scales. Follow the [guide](../../../apps/web/src/client/music/README.md)                                                                                                                                                                                                   | `traditions`, `tradition-*`, `moods`                                                                                             |
| Route                   | That it really runs today                                                                                                                                                                                                                                                                          | `routes`                                                                                                                         |
| Sea                     | Name, port, and whether it's inshore or offshore                                                                                                                                                                                                                                                   | `sea`                                                                                                                            |
| Article                 | That the title is about this thing, and doesn't lead to something wider                                                                                                                                                                                                                            | `articles`                                                                                                                       |

**Areas** together cover the whole country, and every kind of landscape it's known for. Names of counties, and names the script made, are the ones to replace. The UK's are the pattern to copy.

**Animals and plants** are chosen area by area: what people go there to see, what they'd really meet, and something in every kind of spot all year. A town needs farm animals and pets kept there.

## What breaks

- **Ids are for good.** Saved photos point at them. Correct a row, and never remove it or give its id to something else. Record [0004](../../../docs/decisions/0004-the-world-is-plain-text-seeds.md).
- **Redrawing one area moves its neighbours' edges.** In an open place, try it in a copy, then run `areas.py` once with `--released`, so old photos keep their maps. An id left out of the CSV loses its old map. Record [0007](../../../docs/decisions/0007-grow-each-map-from-one-line.md).
- `areas.py` needs all four keys in the JSON, even empty ones. `parts` uses Natural Earth's `SUBUNIT` names. Check small islands and estuaries, which it gets wrong, and ways in from the next country, which keep the id they had.
- After areas change, move the map ids in `towns`, `views`, `wild-maps`, `wild-met`, `plant-maps` and `articles`.
- An open town keeps its old streets for old photos.
- Raise `FORMAT` in `packages/game/src/base.ts` if older code couldn't read the new data.
- `seeds.test.ts` and two achievements count maps and towns.

A person from the place checks its music, flag and town drawings. Ask Luke to find one.

## Pull requests

One thing for each PR. For a country: new landscapes first, then the areas with their animals, plants and articles, then each town, then the music. Opening it is the last, by itself. Redrawing an open place is high risk.
