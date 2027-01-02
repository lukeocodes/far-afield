# Open a place

Every country is on the globe already, with maps and towns that a script drafted. Opening one means making it good enough to visit. It's a lot of work, and it starts with an issue.

Before a place opens it needs:

- Animals that someone has checked
- At least one town, with its landmark
- Music of its own
- Its official animal
- Someone from there who has checked the music, the flag and the town drawings

[Record 0006](../decisions/0006-places-open-one-at-a-time.md) says why. The UK is the one to copy.

Send each step as its own PR. An agent can use the [`firm-up`](../../.agents/skills/firm-up/SKILL.md) skill, which has the sources and what to look for.

1. **Landscapes.** If the country has one the game doesn't, add it to `biomes.csv`, say how often it rains there in `landscape-weather.csv` and how it grows in `biome-growth.csv`, and give it colours for each season in `landscape-colours.csv`.
2. **Areas.** Choose real ones that people there would name, and make their maps with [the steps in the seeds' README](../../packages/world-data/README.md#more-areas-in-a-country). If one has “the” before its name in a sentence, such as the Cotswolds, add its name to `the-names.csv`.
3. **Wildlife.** [Add its animals and plants](add-an-animal-or-plant.md), so that every area has something in every kind of spot all year. Towns need farm animals and pets.
4. **Towns.** Each one needs:
   - A row in `towns.csv`, which names its plan and its landmark
   - A row in `start-towns.csv`, for the one town in the country where new games start. The first row is the town behind signing up and making a character, which Luke picks for each release. Move a town to the top to make it that one. Each start also needs three animals in `start-animals.csv` that live in its streets, and its `about` in `views.csv` should be about them
   - Streets, buildings and fields in `plans.csv` and `plan-*.csv`. Copy a town's and change them
   - How it looks in `town-looks.csv`: roofs, walls, chimneys, a fence from `fences.csv`, and a flag, which is drawn in `flag-marks.csv`
   - A house in `houses.csv` and `house-*.csv`, in a few sets of colours
   - A landmark, with its size in `landmarks.csv` and its shapes in `landmark-marks.csv`. Put its id among the plan's buildings. Choose an older one if the country protects pictures of recent buildings
   - A view in `views.csv`, with its animals in `view-animals.csv`, which is the picture people see of it when they choose where to go
5. **Travel.** Add flights, trains and ferries that really run to `routes.csv`, and its seas to `sea.csv`. Each sea needs a view too.
6. **Reading.** Give every area, town, landmark and sea a line in `articles.csv`.
7. **Music.** Follow [the guide to music](../../apps/web/src/client/music/README.md).
8. **Open it.** Change `released` to `yes` in `places.csv`, and add a file to [`whats-new`](../../apps/web/whats-new/AGENTS.md). Do this last, in a PR of its own. Two achievements and some tests count every open map and town, so they change here too.

Once people have taken photos there, a map or a town can't just be changed. [`AGENTS.md`](../../AGENTS.md#what-breaks-old-photos-saves-and-scores) says what to do.
