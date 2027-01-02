---

status: accepted
date: 2027-01-01
decision-makers: Luke Oliff
---

# Keep everything about the world as plain text seeds, apart from test data

## Context and Problem Statement

The game knows 249 places, over 2,800 maps, 1,705 animals, and plants, towns, prices, jobs and sounds. Where does all that live, and how does someone correct it?

## Decision Drivers

- It's open source, so people should be able to read a fact and fix it.
- Development needs made-up players, which must never reach the live game.
- Many facts came from a script or from general knowledge, so they have to be easy to correct.

## Considered Options

- CSV and JSON files in the repository, with test data in its own folder

No other option was written down.

## Decision Outcome

Chosen option: "CSV and JSON files in the repository", which is what Luke asked for: all the world data stored as seeds, since the game is open source, with separate test data for development (Luke, 2026-12-30).

- [`packages/world-data/base`](../../packages/world-data/base) is the world, and [its README](../../packages/world-data/README.md) says what's in each file. [`sample-players`](../../apps/web/sample-players) is made up, and never used in production.
- **The seeds are where the data starts, and migrations change it** ([0014](0014-world-data-comes-in-data-releases.md)). A migration is plain text too, in SQL.
- One line is one thing: an animal, a plant, a map, a coat or a price. Adding one seldom needs any code. A list of things is a file of its own, with one to a line ([0014](0014-world-data-comes-in-data-releases.md)).
- **What people read about an animal or a place isn't in the seeds.** It's loaded from Wikipedia when they open the page (Luke, 2027-01-01). See [0028](0028-look-facts-up-in-the-players-browser.md). The seeds hold what the game needs to run: where an animal lives, when it's about, how big and how shy it is.
- A row marked `draft` was named by a script.
- **The animal list was put together with AI** (Luke, 2027-01-01). Luke asked for free and open data. The sources we can name are the AI's general knowledge, GBIF (to check names, draft countries and add some animals) and Wikipedia's lists of national animals. No other list was written down. The seeds hold facts, and no article text.
- Sources have to allow it. Outlines are Natural Earth's (public domain), landscapes are from Ecoregions2017 (CC BY 4.0), names are Unicode CLDR's, and only GBIF records under CC0 or CC BY are used. The list is in the seeds' README.
- **Someone checks a country's animals against a source before it opens**, and goes back over the UK and Kenya (Luke, 2027-01-01). This is about the numbers and habits in `wild.csv`.
- **We keep one list of the sources we use, and no record of which facts are right or wrong** (Luke, 2027-01-01). The skill [`firm-up`](../../.agents/skills/firm-up/SKILL.md) has the list, and says how to make the data more accurate from it. A wrong fact is simply corrected.
- **Nothing is ever removed. It's only updated or fixed** (Luke, 2027-01-01). When a fact is corrected, people keep the photos and points they have.
- **Data that's only free for non-commercial use stays out of the repository** (Luke, 2027-01-01). Anyone may sell what's in here, so the game can link to such data or load it live, and never copy it in.
- Players' devices get world data, made from the seeds and migrations, in data releases, which needn't wait for a build ([0014](0014-world-data-comes-in-data-releases.md)).

### Consequences

- Good, because a mistake about an animal is a one-line change that anyone can suggest.
- Good, because the game runs from a fresh clone without a database.
- Bad, because seeing a fact as it is now means reading its seed and then the migrations, until they're flattened.
- Neutral, because the live game does read its data from a database, but that's made from these files.

### Confirmation

[`packages/game/src/seeds.test.ts`](../../packages/game/src/seeds.test.ts) checks that nothing open is missing a piece. The tables refuse an id that's used twice or doesn't exist, and a migration that takes one away.

## Still open

- **Nobody has checked the habits in `wild.csv` and `wild-*.csv`**, and Wikipedia doesn't correct them. The lengths, habits and homes are from general knowledge, they decide where and when an animal is found, and the guidebook shows the length. They have to be checked before a place opens, and the UK's and Kenya's still have to be. The maps, flowering times and how common each plant is in `plants.csv` are from general knowledge too. [#38](https://github.com/lukeocodes/far-afield/issues/38) and [#45](https://github.com/lukeocodes/far-afield/issues/45)
- **Nobody kept a list of the GBIF datasets used**, or a download link, so we can't credit each one or show that they were all CC0 or CC BY. The list of sources names them from now on.
