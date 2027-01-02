---

status: accepted
date: 2027-01-01
decision-makers: Luke Oliff
---

# Host on Netlify, with one project for staging and live

## Context and Problem Statement

The game needs somewhere to serve its page and run a little code. Where does it run, how does a change go live, and how do we try one without touching real games?

## Decision Drivers

- It isn't hosted on Life's own Cloudflare account (Luke, 2026-12-30).
- It has to fit in a free plan, where builds and requests are limited.
- Trying out a change must never touch a real player's game.
- A release will also have to build and submit the iOS and Android apps.
- Nobody outside can ever start a deploy by themselves, not even a preview (Luke, 2027-01-01).

## Considered Options

**The host**

- Netlify
- Vercel, or another free host

**Live and staging**

- One Netlify project, with separate values for each
- A project for each

**Releasing**

- `main` goes to staging, and merging a release pull request puts it live
- `main` goes to staging, and a workflow started by hand takes staging live
- Merging to `main` puts it live
- Upload each build by hand

**Previews**

- Netlify makes one for every pull request
- Our own workflow makes one when a maintainer adds a label

## Decision Outcome

Chosen option: "Netlify". Luke suggested Netlify, Vercel or an equivalent (2026-12-30) and then settled on it: "netlify is fine" (2026-12-31). Nothing else was compared.

Chosen option: "One Netlify project, with separate values for each", because Netlify can give a secret a different value for each, and the project and its databases were already there (Luke, 2026-12-31).

Chosen option: "`main` goes to staging, and merging a release pull request puts it live" (Luke, 2027-01-01). One ticket has [how it's deployed](https://github.com/lukeocodes/far-afield/issues/11), and another has [the release steps](https://github.com/lukeocodes/far-afield/issues/13).

Chosen option: "Netlify makes one for every pull request" (Luke, 2027-01-02), because staging and live already come from Netlify's own link to GitHub, and it needs no token or workflow of ours.

|             | Staging                     | Live                                        | Preview                               |
| ----------- | --------------------------- | ------------------------------------------- | ------------------------------------- |
| Starts when | `main` changes              | Luke merges the release pull request        | A pull request is opened or changed   |
| Branch      | `main`                      | `production`, which only the workflow moves | The pull request's                    |
| Saves       | Neon, with its own database | Neon, with its own database                 | Netlify Blobs, kept with that preview |

- **release-please keeps one pull request open** with the parts that changed and their next numbers. It has to pass every check, including the long ones and every build. Merging it makes the GitHub releases, and the same run puts out only those parts: the website, the apps, the world data or the graphics maker ([0038](0038-number-the-releases.md)).
- **The graphics maker has a Netlify project of its own**, and goes live from `production` in the same way (Luke, 2027-01-01). It has no staging.
- **To undo a release**, put the previous deploy back in Netlify, fix `main` and release again. If the world data was bad, revert it and release that ([0014](0014-world-data-comes-in-data-releases.md)). `production` never moves backwards, and a tag is never used twice.
- **A preview of a fork waits for Luke to approve it in Netlify**, once he has read the code. That's Netlify's [untrusted deploys policy](https://www.netlify.com/changelog/2026-11-16-untrusted-deploys-policy/), set to "Require approval".
- **A preview never gets our real values**, because it runs whatever code is in the pull request. In Netlify, each secret has one value for live and another for branch deploys, and none for previews. `main` is the only branch that deploys besides `production`, so the branch ones are staging's. Netlify won't take a value for a branch called `main` by name.
- Each preview's build makes up its own session secret ([`vite.config.ts`](../../apps/web/netlify/vite.config.ts)), and nobody can sign in with Life there.
- **A preview's saves belong to that one build**, so each push starts with none in the cloud. Netlify deletes them with the preview, [after 30 days on our plan](https://docs.netlify.com/deploy/manage-deploys/manage-deploys-overview).
- Staging's address isn't shared, and a `noindex` header keeps crawlers away.
- **Nobody can sign in with Life on staging**, because Life doesn't know its secret. Its saves and leaderboard are in a Neon branch called `staging`.
- Staging and live refuse to start without a database ([0013](0013-back-games-up-to-postgres.md)).
- The server and the page are deployed together. People update apps slowly, so **the server has to keep working with older ones**.
- [`netlify.toml`](../../apps/web/netlify.toml) skips a deploy when nothing the game is made of has changed, because each one uses up the plan. **A new folder the game is built from has to be added there.**
- There are four functions: [`api.mjs`](../../apps/web/netlify/functions/api.mjs) for most of the server, [`games.mjs`](../../apps/web/netlify/functions/games.mjs) for signing in and backups, which has a tighter rate limit, [`data.mjs`](../../apps/web/netlify/functions/data.mjs) for the files of world data, which has a looser one, and [`invites.mjs`](../../apps/web/netlify/functions/invites.mjs) for sharing. Invites are apart because drawing a PNG adds about 3 MB that nothing else needs ([#40](https://github.com/lukeocodes/life-games/pull/40)).
- `GET /api/health` says whether the server can read saves, so that something outside can call it and tell Luke when it can't ([0032](0032-track-nobody-and-delete-everything.md)).
- Everything else is written for any host. The server is one function from a web `Request` to a `Response` ([`services/api/src/app.ts`](../../services/api/src/app.ts)), and only `netlify.ts` files know about Netlify.

### Consequences

- Good, because what goes live has already run on staging.
- Good, because moving to another host means writing one small file and another `Store`.
- Good, because nobody presses a button or types a number, and a part that hasn't changed isn't released.
- Bad, because a release is on GitHub a little before it's live. It's built and tested on its pull request first, so it should seldom fail after that.
- Bad, because previews have no shared leaderboard, so that can only be tried on staging.
- Bad, because the plan's limits shape the design: games run on the device ([0012](0012-games-run-on-the-players-device.md)) and world data is only fetched when it changes ([0014](0014-world-data-comes-in-data-releases.md)).

### Confirmation

Staging, before each release. [`e2e/src/app.test.ts`](../../e2e/src/app.test.ts) runs the server without Netlify.

## Pros and Cons of the Options

### A project for each

- Bad, because Luke wanted one app, and everything would be set up twice.

### Merging to `main` puts it live

- Good, because there's nothing else to do.
- Bad, because there's nowhere to try a change first, and a merge can't wait for apps to be built. It was how life-games worked.

### A workflow started by hand takes staging live

- Good, because the release could be announced last, once everything was live.
- Bad, because it's one more manual step, and someone has to choose the number and write the notes.

### Upload each build by hand

- Bad, because what was live could differ from `main`. It was how the game went out before [#7](https://github.com/lukeocodes/life-games/pull/7) was merged.

### Our own workflow makes a preview when a maintainer adds a label

- Good, because nothing at all is built until someone asks.
- Bad, because GitHub has to hold a token that can deploy anything on our Netlify account.
- Bad, because it's two workflows and their scripts to look after, and another job to delete old saves.

## Still open

- **Add `preview-mobile`** when there are apps for it to build.
- **What happens when a free plan runs out?** Nothing is planned. It will be dealt with over time (Luke, 2027-01-01). Running games on the device and fetching only what changed has already cut requests a lot.
