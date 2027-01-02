---

status: accepted
date: 2027-01-01
decision-makers: Luke Oliff
---

# Draw the whole world, and open places one at a time

## Context and Problem Statement

The world has 249 places, and each needs animals, plants, music, towns and checking before it's worth visiting. What does a player see of the rest meanwhile?

## Decision Drivers

- The first release is a working UK and Kenya, and more comes in phases (Luke, 2026-12-31).
- **Every country, region and self-governing area opens eventually** (Luke, 2027-01-01). Areas whose status isn't settled wait for a better way ([0005](0005-names-and-borders-follow-iso-and-the-un.md)).
- The world map should still look like the world.
- Nobody should learn what's coming by reading the page's files.

## Considered Options

- Show every place, and open them one by one

No other option was written down.

## Decision Outcome

Chosen option: "Show every place, and open them one by one", because Luke asked for the UK and Kenya first, with the rest drawn but greyed out so people can't zoom in on what isn't released (Luke, 2026-12-30).

- `released` in [`places.csv`](../../packages/world-data/base/places.csv) says what's open. Today that's the UK, with 53 maps, and Kenya, with 19. There are 7 towns and 13 areas of sea.
- A locked place is grey on the globe. The build leaves the names of its maps and towns out of the page's files. They're in the repository for anyone to read, because it's public.
- All 249 already have maps, towns and animals in the seeds, mostly as drafts.
- `world.py` finds a country's areas by itself. For more of them, and real ones, they're chosen by hand in a file such as [`tools/world/areas/GB.csv`](../../packages/world-data/tools/world/areas/GB.csv), as the UK's 53 were ([#52](https://github.com/lukeocodes/life-games/pull/52)). That came from Luke wanting more of the UK's landscapes while keeping maps procedural (Luke, 2027-01-01).
- **A country needs four things before it opens** (Luke, 2027-01-01): animals that someone has checked ([0004](0004-the-world-is-plain-text-seeds.md)), at least one town with its landmark, music of its own, and its official animal ([0036](0036-official-animals-and-both-sexes.md)).
- **A new game starts in one town for each country** (Luke, 2027-01-02). The UK has four starts, because England, Scotland, Wales and Northern Ireland count as a country each here. They're in [`start-towns.csv`](../../packages/world-data/base/start-towns.csv), and today they're London, Edinburgh, Cardiff, Belfast and Nairobi. Every other town can be travelled to. People look round each one before they pick, with three animals that live there from [`start-animals.csv`](../../packages/world-data/base/start-animals.csv).
- **The first of those towns is behind everything before it too** (Luke, 2027-01-02): the welcome, the profile and making a character. It doesn't change until someone looks at another. It's London for the first release, and Luke picks one of the new towns for each release after that. The title keeps its own picture.
- **Signing up happens on the game's own map** (Luke, 2027-01-02). They stand beside the town's landmark from the welcome on, and one camera goes from step to step. It shows the town for the welcome, the profile and picking a town, and goes in close to make a character. Going back keeps the town they picked. Time, shadows and weather go by as they do in the game.
- **Starting only moves the camera** (Luke, 2027-01-02). The panels go and it comes in to where they're standing, with nothing to load or draw again, and they can walk off at once. Their first day carries on from the one they've been watching, which begins at nine in the morning. If it's past four by then, they see the night go by and begin the next morning. For anyone who wants less movement, the camera jumps.
- **Someone from there checks its music, flag and town drawings, by hand** (Luke, 2027-01-01). Nothing automatic stands in for that.
- **Landmarks are older ones wherever recent buildings are protected** (Luke, 2027-01-01). Some countries, such as France, [limit commercial pictures of them](https://en.wikipedia.org/wiki/Freedom_of_panorama), and our drawings are free for anyone to sell.
- **Achievements for seeing everywhere are for one country each** (Luke, 2027-01-01), so a new country never undoes one that someone has finished.
- **The UK is the standard for the rest, Kenya included** (Luke, 2027-01-01). The skill [`firm-up`](../../.agents/skills/firm-up/SKILL.md) makes or corrects anything in the world from sources: a country, an area, a town, an animal. It holds what we learnt from the UK, so nobody has to work it out again.
- Opening a place also means music for it ([0027](0027-make-every-sound-in-the-browser.md)), what lives and grows there, articles and views. The steps are in [the world data's README](../../packages/world-data/README.md).

### Consequences

- Good, because each opening can be finished and checked by itself.
- Good, because the same tools and tests work for the next one.
- Bad, because a mostly grey globe shows how much isn't there yet.

### Confirmation

[`packages/game/src/seeds.test.ts`](../../packages/game/src/seeds.test.ts) checks that only the UK and Kenya are open, that a locked place sends nothing but its outline, and that everything open has all its parts.

## Still open

- Which place opens next hasn't been decided.
- **Kenya isn't up to the UK's standard yet.** The script chose its 19 areas, and they have two landscapes between them. The UK has 53 areas, chosen by hand, in eleven. [#45](https://github.com/lukeocodes/far-afield/issues/45)
- **Animals' seasons have to be fixed before a place south of the equator opens**, other than those near it ([0040](0040-seasons-come-from-where-a-place-is.md)).
- 95 of the 249 places have no official animal in `animals.csv`. [#42](https://github.com/lukeocodes/far-afield/issues/42)
- Nobody from the UK's nations or Kenya is recorded as having checked their music, flags or towns. Nobody has looked into whether the Kenyatta International Convention Centre, the one recent building among the landmarks that's open today, can be drawn freely. [#40](https://github.com/lukeocodes/far-afield/issues/40) and [#41](https://github.com/lukeocodes/far-afield/issues/41)
- Two achievements still cover both countries together: `maps-all` counts to 72 and `towns-all` to seven.
