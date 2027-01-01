---

status: accepted
date: 2027-01-01
decision-makers: Luke Oliff
---

# Number the releases, and have an older page refuse a newer save

## Context and Problem Statement

A release is only known by a code worked out from its files, such as `a1b2c3d`. That says whether two are the same, and not which is newer or whether saves changed. A major version has to be announced ([0034](0034-convert-old-saves-once-apart-from-the-game.md)), so how is one told from another, and what happens when an old page meets a save from a new one?

## Decision Drivers

- People should know when a release changes their save.
- One device can be a version behind another, as the page is kept for offline play ([0025](0025-keep-the-whole-page-for-offline-play.md)).
- An old page mustn't damage a save that it can't read.

## Considered Options

- A number for each release, and an older page that refuses a newer save
- Only the code for each build, as today

## Decision Outcome

Chosen option: "A number for each release, and an older page that refuses a newer save" (Luke, 2027-01-01).

- **The first number goes up when saves have to be converted.** The middle one goes up for something new, and the last for a fix. A change to how data is laid out that older code can still read isn't a reason for a new first number (Luke, 2027-01-01).
- **release-please works the numbers out** from the titles of pull requests, and keeps the changelog (Luke, 2027-01-01). Merging its pull request is the release ([0003](0003-host-on-netlify-with-one-project.md)). [The ticket](https://github.com/lukeocodes/far-afield/issues/13) has all of it.
- **The menu shows the number and the build's code**, such as `1.0.0 (a1b2c3d)`. Staging has changes that the number doesn't.
- **Only the parts that changed are released.** `packages/dev` has no number, because only tests use it. The browser client and the apps share a number, and the server, the world data, the graphics maker and each package have their own. Tags name the part, such as `web-v1.0.0`, which is the first.
- **A release that players would notice needs a new file in `whats-new`** before it can be merged (Luke, 2027-01-01). The game shows those files on its What's new page. They're written for players, with nothing internal, and easier to read than the changelog. `AGENTS.md` in that folder has the format.
- A page that's given a save from a newer major version leaves it alone, and asks to load the new version. **The game already offers Reload when there's one**, so this uses the same message.

### Consequences

- Good, because a player and a bug report can both say which version it was.
- Good, because converting a save on one device can't break it on another.
- Bad, because someone offline with an old page can't open the newer save until they're back online.

### Confirmation

[`release.yml`](../../.github/workflows/release.yml) makes the releases, and [`whats-new.ts`](../../.github/scripts/whats-new.ts) checks for the new file. release-please was tried here first, without changing anything. It reads a SHA-256 repository, starts at `1.0.0`, and releases what uses a package when the package changes.

## Pros and Cons of the Options

### Only the code for each build

- Good, because nobody has to choose a number.
- Bad, because it can't say which of two is newer.

## Still open

- **Refuse a newer save.** The server already turns away any save that isn't version 1. The page doesn't look.
- **Give the server its own number.** It's still inside `apps/web`, so it shares the website's.
- **Release world data without the website.** It has its own number, and a change to it still releases the website too, as the website's build has the data inside. That stops when the data goes out by itself ([0014](0014-world-data-comes-in-data-releases.md)).
- **The graphics maker draws with code from `apps/web`**, so a change there reaches its page without a new number, until the drawing code is a package of its own ([0041](0041-one-repository-of-small-packages.md)).
