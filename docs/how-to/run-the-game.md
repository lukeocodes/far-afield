# Run the game on your machine

You need [Node 24](https://nodejs.org) and [pnpm](https://pnpm.io). You don't need an account or a database.

1. Copy the repository, then install what it uses:

   ```sh
   git clone https://github.com/lukeocodes/far-afield.git
   cd far-afield
   pnpm install
   ```

   If Git says it doesn't know the object format, update it. This repository uses SHA-256, which older tools can't read.

2. Start it:

   ```sh
   pnpm dev
   ```

3. Open <http://localhost:5182>, and press Play.

The page reloads when you change a file. Stop it with Ctrl and C.

## Play it inside pretend Life

`pnpm dev` also starts pretend Life, with made-up players, at <http://localhost:4402/games/far-afield>. Use it to check anything about signing in.

## Skip ahead

Stop the game, run this, and start it again:

```sh
pnpm --filter @far-afield/web seed
```

Sam, the player in pretend Life, now has coins, kit and a passport. If you've played as Sam since the last backup, the game asks which save to keep.

Saves are in your browser, with a copy in `apps/web/.saves`. To start again, delete the game from its settings.

## Check your change

| Command                                         | What it checks                           |
| ----------------------------------------------- | ---------------------------------------- |
| `pnpm format`                                   | Style. It fixes what it can              |
| `pnpm typecheck`                                | Types                                    |
| `pnpm test`                                     | The rules, the world data and the server |
| `pnpm --filter @far-afield/e2e test:onboarding` | Starting a new game, in real browsers    |
| `pnpm --filter @far-afield/e2e test:keys`       | Playing with only a keyboard             |
| `pnpm --filter @far-afield/e2e test:browser`    | Nearly everything in the game            |

The last three build the game first, and need Playwright's browsers:

```sh
pnpm --filter @far-afield/e2e exec playwright install chromium webkit
```

Two things only work in a finished build: playing offline, and the links people share after a catch.
