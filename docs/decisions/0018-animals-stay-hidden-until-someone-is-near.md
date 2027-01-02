---

status: accepted
date: 2027-01-01
decision-makers: Luke Oliff
---

# Hide every animal until someone is near, and mark everything to find in one way

## Context and Problem Statement

Finding an animal is most of the game. If animals are in plain sight it's a shooting gallery, and if nothing shows, people walk for an hour and meet nobody. How do they find one, and how close can they get?

## Decision Drivers

- "Walking about the game i never once had an encounter" (Luke, 2026-12-31).
- It should feel like watching wildlife: slow down, mind the wind, wear the right clothes.
- "I had problems with such dense trees I rarely got a photo" (Luke, 2027-01-02).
- New players shouldn't be sent after something they haven't the kit for.

## Considered Options

**Showing where something is**

- The grass, tree or water moves, and one small badge shows over it
- A different mark for each: a silhouette under a note for birds, a ripple for fish, strokes for grass

**How near someone has to be**

- By the animal's size
- By the kind of place it's in

**When someone meets one**

- The view stays as it is
- The view zooms in on it

## Decision Outcome

Chosen options: "One small badge" ([#55](https://github.com/lukeocodes/life-games/pull/55)), "By the animal's size" ([#49](https://github.com/lukeocodes/life-games/pull/49)), and "The view stays as it is", all Luke's. He disliked the view zooming in (Luke, 2026-12-30).

- Something is at each spot about two times in three, and it changes every six hours of the game ([`packages/game/src/meet.ts`](../../packages/game/src/meet.ts)). Nothing's shown until someone is near.
- **Animals are only where nothing in front hides them**, in thick jungle too, so people have a chance of a clear photo (Luke, 2027-01-02). [`packages/game/src/spots.ts`](../../packages/game/src/spots.ts) checks each spot against the trees, bushes, rocks and buildings in front of it. Before, more than one in four in a British wood was hidden, and two in five in a rainforest. World data says to do this with `clearViews`, so photos from older data are still checked against the old spots.
- The badge has a paw, a bird, a fish or a whale's tail ([`src/client/signs.ts`](../../apps/web/src/client/signs.ts)). **Without the kit for it, it's grey and at half strength**, and says what's needed. The arrow at the edge of the screen only points to what someone has the kit for.
- A mouse shows itself from about 115 units away and a giraffe from about 315.
- **Small birds need binoculars** to be found, and then a camera (Luke, 2026-12-31). A quest gives them to everyone ([0020](0020-quests-and-travel.md)). Singing ones are heard first.
- How soon an animal runs depends on its size, how shy it is, the wind, the weather, clothes, and whether someone's still, walking or cycling ([`packages/game/src/fear.ts`](../../packages/game/src/fear.ts)). Wind carries scent, and a compass shows which way.

### Consequences

- Good, because one mark is learned once.
- Good, because big animals are easier to see and harder to get close to, as they are outside.
- Bad, because an elephant a short walk away can't be seen until someone is near enough.

### Confirmation

[`packages/game/src/play.test.ts`](../../packages/game/src/play.test.ts) checks that there's something a short walk from where people arrive, that every open animal can be found somewhere, and that nothing hides them. [`packages/game/src/fear.test.ts`](../../packages/game/src/fear.test.ts) and [`src/client/signs.test.ts`](../../apps/web/src/client/signs.test.ts) cover the rest.

## Pros and Cons of the Options

### A different mark for each

- Bad, because people had to learn three, and couldn't tell which needed kit.

### By the kind of place it's in

- Good, because open ground does let people see further.
- Bad, because a mouse and an elephant appeared at the same distance.

### The view zooms in on it

- Bad, because Luke would rather it stayed zoomed out.
