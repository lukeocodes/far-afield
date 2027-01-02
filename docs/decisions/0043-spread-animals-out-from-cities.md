---

status: accepted
date: 2027-01-02
decision-makers: Luke Oliff
---

# Have few kinds of animal in a city, and more the further someone goes

## Context and Problem Statement

Each area of the UK had every animal that lives there: 107 kinds in a typical one, and up to 183. Next door, about two thirds of them were the same. A new player met far too many at once, and had little reason to go further. How many should an area have, and which?

## Decision Drivers

- "From the very beginning you're entering zones with SO MANY animals" (Luke, 2027-01-02).
- Areas work like levels of difficulty, but what really changes is how much there is to find (Luke, 2027-01-02).
- Avoid leaving any animal out, and repeat each one less (Luke, 2027-01-02).
- Nothing goes where it doesn't really live.

## Considered Options

- 12 kinds near a city, up to 30 far away
- 20 kinds near a city, up to 44 far away
- 30 kinds near a city, up to 60 far away
- Every animal wherever it lives

## Decision Outcome

Chosen option: "12 kinds near a city, up to 30 far away" (Luke, 2027-01-02).

- A city has 12 kinds: 8 on land, and 4 birds. So does the map it's on. A town by the water has 2 fish too, for once fishing's open. Each map further from the nearest city on foot has more: 16, 20, 25, then 30. Shetland, which nobody can walk to, has 30. Lerwick has as many as a city. An area of sea has 7 or 8.
- **[`wild-met.csv`](../../packages/world-data/base/wild-met.csv) lists where people meet each animal.** Where it really lives is still in `wild-land.csv`, `wild-homes.csv` and `wild-maps.csv`, so the facts are kept apart from a choice about the game.
- Every animal in the UK is still somewhere, and each is in about three areas. A few are in up to 16. Robins and squirrels are among the few that live in trees, and seals among the few heard at night, and no map should be silent.
- A country without a list has every animal wherever it lives. That's Kenya today.
- **Birds that need binoculars, and then fish, are closed until a quest in a town opens them** (Luke, 2027-01-02). Until then the guidebook has their shapes, and says what opens them. Birds on the ground are there from the start ([0020](0020-quests-and-travel.md)).
- There are fewer kinds, not fewer animals. Something is at a spot as often as before ([0018](0018-animals-stay-hidden-until-someone-is-near.md)).
- Photos people already have don't change, because each is checked with the data of its time ([0016](0016-the-server-takes-the-best-photos-again.md)). A quest for an animal that has left gets replaced, and any tickets are kept ([0020](0020-quests-and-travel.md)).
- A program chose the first lists by rule. They can be changed by hand.

### Consequences

- Good, because there's a reason to go further.
- Good, because a new player's guidebook has a short page for each area near them.
- Bad, because an animal isn't always where someone who knows the area would expect it.
- Bad, because two players find the same thing at a spot more often: about half the time near a city, and it was one time in eight. So more of someone else's photos would count if they were sent as your own ([0016](0016-the-server-takes-the-best-photos-again.md)).
- Bad, because a new animal or area needs a place in the list too.

### Confirmation

[`packages/game/src/seeds.test.ts`](../../packages/game/src/seeds.test.ts) checks that each animal is only met where it lives, that none is left out, and how many each area has.

## Pros and Cons of the Options

### 20 kinds near a city, up to 44 far away

- Good, because each animal is in about five areas, so it's sooner found.
- Bad, because Luke wanted fewer.

### 30 kinds near a city, up to 60 far away

- Bad, because common animals have to repeat more.

### Every animal wherever it lives

- Good, because it's the truest.
- Bad, because there was too much at once, and the same again next door.

## Still open

- **Give Kenya a list**, once the UK's feels right.
- The facts that the lists start from still need checking. [#38](https://github.com/lukeocodes/far-afield/issues/38)
