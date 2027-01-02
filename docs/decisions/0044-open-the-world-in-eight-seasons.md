---

status: proposed
date: 2027-01-02
decision-makers: Luke Oliff
---

# Open the world in eight release seasons, starting with the UK

## Context and Problem Statement

Every place opens eventually ([0006](0006-places-open-one-at-a-time.md)), and there are 249 of them. Which part of the world comes after which, and which town does someone see first in each release?

## Decision Drivers

- The world should grow outwards from where it starts, over land or a short sea crossing (Luke, 2027-01-02).
- The town behind the menus should be the same from page to page, until someone picks another (Luke, 2027-01-02).
- Each release should have a new town to greet people with (Luke, 2027-01-02).

## Considered Options

- Eight release seasons, each for one part of the world

No other option was written down.

## Decision Outcome

Proposed option: "Eight release seasons" (Luke, 2027-01-02). It's the plan for now, and nothing in the game has changed for it.

| Release season | Opens                                           | Why then (Luke, 2027-01-02)                                     |
| -------------- | ----------------------------------------------- | --------------------------------------------------------------- |
| 1              | The UK                                          | Where it starts                                                 |
| 2              | Mainland Europe                                 | Across the Channel from the UK                                  |
| 3              | Asia                                            | Joined to Europe by land, and has the most scale and variety    |
| 4              | Africa                                          | South across the Mediterranean and the Red Sea                  |
| 5              | Oceania: Australia, New Zealand and the Pacific | No reason was written down                                      |
| 6              | South America and Central America               | Starts the Americas from the south, with Latin America together |
| 7              | Canada, Greenland and the Arctic                | The far north, which would go well with Antarctica or an event  |
| 8              | The United States                               | Kept for last, by itself                                        |

- **Each release season has a default starter town.** It's the one behind the menus, and the one shown first when someone picks where to start. They can still pick any other.
- **London is the default for release season 1**, the first release. It's already the first row of [`start-towns.csv`](../../packages/world-data/base/start-towns.csv).
- **Luke picks each default after that**, from the towns that are new in that release.
- A place still needs everything in [0006](0006-places-open-one-at-a-time.md) before it opens, whichever release season it's in.
- It's always "release season" in full, because a season by itself is a time of year ([0040](0040-seasons-come-from-where-a-place-is.md)).
- **A release season has no version number of its own.** The first number only goes up when saves have to be converted ([0038](0038-number-the-releases.md)), so the second one could be 1.4.0.

### Consequences

- Good, because it's clear which part of the world to work on next.
- Good, because the menus show off a town that is new in each release.
- Bad, because a whole continent is a lot to check. Of the places that clearly belong to one, there are 42 in Europe, 31 in Asia and 57 in Africa.
- Bad, because people in the last ones wait longest to see home.

### Confirmation

Nothing checks this by machine. `released` in [`places.csv`](../../packages/world-data/base/places.csv) says what's open.

## Still open

**What's in a release season**

- **Whether Kenya is in the first release.** Luke hasn't decided (2027-01-02). Work carries on for both the UK and Kenya, and it's open today. It may stay, so that people can have international quests from day one, perhaps as an easter egg. Otherwise it waits for release season 4 with the rest of Africa.
- **Whether a release season waits for all of its places, or starts with a few and adds the rest.** [0006](0006-places-open-one-at-a-time.md) opens places one at a time, so that each can be finished and checked by itself.

**Places with no release season**

- The Middle East: 14 places, from Lebanon and Israel to Yemen and Iran. Asia is the closest fit.
- The Caribbean: 26 places, not counting Puerto Rico and the U.S. Virgin Islands. Release season 6 is the closest fit. Mexico isn't in Central America by every count, and fits there as part of Latin America.
- Ireland, the Isle of Man, Jersey and Guernsey. They aren't in the UK or on the mainland, and Ireland shares a border with Northern Ireland.
- Antarctica, and four groups of islands near it: Bouvet Island, Heard and McDonald Islands, South Georgia and the South Sandwich Islands, and the French Southern Territories. Luke mentioned Antarctica as a possible addition to release season 7.
- Bermuda, and Saint Pierre and Miquelon.

**Places that fit two**

- Russia, Türkiye, Kazakhstan, Georgia, Armenia, Azerbaijan and Cyprus: Europe or Asia.
- Egypt: Africa, or with the Middle East.
- Iceland, the Faroe Islands, and Svalbard and Jan Mayen: Europe or the Arctic.
- Hawaii, Guam, American Samoa, the Northern Mariana Islands and the U.S. Outlying Islands: Oceania or the United States. Hawaii is part of the United States in our list, so it can't open without it.
- Puerto Rico and the U.S. Virgin Islands: with the Caribbean or the United States.
- Alaska: the Arctic or the United States. It has the same problem as Hawaii.
- Christmas Island and the Cocos Islands: Asia, or Oceania with Australia. The British Indian Ocean Territory: Asia or Africa.

**What has to be ready first**

- **Animals' seasons, before release season 4 at the latest.** It's the first with places well south of the equator, such as South Africa. Release seasons 5 and 6 need it too. [#141](https://github.com/lukeocodes/far-afield/issues/141)
- **A start picker that can hold a continent.** It goes through one town at a time, with one for each country, so release season 2 would take it from five to more than 40.
- **Official animals.** 95 places have none, and a place can't open without one. Among the places that clearly belong to one release season, that's 10 in Europe, 6 in Asia, 27 in Africa and 18 in Oceania. [#42](https://github.com/lukeocodes/far-afield/issues/42)
- **Routes from the UK to mainland Europe.** [`routes.csv`](../../packages/world-data/base/routes.csv) has none, and every open town has to be reachable from any other ([0020](0020-quests-and-travel.md)).
- **The achievements `maps-all` and `towns-all`.** They count every open country together, so each release season would move the finish line ([0006](0006-places-open-one-at-a-time.md)).
