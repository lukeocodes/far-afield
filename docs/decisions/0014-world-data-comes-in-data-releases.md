---

status: accepted
date: 2027-01-01
decision-makers: Luke Oliff
---

# Send world data in data releases, and only the files that changed

## Context and Problem Statement

The seeds ([0004](0004-the-world-is-plain-text-seeds.md)) become over a megabyte that devices need. The world's raw data will change more often than code. How does a device get them, and keep them up to date?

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
- **The seeds are the version-controlled starting data, and migrations change it** (Luke, 2027-01-01). When there are too many, they're flattened into the seeds.
- **The data is hypernormalised** (Luke, 2027-01-01). Each thing is stored once, one value to a column. Things are joined by link tables: the fox is one row, each landscape is one row, and a table between them links the fox to each landscape it lives in. Links are by id, and the database refuses an id that isn't there. The files that devices get are made from those tables. The build makes them in memory with SQLite, which comes with Node, and the live database only keeps the finished files (Luke, 2027-01-02). Saves stay in Postgres.
- **The numbers that balance the game are data too, and so are the words of quests** (Luke, 2027-01-01). That's the odds of meeting a rare animal, or how many coins someone starts with. The sums that use them, and how a quest works, stay in code. A photo keeps the numbers it was scored with.
- [`packages/game/src/base.ts`](../../packages/game/src/base.ts) names each file by a hash of its contents, and a data release is a list of names. The device keeps the files and asks for what it lacks.
- Each build adds its own data release the first time anyone asks for it.
- **World data is released by itself** (Luke, 2027-01-01). It has its own number, and its release publishes it to the live database without deploying the website or updating the apps ([0038](0038-number-the-releases.md)). To go back, revert the change and release that. `pnpm --filter @far-afield/api publish-data` is what the release runs.
- **`FORMAT` goes up when a file changes shape.** It's 4 today. A page only takes data releases in a format it can read, so one that was open before keeps working.
- Old data releases stay, because a photo's proof names the one it was taken with ([0016](0016-the-server-takes-the-best-photos-again.md)).
- Without a database, the server hands out the data release that came with its build.

### Consequences

- Good, because most visits download no data at all.
- Good, because wrong data can be put right without a new version of the game.
- Bad, because data can be newer than the code, so `FORMAT` has to be remembered.
- Bad, because data releases are never cleared away. Each file is only stored once, which keeps that small.

### Confirmation

[`e2e/src/app.test.ts`](../../e2e/src/app.test.ts) hands out data releases from a real Postgres in memory. [`src/client/loading.test.ts`](../../apps/web/src/client/loading.test.ts) checks the bar.

## Pros and Cons of the Options

### Files beside the page

- Good, because there was nothing to run.
- Bad, because every correction needed a build. The outlines of locked places are still files beside the page.

## Still open

- **Release world data by itself.** Today each build adds its own, and `publish-data` is run by hand.
- **Add migrations.** Today a release publishes whole files made from the seeds, and there are no migrations. [#44](https://github.com/lukeocodes/far-afield/issues/44)
- **Hypernormalise it.** Nearly everything has a table in [`schema.sql`](../../packages/world-data/base/schema.sql). `sounds.csv` and `decisions.csv` are still read as they are. Some columns still hold lists: the looks, colours and maps in `wild.csv`, a plant's look and colours, a sound's notes, the sides of a map that are sea, and the rules of jobs and achievements. [#44](https://github.com/lukeocodes/far-afield/issues/44)
- **Move the rest into the data.** Map outlines, sizes, neighbours and landscapes are there already. Still in code, so that changing one needs a release of the website: town plans and how each town looks, landmarks, most drawing shapes and colours, how each landscape grows and its weather, each place's music, when each animal calls, what each piece of kit does, clothes, words such as "pride", the numbers that balance the game, and the words of quests. So are the outlines of locked places, which are files beside the page. [#44](https://github.com/lukeocodes/far-afield/issues/44)
- **Fetch a country when it's needed.** A device gets every open one when the game loads, which won't suit many countries. It still has to work offline ([0025](0025-keep-the-whole-page-for-offline-play.md)). [#44](https://github.com/lukeocodes/far-afield/issues/44)
