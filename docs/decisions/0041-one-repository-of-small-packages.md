---

status: accepted, not built yet
date: 2027-01-01
decision-makers: Luke Oliff
---

# Keep everything in one repository of small packages, laid out like Life

## Context and Problem Statement

The game began as one folder in life-games, and the graphics maker reached into it for its drawings. Now the game has a repository of its own, with iOS and Android apps to come. What goes where, and what may use what?

## Decision Drivers

- The game and the graphics maker should be separate, and share the data and the drawings (Luke, 2027-01-01).
- The mobile apps need the page without the server.
- It should match how Life is laid out (Luke, 2027-01-01).

## Considered Options

**Layout**

- Apps, services and packages, as in Life
- One folder for the game, as in life-games

**Getting there**

- Move the code first, then split it in small pull requests
- Split it before it moves

## Decision Outcome

Chosen options: "Apps, services and packages, as in Life" and "Move the code first" (Luke, 2027-01-01). [The ticket](https://github.com/lukeocodes/far-afield/issues/10) lists every move.

| Folder                          | What's in it                                                                                     | Uses                                                               |
| ------------------------------- | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------ |
| `apps/web`                      | The game's page, which the mobile apps will carry                                                | `game`, `drawing`, `world`, `world-data`, `api-spec`, `ui`, `life` |
| `apps/graphics-maker`           | The page and command that draw animals, trees and people                                         | `drawing`, `world`, `world-data`, `ui`                             |
| `apps/mobile`                   | Kept free for the iOS and Android apps                                                           |                                                                    |
| `services/api`                  | The server                                                                                       | `game`, `drawing`, `world`, `world-data`, `api-spec`, `life`       |
| `packages/world-data`           | The seeds, what reads them, and the Python tools that make them                                  | nothing                                                            |
| `packages/world`                | Maps, weather and time                                                                           | `world-data`                                                       |
| `packages/drawing`              | Animals, plants, people and scenery                                                              | `world`                                                            |
| `packages/game`                 | How the game plays, for the page and the server                                                  | `drawing`, `world`, `world-data`                                   |
| `packages/api-spec`             | What the page and the server must agree on ([0042](0042-the-api-is-written-in-openapi-first.md)) | `game`, `life`                                                     |
| `packages/ui`                   | Shared buttons, colours and text styles                                                          | nothing                                                            |
| `packages/life`, `packages/dev` | Talking to Life, and pretend Life                                                                |                                                                    |
| `e2e`                           | The browser checks, and tests that need the page and the server                                  | anything                                                           |
| `scripts/deploy`                | Deploying and releasing, which only Luke changes                                                 |                                                                    |

- Names start with `@far-afield/`. Every package is private, so nothing goes to npm.
- **It's `game`, not "rules" or "engine"** (Luke, 2027-01-01). It has all the game logic, and nothing in it is meant for other games.
- Everything's in its place but `apps/mobile`, which hasn't been started, and the browser checks, which are still in `apps/web/browser`.
- **Nothing in the page uses the server.** `apps/web` only names `services/api` to run it beside the page in development, and to build the two together for Netlify.
- One `pnpm dev` at the top starts everything.
- **The repository uses SHA-256**, as life-games does (Luke, 2027-01-01). GitHub can't change that later. A clone picks it up by itself, and some older tools can't read it.

### Consequences

- Good, because a mobile app can carry the page without the server.
- Good, because the graphics maker no longer depends on the game.
- Bad, because there are more folders to learn.
- Bad, because `packages/life` and `packages/dev` are copies of the ones in life-games. Each repository changes its own, and nothing keeps them in step.

### Confirmation

`pnpm install` fails if packages use each other in a circle, which `disallowWorkspaceCycles` in [`pnpm-workspace.yaml`](../../pnpm-workspace.yaml) turns on. A script that reads the imports found none in this layout.

## Pros and Cons of the Options

### One folder for the game

- Good, because nothing had to be split.
- Bad, because the graphics maker had to import from inside the game.

### Split it before it moves

- Bad, because if something broke, nobody could tell whether the move or the split had done it.

## Still open

- **Move the browser checks to `e2e`.** What runs them is in `.github`, so Luke has to agree to it first.
