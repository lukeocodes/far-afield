---

status: accepted
date: 2027-01-01
decision-makers: Luke Oliff
---

# Run the quick checks on every pull request, and the long ones on main

## Context and Problem Statement

Playing the whole game in a browser takes many minutes, and much of the game can only be seen to work by playing it. Several changes are often in progress at once. What runs where, and what has to pass before a merge?

## Decision Drivers

- A broken first screen must never go live.
- Much of the game can only be seen to work by playing it.
- GitHub's standard machines are free for a public repository.
- Workflows and deploy scripts run with secrets, so only Luke changes them (Luke, 2027-01-01).

## Considered Options

- Quick checks on every pull request, and the whole play-through on `main` and before a release
- Unit tests on GitHub, and browser checks on our own machines
- Everything on every pull request

## Decision Outcome

Chosen option: "Quick checks on every pull request, and the whole play-through on `main` and before a release" (Luke, 2027-01-01). [The ticket](https://github.com/lukeocodes/far-afield/issues/7) has all of it.

On every push to a pull request, all of these have to pass:

- The linter, types, unit tests and builds, which `pnpm check` also runs.
- **`test:onboarding`.** It gets from the title into a new game in Safari's engine and Chrome, as a phone, a tablet and a computer. Luke asked for it (2027-01-01).
- No packages import each other in a circle ([0041](0041-one-repository-of-small-packages.md)).
- The title is a Conventional Commit, such as `feat: add otters`. It has a `!` if the version of saves changes ([0038](0038-number-the-releases.md)).
- Nobody but Luke has changed `.github` or `scripts/deploy`. This check runs from `main`'s copy of the workflow, so a pull request can't edit it out.

After every merge to `main`, [`play-through.yml`](../../.github/workflows/play-through.yml) runs the long ones: `test:browser` plays all of the game and `test:keys` plays with only a keyboard. A failure opens one issue, and the next run that passes closes it. They run again on each release's pull request, which can't be merged if they fail.

- A pull request that's been quiet for 14 days gets a warning, and closes at 21 ([`quiet-prs.yml`](../../.github/workflows/quiet-prs.yml)).
- Every change goes through a pull request, Luke's included. They're squashed into one commit, and commits are signed.
- Workflows on a pull request from outside wait for approval, and never get secrets.
- Rules are written so that they can be tested without a browser, which is why `packages/game` and `packages/world` know nothing about the page.
- The server's tests run against a real Postgres in memory (pglite).

### Consequences

- Good, because nothing merges with a broken first screen.
- Good, because nobody has to remember to run the long checks.
- Bad, because a fault that only the long checks find is already on `main`, and on staging.
- Bad, because no test browser has an iPhone's bars, keyboard or heat. Changes to those need a real one.

### Confirmation

The rules on `main` say which checks have to pass. [`pull-request.yml`](../../.github/workflows/pull-request.yml) checks the title and the protected folders. The browser checks are in [`browser`](../../apps/web/browser).

## Pros and Cons of the Options

### Unit tests on GitHub, and browser checks on our own machines

- Good, because it saved GitHub's minutes. Luke asked for care with those (2026-12-31), and it was how life-games worked.
- Bad, because GitHub couldn't tell if someone skipped the browser checks.

### Everything on every pull request

- Good, because nothing could be merged without it.
- Bad, because every push would wait many minutes.
