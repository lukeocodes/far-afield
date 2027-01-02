---

status: accepted
date: 2027-01-01
decision-makers: Luke Oliff
---

# Draw every animal and plant from a line of text, on one base for each real kind

## Context and Problem Statement

There are 676 animals in the open places alone, and hundreds of trees, flowers and grasses would follow with each new place. How do we draw them all, and keep them looking like one game?

## Decision Drivers

- The same drawing is used in the game, its shops, the guidebook and invites, at any size.
- Two animals of a kind shouldn't look identical (Luke, 2026-12-30).
- Anyone should be able to make their own from the same parts (Luke, 2026-12-31).

## Considered Options

**Animals**

- A base for each real kind of animal, with any coat on any body
- A few general bases, such as one for anything with four legs
- Each drawn by hand

**Plants**

- Base trunks, leaves, bark, blossom and fruit, put together the same way
- One drawing for each sort of tree, and one grass and one flower for everywhere

## Decision Outcome

Chosen option: "A base for each real kind of animal, with any coat on any body". Luke: horse, zebra, mustang and unicorn are one base, and "I never intended '4 leg base' to be a base" (2027-01-01).

- An animal is a body in [`wild.csv`](../../packages/world-data/base/wild.csv), with features in `wild-looks.csv` and colours in `wild-colours.csv`. The game puts them together as a recipe. `lioness pattern=rosettes` is a leopard.
- [`packages/drawing/src/patterns.ts`](../../packages/drawing/src/patterns.ts) has the coats, and [`packages/drawing/src/shapes.ts`](../../packages/drawing/src/shapes.ts) lists every base and every choice it has.
- **The build draws each animal once from its line, and devices get the finished shapes** (Luke, 2027-01-02). [`packages/drawing/src/files.ts`](../../packages/drawing/src/files.ts) does that, so the page has no code for drawing animals. It also works out exactly how much room each one takes up, because photos are scored by it.
- Any species can have males and females drawn. See [0036](0036-official-animals-and-both-sexes.md).
- Marks and sizes vary a little for each one, by chance that always comes out the same.

Chosen option for plants: "Base trunks, leaves, bark, blossom and fruit" (Luke, 2026-12-31). Each is a line in [`plants.csv`](../../packages/world-data/base/plants.csv), and grasses and flowers have blades, stems and heads. [`packages/drawing/src/living.ts`](../../packages/drawing/src/living.ts) draws a plant from its line. That happens in the page, because the season changes it and no two are quite alike.

**The graphics maker uses the same drawings**, so that anyone can make their own (Luke, 2026-12-31). It's its own app and command, in `apps/graphics-maker`, and uses `packages/drawing` as it is ([#9](https://github.com/lukeocodes/life-games/pull/9)). What it makes is CC0. The code stays MIT.

### Consequences

- Good, because a new species is usually one line.
- Good, because a new or better animal reaches players as data, without a new client.
- Bad, because finished shapes are bigger than lines of text. The 682 animals of the UK and Kenya are about 0.65 MB to download.
- Good, because a better horse is a better zebra too.
- Bad, because a kind with no base needs one drawn in code first.
- Bad, because the graphics maker imports from inside the game, so moving either one affects both. That ends when the drawings have a package of their own ([0041](0041-one-repository-of-small-packages.md)).

### Confirmation

- [`packages/drawing/src/files.test.ts`](../../packages/drawing/src/files.test.ts) checks that every animal's finished drawing is the one the graphics maker would make.
- [`packages/game/src/seeds.test.ts`](../../packages/game/src/seeds.test.ts) checks the drawings of each body, and [`packages/game/src/plants.test.ts`](../../packages/game/src/plants.test.ts) that every plant only uses words the drawings know.
- The graphics maker has a test that compares the list of choices with what the code looks for.

## Pros and Cons of the Options

### A few general bases

- Good, because there were fewer to draw.
- Bad, because different animals, such as rabbits and hippos, came out as the same one in another size. [#20](https://github.com/lukeocodes/life-games/pull/20) to [#28](https://github.com/lukeocodes/life-games/pull/28) replaced them.

### Each drawn by hand

- Good, because each can be exactly right.
- Bad, because there are too many. 27 are still drawn by hand, in [`drawings.json`](../../packages/world-data/base/drawings.json).

### One drawing for each sort of tree

- Bad, because "trees are always the same" (Luke, 2026-12-31).
