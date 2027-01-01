# Helping out

Thank you for wanting to help. Luke reads, approves and merges every change, so please be patient.

## Send a PR

These can go straight to a PR:

- A corrected fact, name or spelling, with its source
- A small bug fix
- A fix that makes the game easier to use for someone with a disability

## Open an issue first

[Open an issue](https://github.com/lukeocodes/far-afield/issues/new/choose) before you start on any of these, so you don't spend time on something we can't take:

- New animals, plants or drawings
- New features or rules
- Countries and borders
- Anything that changes how the game looks

The design files aren't in this repo yet, so Luke decides on changes to the look.

**Do you know a country well?** We'd love your help. Before a country opens, someone from there checks its music, its flag and how its towns are drawn.

## What we can't take

- Translations, for now. They're planned for after the full release.
- Adverts, payments or tracking, ever. The game is [free, and always will be](CREDITS.md).
- Copied work, unless its licence allows it.

## Facts need a source

Say where a fact comes from in your PR. A page you've read is fine for a single fact. To copy in data, such as a list or a shape, its licence has to let people sell it: public domain, CC0 and CC BY all do. Licences for non-commercial use don't, and neither do share-alike ones such as OpenStreetMap's.

Most facts are in plain text files in [`packages/world-data/base`](packages/world-data/base), and you can edit those on GitHub. [How to fix a fact](docs/how-to/fix-a-fact.md) has the steps.

## Try your change

You need [Node 24](https://nodejs.org) and [pnpm](https://pnpm.io).

```sh
pnpm install
pnpm dev
```

Open <http://localhost:5182>. There are [guides](docs/how-to) for running it, adding an animal or plant, and more. Before you send a PR, run these:

```sh
pnpm format
pnpm typecheck
pnpm test
```

Keep each PR to one small job, and add a test if you changed any code. Give it a title such as `fix: move the otters to the coast`.

A PR that's quiet for two weeks gets a warning, and closes a week later. Say so if you need longer.

Only Luke changes anything in `.github` or `scripts/deploy`.

## Using AI

Much of this project is made with AI, and you can use it too. Say so in your PR, make sure you understand what you're sending, and give a real source for every fact. An AI isn't a source.

Please leave `thefactoryoliff` out of your commits. It's only for the ones Luke's software factory makes.

## Licences

There's nothing to sign. What you send comes in under this repo's own licences: [MIT](LICENSE) for code and data, and [CC0](apps/graphics-maker/LICENSE) for the graphics maker's pictures.

Please follow our [code of conduct](CODE_OF_CONDUCT.md). If you've found a security problem, [tell us in private](SECURITY.md).
