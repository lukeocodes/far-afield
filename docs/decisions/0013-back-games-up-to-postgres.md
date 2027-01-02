---

status: accepted
date: 2027-01-01
decision-makers: Luke Oliff
---

# Back games up to Postgres every ten minutes, and let the player settle a conflict

## Context and Problem Statement

A game lives on one device, which can be lost, cleared or swapped for another. What does the cloud keep, how often, and what happens when two devices disagree?

## Decision Drivers

- Small, compressed and infrequent (Luke, 2027-01-01).
- Nobody should lose much, and nothing should be replaced without asking.
- Someone else should be able to run the game without setting up a database.

## Considered Options

**Where**

- Postgres on Neon, and Netlify Blobs for anyone without it
- Netlify Blobs or Netlify's own database

**When two devices disagree**

- Ask the player which to keep

## Decision Outcome

Chosen option: "Postgres on Neon, and Netlify Blobs for anyone without it". Blobs or Netlify's database were suggested as less to set up, and Luke chose Neon's free plan, with a database of the game's own (Luke, 2026-12-31). Blobs also can't put scores in order, so there's no shared leaderboard on them.

- [`src/client/home.ts`](../../apps/web/src/client/home.ts) sends a backup a minute after a new game begins, about every ten minutes while there's something new, and when the player leaves if it can. Only new photos go.
- Each backup has a version. A device that's out of date can't replace a newer copy, and **the player picks which to keep**.
- Backup and restore has a page of its own in the menu ([`src/client/backups.ts`](../../apps/web/src/client/backups.ts)).
- The server makes the tables in [`schema.sql`](../../services/api/schema.sql) itself when it first needs them, and only ever adds to them. A release never waits for someone to change the database.
- **Staging and live refuse to start without a database** (Luke, 2027-01-01), so Blobs are never used there by mistake. Previews use Blobs, and each one's saves belong to it alone ([0003](0003-host-on-netlify-with-one-project.md)).
- **`SAVES` is settled when the game is built** ([`packages/api-spec/src/where.ts`](../../packages/api-spec/src/where.ts)). A build for Blobs never looks at the database. Neither does a preview, whatever `SAVES` says, so it can't reach real games. With no setting it's Postgres.
- Any other storage is another `Store`, like those in [`services/api/src`](../../services/api/src).
- **One older copy is kept as well as the latest** (Luke, 2027-01-01), so that a bad backup can't replace the only good one. It isn't built yet.
- People can delete a game, and every copy goes too.

### Consequences

- Good, because a backup is small. One was about 1.5 KB in the tests ([#27](https://github.com/lukeocodes/life-games/pull/27)).
- Good, because another device brings back the whole game.
- Bad, because up to ten minutes can be lost with a device.
- Bad, because there are two stores to keep working, and only one of them has everything.

### Confirmation

[`e2e/src/app.test.ts`](../../e2e/src/app.test.ts) brings games back on other devices and tries to overwrite newer ones. [`services/api/src/postgres.test.ts`](../../services/api/src/postgres.test.ts) and [`services/api/src/blobs.test.ts`](../../services/api/src/blobs.test.ts) check each store.

## Pros and Cons of the Options

### Netlify Blobs or Netlify's own database

- Good, because Blobs need no setting up, which is why they're still there for anyone running their own copy.
- Bad, because Blobs can't be sorted. Why Luke preferred Neon to Netlify's own database wasn't written down.

## Still open

- **Keep the older copy.** Today each backup takes the place of the last one. How old the second copy should be, and how someone gets it back, haven't been decided.
