# Release the game

Only Luke can do this. Merging the release PR is the whole job.

1. **Open the release PR.** It's called `chore: release main`, and it's updated after every merge. It lists what changed, and the next number for the game and for the graphics maker.
2. **Look at staging.** It already runs everything in the PR.
3. **Wait for its checks.** They play the whole game, so they take a while. If `whats-new` fails, add a file to [`whats-new`](../../apps/web/whats-new/AGENTS.md) in another PR.
4. **Merge it.** The releases appear on GitHub, and `production` moves forwards. Netlify then deploys each site that changed.
5. **Check the live game.** Its menu shows the new number.

## Go back to the release before

1. In Netlify, open the project's deploys, find the one from before and publish it.
2. Fix the problem on `main`, and release again.

Never move `production` backwards, and never use a number twice.

## Set it up

The workflow needs a secret called `RELEASE_TOKEN` in the repo's settings. It's a fine-grained token from Luke's account for this repo only, and it can write contents, issues and pull requests. When it runs out, releases stop until there's a new one.

release-please can't sign its commits, and `main` only takes signed ones. So the workflow has GitHub make each one again, signed ([`sign-release.ts`](../../scripts/deploy/sign-release.ts)).
