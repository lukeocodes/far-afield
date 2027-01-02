---

status: accepted
date: 2027-01-01
decision-makers: Luke Oliff
---

# Make quests for each player, and only let them travel on real routes

## Context and Problem Statement

Once someone has photographed what's near, they need a reason to go further and a way to get there. Where do quests come from, and how does travel work so that nobody ends up stuck or out of money?

## Decision Drivers

- No two players should follow the same line (Luke, 2026-12-31).
- No errands, and not ten pictures of pigeons. Quests should be affordable, go round the whole world in time, and not bring everyone to the same point (Luke, 2026-12-31).
- Flights only go where they really go (Luke, 2026-12-30).

## Considered Options

**Quests**

- Written for each player from where they are, what they have and what they've seen

**Travel**

- Walking, and real flights, trains and boats

No other option was written down for either.

## Decision Outcome

Chosen options: "Written for each player" and "Real flights, trains and boats".

- [`packages/game/src/quests.ts`](../../packages/game/src/quests.ts) makes them, with words from [`quest-stories.csv`](../../packages/world-data/base/quest-stories.csv). They're never a delivery and never ten of anything. When one ends, people choose from three more.
- **Any fare a quest needs is paid, and the animal it's about will be there.**
- **Quests in a town open birds, and then fishing** (Luke, 2027-01-02). The one for birds gives someone binoculars, and the next a rod, each once they've shown what they can do. Neither is for sale. Whichever they still need is always one of their three choices, so nobody has to take it yet and nobody can lose it. Someone who already had them never sees these. Both are in the nearest town that has what they're about, on a way that's free.
- **Each mythical official animal gets a quest of its own** (Luke, 2027-01-01), because ordinary quests leave out anything that rare ([0036](0036-official-animals-and-both-sexes.md)). It isn't built yet.
- Walking goes from one map to the next where they really meet. Flights, trains and ferries are in [`routes.csv`](../../packages/world-data/base/routes.csv), with a source where we have one, and each trip costs what [`prices.csv`](../../packages/world-data/base/prices.csv) says.
- **A flight that stops on the way is one flight with one ticket, and its line goes through each stop** (Luke, 2027-01-02). The stops are in [`route-stops.csv`](../../packages/world-data/base/route-stops.csv), and only the country they land in is loaded. A stop can also be a place with no town where the route turns, so that a ferry keeps to the sea. Every flight we have so far goes straight there.
- **Every way from one zone to another is watched from above** (Luke, 2027-01-02), because the next zone loads on the way ([0014](0014-world-data-comes-in-data-releases.md)). A town is a zone, so walking in or out of one is watched too. The land goes by under a plane by air, a 4x4 by road, a train by rail or a boat by sea, from [`vehicles.csv`](../../packages/world-data/base/vehicles.csv). Someone who walks is there themselves, as they look now. All of the way is on a small map in the corner.
- **How high we look from depends on how they're travelling, and a longer leg is seen from higher up** ([#129](https://github.com/lukeocodes/far-afield/issues/129)). It's 500 to 1,000 feet on foot, 1,000 to 2,500 by road or rail, 2,500 to 5,000 by sea, 5,000 to 10,000 for a flight inside a country, and 10,000 to 20,000 for one between two. Twice as high shows twice as much land with less on it: no houses above 2,500 feet, no trees above 5,000, and no fields above 10,000. There's cloud above 5,000, which is thicker higher up.
- The land is drawn from each map's landscape, in its colours for the time of year. Countries that aren't on the device are drawn from the landscape of the closest map.
- A walk or a drive goes from map to map where they meet, so it keeps to the land as far as our outlines can. Trains follow real railways, from [`route-stops.csv`](../../packages/world-data/base/route-stops.csv).
- **A trip always plays to the end, and slows down if loading is slower.** A leg takes from 1.8 to 6.5 seconds by how much ground it covers, and a whole journey never takes more than 11.
- Ferries leave from a town's harbour and need a passport to go abroad, as flights do. There's none between open towns yet. There's no passport check at a border.
- A journey can change on the way, such as a flight and then a drive. It's one screen, and the height and the vehicle change at the stop.
- For anyone who's asked for less movement, the land keeps still and only the small map changes.
- **The bus is free, so nobody is ever stuck.**
- Going abroad takes a passport. Each area of sea is reached from a real port, in a boat that's big enough.
- The world map draws every journey someone has made, along the way they really went. A line stays dotted until they've stopped at both ends of it (from a sketch that Luke liked, 2026-12-31).

### Consequences

- Good, because new countries join in by themselves when they open.
- Good, because the map becomes a record of someone's travels.
- Bad, because quests made by rules are plainer than ones somebody wrote.

### Confirmation

[`packages/game/src/quests.test.ts`](../../packages/game/src/quests.test.ts) follows quests round every open country and home, and checks that they never cost anything. [`packages/game/src/seeds.test.ts`](../../packages/game/src/seeds.test.ts) checks that every open town can be reached from any other. [`packages/game/src/trips.test.ts`](../../packages/game/src/trips.test.ts) covers the lines. [`legs.test.ts`](../../apps/web/src/client/legs.test.ts) and [`overland.test.ts`](../../apps/web/src/client/overland.test.ts) cover the heights, and the ways over land.

## Still open

- Some routes have no source. [#39](https://github.com/lukeocodes/far-afield/issues/39)
