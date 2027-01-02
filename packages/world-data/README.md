# World data

Everything Far Afield knows about the world, as plain text you can read and correct.

The files below are the seeds, and they're the only copy of the world data that people edit. The build fills tables from them, and makes what players get from the tables.

## Change something

Edit the row in its file. Each file fills the table with its name in `base/schema.sql`, which says what a column can have. The build tells you if a row breaks one.

Don't delete anything that has an id, or change the id, because photos and saves point at it. A test compares your branch with `main`, and fails if an id has gone.

## What's in the seeds

| File                         | What's in it                                                                                                                                                                                                                                                                                                                                           |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `base/places.csv`            | The 249 places on the ISO 3166-1 list. `released` says which ones are open                                                                                                                                                                                                                                                                             |
| `base/nations.csv`           | England, Scotland, Wales and Northern Ireland                                                                                                                                                                                                                                                                                                          |
| `base/regions.csv`           | Regions that run some of their own affairs, with what they're made of in `region-parts.csv`                                                                                                                                                                                                                                                            |
| `base/decisions.csv`         | Our own list of names and disputed places, with what we decided and why. Their outlines are named in `decision-shapes.csv`                                                                                                                                                                                                                             |
| `base/biomes.csv`            | The 23 landscapes                                                                                                                                                                                                                                                                                                                                      |
| `base/biome-growth.csv`      | How each landscape in an open place grows: its trees, lakes, rivers, rocks, fields and cliffs. `landscape-weather.csv` says how often it rains in each one and at sea, and how cold it is                                                                                                                                                              |
| `base/landscape-colours.csv` | The colours of each of those, and of the sea, in each season: its ground, leaves, water, paths, rocks, cliffs and crops                                                                                                                                                                                                                                |
| `base/maps.csv`              | Every map: its landscape, its size and where it is                                                                                                                                                                                                                                                                                                     |
| `base/map-sea.csv`           | The sides of each map that are sea. `town-sea.csv` has the few towns that aren't like their map                                                                                                                                                                                                                                                        |
| `base/map-ways.csv`          | The maps you can walk to from each map, the side each is on, and how far along it out of 100. `KE-04,KE-05,E,58` means the way from KE-04 to KE-05 is on the east side, 58% of the way down                                                                                                                                                            |
| `base/maps-before.csv`       | Maps as they were before they were redrawn, with their ways in `map-ways-before.csv` and their sea in `map-sea-before.csv`. Photos say which edition of a map they were taken on, and are drawn with it                                                                                                                                                |
| `base/towns.csv`             | Towns, and camps where nobody lives. Says which are cities, which plan each open one has, and its landmark                                                                                                                                                                                                                                             |
| `base/plans.csv`             | The size of each open town, its sea or lake, its road out and where people start. `plan-*.csv` have its streets, its buildings, what stands in the street and its fields. Counted in tiles from the top left                                                                                                                                           |
| `base/landmarks.csv`         | What each open town is famous for: how big it's drawn, and whether people walk under it. Its shapes are in `landmark-marks.csv`, from the back to the front                                                                                                                                                                                            |
| `base/town-looks.csv`        | How the town with each plan looks: its home, roofs, fences, walls, chimneys and flag. The walls are in `walls.csv`, and the flags in `flags.csv` and `flag-marks.csv`                                                                                                                                                                                  |
| `base/houses.csv`            | The houses in each of those towns. Their shapes are in `house-marks.csv`, and each look has its colours in `house-colours.csv` and its walls in `house-walls.csv`                                                                                                                                                                                      |
| `base/routes.csv`            | Flights and trains between open towns                                                                                                                                                                                                                                                                                                                  |
| `base/schema.sql`            | The table that each of these files fills. They refuse an id that doesn't exist, a value a column can't have, and the same row twice                                                                                                                                                                                                                    |
| `base/animals.csv`           | Every animal, and how rare it is                                                                                                                                                                                                                                                                                                                       |
| `base/animal-*.csv`          | Links from each animal to the landscapes and countries it lives in, the countries whose national animal it is, the ones it's best known in, and its varieties                                                                                                                                                                                          |
| `base/wild.csv`              | Each animal in an open place: how it's seen, how shy it is, how long it is and what it's drawn from                                                                                                                                                                                                                                                    |
| `base/wild-*.csv`            | The landscapes, kinds of spot, times of day and maps each of those is found in, and its features and colours                                                                                                                                                                                                                                           |
| `base/sounds.csv`            | What each animal sounds like, for the game to play, with its notes in `sound-notes.csv`. [How to add one](tools/sounds/README.md)                                                                                                                                                                                                                      |
| `base/calls.csv`             | The few calls that are tuned by ear, which win over `sounds.csv`. Their notes are in `call-notes.csv`, what they're played on is in `instruments.csv` and `instrument-tones.csv`, and a throat for a voice too rough for those is in `throats.csv`, `throat-tears.csv` and `throat-mouths.csv`                                                         |
| `base/traditions.csv`        | How music goes in each part of an open country, and where each is played in `tradition-homes.csv`. The other `tradition-*.csv` files have its scales, chords, strings, patterns and beats, and `scales.csv`, `scale-notes.csv`, `rhythms.csv` and `rhythm-notes.csv` have what they share. [How to add one](../../apps/web/src/client/music/README.md) |
| `base/moods.csv`             | How each landscape changes the music, and towns and the sea                                                                                                                                                                                                                                                                                            |
| `base/plants.csv`            | Trees, bushes, grasses, reeds, ferns and flowers, and how common each is                                                                                                                                                                                                                                                                               |
| `base/plant-*.csv`           | The countries, landscapes and maps each plant grows in, whether it likes water or towns, and its features and colours                                                                                                                                                                                                                                  |
| `base/drawings.json`         | Animals drawn by hand. The rest are drawn from `wild.csv`, `wild-looks.csv` and `wild-colours.csv`                                                                                                                                                                                                                                                     |
| `base/kit.csv`               | Cameras, lenses, outdoor kit and boats                                                                                                                                                                                                                                                                                                                 |
| `base/kit-wear.csv`          | What someone looks like in each thing they can wear, one part to a line                                                                                                                                                                                                                                                                                |
| `base/views.csv`             | A picture of each open town's countryside and each sea, with its animals in `view-animals.csv`                                                                                                                                                                                                                                                         |
| `base/prices.csv`            | What travel costs                                                                                                                                                                                                                                                                                                                                      |
| `base/jobs.csv`              | Jobs, which are three each day, and what they pay. What a photo needs for one is in `job-needs.csv`                                                                                                                                                                                                                                                    |
| `base/achievements.csv`      | Achievements, with how to earn them in `achievement-needs.csv` and `achievement-animals.csv`                                                                                                                                                                                                                                                           |
| `base/sea.csv`               | Areas of sea, the port each one is reached from, and the size of boat it needs                                                                                                                                                                                                                                                                         |
| `base/articles.csv`          | The Wikipedia article for each habitat, each map, town, landmark and sea, and for any animal whose scientific name doesn't lead to the right one                                                                                                                                                                                                       |
| `base/settings.json`         | Numbers the whole game shares, such as the length of a day                                                                                                                                                                                                                                                                                             |
| `base/world.json`            | The outline of every place, for the globe                                                                                                                                                                                                                                                                                                              |
| `base/outlines/*.json`       | The outline of every map in one place                                                                                                                                                                                                                                                                                                                  |

## Drafts

Rows marked `draft` were named by a script and nobody has checked them. Check a place's rows before you release it.

Every plant's scientific name in `plants.csv` was matched with GBIF, which has records of it in that country. The maps, flowering times and how common each is are from general knowledge.

The lengths, habits and homes in `wild.csv` and `wild-*.csv` are written from general knowledge, and nobody has checked each one against a source yet.

## Making them again

The maps, towns and outlines come from [`tools/world`](tools/world):

```sh
cd packages/world-data/tools/world
pip install -r requirements.txt
python world.py .cache
python seeds.py .cache
```

Unzip [Ecoregions2017](https://storage.googleapis.com/teow2016/Ecoregions2017.zip) into `.cache/eco` first. The rest downloads itself.

**Don't do this for a place once players have saved photos there.** A photo remembers its map's id, and running the tools again can change them.

### More areas in a country

`world.py` finds areas by itself. For more of them, and real ones, choose them by hand as we did for the UK:

1. List them in `tools/world/areas/GB.csv`, with a landscape, a size and a few points inside each. Everywhere goes to the nearest point. `areas/GB.json` has the country's parts and the few things a program can't see, such as ferries.
2. Run `python areas.py .cache GB`. If the country's already open, add `--released`, so that old maps go into `maps-before.csv`, `map-ways-before.csv` and `map-sea-before.csv`, and old photos still look as they did.
3. Keep an area's id if it's the same place, even if its name or its edges change. New ones get new ids.
4. If there's a new landscape, give it a row in `biomes.csv`, its weather in `landscape-weather.csv`, a way to grow in `biome-growth.csv` and colours for each season in `landscape-colours.csv`. Landscapes belong to no country, so the next one can use them too.
5. Say what lives there in `wild.csv` and `wild-*.csv` and what grows there in `plants.csv` and `plant-*.csv`, and give each new area and landscape a line in `articles.csv`.

The tests say if anything's missing, such as a kind of spot with no animals.

## Where it comes from

[`CREDITS.md`](../../CREDITS.md) lists every source, with its licence and what we use it for. From GBIF's records, only use ones under CC0 or CC BY.

Outlines and disputed areas start from Natural Earth, and `decisions.csv` changes them. Where the United Nations has a position, it wins. We read the UN's maps but never copy them, because their terms don't allow it.

We compared our outlines with the [World Bank's official boundaries](https://datacatalog.worldbank.org/search/dataset/0038272) and decided not to use them. They're Natural Earth's outlines too, but they draw Taiwan as part of China, and join places like Martinique and Svalbard to France and Norway. Everywhere else, the only big differences are areas in `decisions.csv`. We couldn't compare Russia and Fiji, because their shapes are broken in that file.
