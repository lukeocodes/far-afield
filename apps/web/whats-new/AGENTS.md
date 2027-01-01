# What's new

Players read these files in the game, on the What's new page in the menu. Each one is a single piece of news, for someone who has never seen the code.

Add one in the same PR as the thing it's about. Name it with the date and a word or two, such as `2027-02-14-otters.md`:

```md
---

title: Otters in Scotland
date: 2027-02-14
---

Look for otters along the coast and beside lochs, early and late in the day. Bring binoculars, because they're shy.
```

- **Title:** the news itself, in about five words.
- **Words:** one to three short sentences, 50 words at most. Say what someone can see or do, and where to find it.
- **Fixes:** say what works now, such as "Photos save when you lose your connection".
- **Saves that need converting:** say that their game will be updated the first time they open it, and that they keep everything.
- **Names:** use the words the game uses on screen.
- **Only what a player would notice.** Code, data, packages, servers, tests, version numbers and PRs go in the changelog, which release-please writes.
- Changes that belong together share one file. If a player wouldn't notice a change, it doesn't need one.

Read it aloud before you finish. If a ten-year-old wouldn't follow it, make it simpler.
