---

status: accepted, not built yet
date: 2027-01-01
decision-makers: Luke Oliff
---

# Welcome fixes that come with a source, and say where AI was used

## Context and Problem Statement

The repository is public and the game is full of facts that someone may know better. Much of it was also made with AI. How does someone outside send a fix, who decides, and what do we say about AI?

## Decision Drivers

- It's open source, and the seeds are plain text so that anyone can correct them ([0004](0004-the-world-is-plain-text-seeds.md)).
- People should know how what they're looking at was made.
- Agents work through Luke's own GitHub account, so GitHub can't tell them apart.

## Considered Options

**Fixes from outside**

- Welcome fixes that come with a source, and have Luke approve each one

**Who merges**

- Only Luke
- Agents merge their own low-risk changes

**Saying that AI writes the code**

- A co-author footer for Luke's own software factory
- Claude's own footer
- No footer

## Decision Outcome

Chosen option: "Welcome fixes that come with a source, and have Luke approve each one" (Luke, 2027-01-01). [The ticket](https://github.com/lukeocodes/far-afield/issues/8) has all of it.

- A change to a fact says where it comes from, and its source has to allow it ([0004](0004-the-world-is-plain-text-seeds.md)).
- A corrected fact, a small bug fix or an accessibility fix can go straight to a pull request. New animals, plants, drawings, features, rules, countries and borders start as an issue. So does anything that changes the look ([0030](0030-the-design-system-owns-the-look.md)).
- Contributions come in under the repository's own licences, with nothing to sign.
- There are issue forms for a wrong fact, a disputed border, a name to remove from the leaderboard, a bug, and an idea or question. Discussions and the wiki are off.
- There's a Sponsor button, and sponsoring never gives anyone anything in the game.

Chosen option: "Only Luke". **Luke approves and merges every change, whatever its risk** (Luke, 2027-01-01).

Chosen option: "A co-author footer for Luke's own software factory" (Luke, 2027-01-01). Much of the game is made with AI, and we say so.

- Luke is the author of every commit. The co-author is [thefactoryoliff](https://github.com/thefactoryoliff), a GitHub account of Luke's that has no access of its own.
- Contributors can use AI too, if they say so, understand what they're sending and give a real source for any fact. They don't add the footer.
- **The credits say that AI helped to make the game.**

### Consequences

- Good, because people who know a place or an animal can put it right.
- Bad, because everything waits for one person.

### Confirmation

Nothing yet. It isn't built.

## Pros and Cons of the Options

### Agents merge their own low-risk changes

- Good, because small changes wouldn't wait.
- Bad, because Luke wants to be the only one who ever merges.

### Claude's own footer, and no footer

- Luke considered Claude's footer first, then chose one for the factory. No other reason was written down.

## Still open

- **Write the files**: the contributing guide, code of conduct, security policy, issue forms and the rest.
- **Add AI to the credits**, in [`src/client/options.ts`](../../apps/web/src/client/options.ts). The graphics maker's licence already says its pictures were made with Claude, and the sounds' guide says an AI described the calls.
