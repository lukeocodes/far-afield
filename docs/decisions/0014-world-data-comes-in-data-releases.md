---

status: accepted
date: 2027-01-01
decision-makers: Luke Oliff
---

# Send world data in data releases, and only the files that changed

## Context and Problem Statement

The seeds ([0004](0004-the-world-is-plain-text-seeds.md)) and the drawings made from them become over four megabytes that devices need. The world's raw data will change more often than code. How does a device get them, and keep them up to date?

## Decision Drivers

- Loading again should fetch nothing if nothing changed.
- Correcting the data shouldn't need a build, which uses up the host's plan.
- A page that's already open must not get data it can't read.
- An old photo's score is worked out with the data of its time.

## Considered Options

- Numbered data releases in Postgres, made of files named after what's in them
- Files beside the page, which change only with a build

## Decision Outcome

Chosen option: "Numbered data releases in Postgres", because Luke asked for the cloud's database to hold the seed data, and for the loading screen to make sure a device has the latest (Luke, 2027-01-01). It was built in [#27](https://github.com/lukeocodes/life-games/pull/27).

- **The game is driven entirely by the database, and synced to the device** (Luke, 2027-01-01). Everything it draws comes from that data, maps included, and none of it ships in the game's files. Players only need a new client when the game's logic changes.
- **The seeds are the world data, and people change it by editing them** (Luke, 2027-01-02). There are no migrations. The build makes the tables again from the seeds each time, so a migration would only hide what a fact is now, and git already keeps every change.
- **The data is hypernormalised** (Luke, 2027-01-01). Each thing is stored once, one value to a column. Things are joined by link tables: the fox is one row, each landscape is one row, and a table between them links the fox to each landscape it lives in. Links are by id, and the database refuses an id that isn't there. The files that devices get are made from those tables. [`schema.sql`](../../packages/world-data/base/schema.sql) has the tables, and each seed file is named after the one it fills. The build makes them in memory with SQLite, which comes with Node, and the live database only keeps the finished files (Luke, 2027-01-02). Saves stay in Postgres.
- **The numbers that balance the game are data too, and so are the words of quests** (Luke, 2027-01-01). That's the odds of meeting a rare animal, or how many coins someone starts with. The sums that use them, and how a quest works, stay in code. A photo keeps the numbers it was scored with.
- [`packages/drawing/src/files.ts`](../../packages/drawing/src/files.ts) makes the files: the world, what to read about it, a glimpse of each open country, the maps of each of those with the facts about its animals, and then one file for each finished animal. [`packages/game/src/base.ts`](../../packages/game/src/base.ts) names each file by a hash of its contents, and a data release is a list of names. The device keeps the files and asks for what it lacks.
- **Players load one zone at a time** (Luke, 2027-01-02). Every map, every town and every area of sea is a zone. The way there is its loading screen, whether they walk, drive, sail or fly ([0020](0020-quests-and-travel.md)). The drawings of a country's animals are four fifths of it, so a zone only brings those of the animals that live there, and only the ones this device doesn't have. The rest of a country is one small file, which comes the first time someone goes there, because quests and the guidebook need all of it. If something can't come, nobody leaves and nothing's spent.
- **Only the zone they're in is loaded in the game** (Luke, 2027-01-02). The drawings of the zone they've left are let go as soon as they arrive. Then the zones beside the new one are saved to the device in the background, so the next walk is ready and works without a connection.
- **The towns where a game can start are made ready while someone signs up** (Luke, 2027-01-02), one after another in the background, so that they begin in any of them at once. The five today, with both countries, come to about 180 KB compressed. They only go as far as the device, like the zones beside the one they're in.
- **Zones stay on the device** (Luke, 2027-01-02). Each time someone changes zone, the game asks whether there's a newer data release, gets only what has changed, and puts it in the game as they arrive. If the answer's slow or there's no connection, they play with what's there, and anything new goes in at the next zone.
- A drawing from anywhere else, such as in the guidebook or an old photo, comes when it's about to be seen.
- **A glimpse is a little of each open country, and every device has them all.** It has the maps in the game's own pictures and the ones its towns are on, and the animals posed in those pictures. The title, the airport's posters and quests abroad are made from it, so they work before anyone's been there. The guidebook has a book for each country someone's been to.
- Each build adds its own data release the first time anyone asks for it.
- **World data is released by itself** (Luke, 2027-01-01). It has its own number, and its release publishes it to the live database without deploying the website or updating the apps ([0038](0038-number-the-releases.md)). To go back, revert the change and release that. `pnpm --filter @far-afield/api publish-data` is what the release runs.
- **`FORMAT` goes up when a file changes shape, or when new code needs something that old files don't have.** It's 9 today. A page only takes data releases in a format it can read, so one that was open before keeps working. A device keeps files in an older format only to save getting them again, and plays once it has the new ones.
- Old data releases stay, because a photo's proof names the one it was taken with ([0016](0016-the-server-takes-the-best-photos-again.md)). When something has moved out of code since, the server fills it in from its own build.
- Without a database, the server hands out the data release that came with its build.

### Consequences

- Good, because most visits download no data at all.
- Good, because wrong data can be put right without a new version of the game.
- Bad, because data can be newer than the code, so `FORMAT` has to be remembered.
- Bad, because data releases are never cleared away. Each file is only stored once, which keeps that small.

### Confirmation

[`e2e/src/app.test.ts`](../../e2e/src/app.test.ts) hands out data releases from a real Postgres in memory. It also checks that a zone only asks for what the device lacks, and that new data goes in while someone plays. [`src/client/loading.test.ts`](../../apps/web/src/client/loading.test.ts) checks the bar. The build stops if `noWorldData`, in [`plugin.ts`](../../packages/world-data/src/plugin.ts), finds the name or id of an animal or a place in the page. [`ids.test.ts`](../../packages/world-data/src/ids.test.ts) checks that every id on `main` is still there.

## Pros and Cons of the Options

### Files beside the page

- Good, because there was nothing to run.
- Bad, because every correction needed a build. The outlines of locked places are still files beside the page.

## Still open

- **Release world data by itself.** Today each build adds its own, and `publish-data` is run by hand.
- **Move the rest into the data.** Maps, towns and the plans they had before, landmarks, landscapes, weather, calls and when they're heard, music, words such as "pride" and "the Cotswolds", kit and its pictures, the looks and clothes people can choose, shops, fences, rocks, signposts and what's in the street, what quests say, what people earn, and the odds of meeting a rare animal are there already, and so are the finished shapes of animals ([0010](0010-draw-everything-alive-from-a-recipe.md)). Still in code, so that changing one needs a release of the website: the shapes of plants, which grow with the season, and of people, who are put together from what they wear. So are the outlines of locked places, which are files beside the page. [#44](https://github.com/lukeocodes/far-afield/issues/44)
