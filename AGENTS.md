# Far Afield

A wildlife photography game set in the real world. People play it, so what's in it has to be true, and their games have to survive every release.

- Use the words in [`CONTEXT.md`](CONTEXT.md).
- Read the [decision records](docs/decisions) on your subject before you propose anything. They settle most questions.
- A PR that changes a decision rewrites its record to match, as if it had always been so.
- Every change comes with its test.
- One small job per PR. Write its description from [the template](.github/pull_request_template.md), even from the command line, and fill in the optional sections that its risk asks for.
- **Only Luke approves, merges, deploys, or changes `.github` and `scripts/deploy`.** If your work needs one of those, stop and ask.
- This repo is public. Keep secrets, account details and database names out of files, issues and PRs.

## World data

The database drives the whole game, and the game draws everything from it. **Read [`packages/world-data/AGENTS.md`](packages/world-data/AGENTS.md) before you change world data, or put anything about a place, an animal or a thing in code.**

Every fact has a source, and its licence has to let people sell the data. The [`firm-up`](.agents/skills/firm-up/SKILL.md) skill finds them.

## What breaks old photos, saves and scores

A photo is a few numbers, and the game draws and scores it again each time. So these change photos people already have:

| Change                                                                                      | Keep the old ones right                                                                                                                                                        |
| ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| A map's line in the seeds, its ways or its sea                                              | Put the old line in `maps-before.csv`, and its old ways and sea in `map-ways-before.csv` and `map-sea-before.csv` ([0007](docs/decisions/0007-grow-each-map-from-one-line.md)) |
| A town's streets, once photos have been taken there                                         | Give it a new plan, leave the old one alone, and say which it was in `towns-before.csv` (0007)                                                                                 |
| How a landscape grows, in `biome-growth.csv`                                                | Add a new edition of its row and leave the old one alone. Put each map that has it in `maps-before.csv`, as above, with the edition it grew (0007)                             |
| How land grows, in `land.ts`                                                                | Raise `VERSION` there (0007)                                                                                                                                                   |
| Where animals can be, in `spots.ts`                                                         | Do it only when new data says to, so that older data keeps its spots, and raise `FORMAT` (0016, 0018)                                                                          |
| The sums for weather, time, or which animals are where, or a row in `landscape-weather.csv` | Ask Luke first ([0008](docs/decisions/0008-work-out-time-and-weather.md), [0016](docs/decisions/0016-the-server-takes-the-best-photos-again.md))                               |
| How a photo is scored                                                                       | Only when something's broken ([0017](docs/decisions/0017-one-leaderboard-for-everyone.md))                                                                                     |
| An id in the seeds                                                                          | Ids are for good. Correct the row, and keep its id                                                                                                                             |
| The shape of a world data file                                                              | Raise `FORMAT` in `base.ts` ([0014](docs/decisions/0014-world-data-comes-in-data-releases.md))                                                                                 |
| The shape of a save                                                                         | Older saves have to fit ([0034](docs/decisions/0034-convert-old-saves-once-apart-from-the-game.md))                                                                            |

## Commits and PRs

Titles are Conventional Commits, such as `feat: add otters`. Commits made by Luke's software factory end with this line, and no other AI credit:

```text
Co-Authored-By: thefactoryoliff <376407345+thefactoryoliff@users.noreply.github.com>
```

If players would notice the change, add a file to [`whats-new`](apps/web/whats-new/AGENTS.md).

Before you push, run `pnpm format`, then `LIFE_ORIGIN=https://lifespace.social pnpm check`.

## Where things are

- [`docs/how-to`](docs/how-to): steps for running the game, and for adding things to it
- [`docs/agents/issue-tracker.md`](docs/agents/issue-tracker.md): read before you open or change an issue
