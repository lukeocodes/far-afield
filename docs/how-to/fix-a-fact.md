# Fix a fact

You can do this on GitHub, without installing anything.

1. **Find a source.** A page that someone else can open and check is enough for one fact.
2. **Find the row.** They're all in [`packages/world-data/base`](../../packages/world-data/base):

   | What's wrong                                         | File                                                                                |
   | ---------------------------------------------------- | ----------------------------------------------------------------------------------- |
   | An animal's name, or how rare it is                  | `animals.csv`                                                                       |
   | Which countries or landscapes an animal lives in     | `animal-places.csv` or `animal-biomes.csv`                                          |
   | An animal's size, its season, or how shy it is       | `wild.csv`                                                                          |
   | How an animal looks                                  | `wild-looks.csv` or `wild-colours.csv`                                              |
   | The areas an animal is in                            | `wild-maps.csv`                                                                     |
   | The landscapes, spots or times an animal is found in | `wild-land.csv`, `wild-homes.csv` or `wild-active.csv`                              |
   | A plant's name, or how common it is                  | `plants.csv`                                                                        |
   | How a plant looks                                    | `plant-looks.csv` or `plant-colours.csv`                                            |
   | Where a plant grows                                  | `plant-places.csv`, `plant-biomes.csv`, `plant-maps.csv` or `plant-spots.csv`       |
   | What an animal sounds like                           | `sounds.csv` or `sound-notes.csv`                                                   |
   | The name of an area                                  | `maps.csv`                                                                          |
   | A town                                               | `towns.csv`                                                                         |
   | A flight or a train                                  | `routes.csv`                                                                        |
   | The page opens the wrong Wikipedia article           | `articles.csv`                                                                      |
   | A border, or what a country is called                | [Open an issue](https://github.com/lukeocodes/far-afield/issues/new/choose) instead |

   The first line of the file names each column, and [`types.ts`](../../packages/world-data/src/types.ts) explains them. If you can't find what you're looking for, a [migration](../../packages/world-data/README.md#change-something) may have added it since.

3. **Say what to change.** Leave the row as it is, and add a file to `packages/world-data/base/migrations`. Give it the next number and a short name, such as `0007-hedgehogs-are-smaller.sql`. This one changes how long a hedgehog is in the UK:

   ```sql
   UPDATE wild SET cm = 24 WHERE id = 'european-hedgehog' AND place = 'GB';
   ```

   `wild` is the file's name, with `_` for any `-`. Never change an `id`, even if it's spelt wrong, because people's photos point at it.

4. **Send a PR** with a title such as `fix: say that hedgehogs sleep through winter`. Put your source in it.

The checks tell you if the game can't read your change, or if somewhere has been left with no animals.

If what you read in the guidebook is wrong, that text is Wikipedia's. Fix it there, and the game will have it within 30 days.
