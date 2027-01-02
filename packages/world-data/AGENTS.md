# World data

The database drives the whole game. Every device keeps a synced copy of it, and the game draws everything from that copy. A new client is only for new logic. Why: [record 0014](../../docs/decisions/0014-world-data-comes-in-data-releases.md).

## Is it data or logic?

Ask whether a place, an animal or a thing could have a different one. If it could, it's data.

| Data, in the database                                              | Logic, in code                                 |
| ------------------------------------------------------------------ | ---------------------------------------------- |
| London's streets, and where Big Ben stands                         | Drawing a street from a list of corners        |
| Big Ben's shape: every outline, colour and clock hand              | Drawing any list of outlines and colours       |
| The outline of a fox, its coat and its colours                     | Filling an outline with a coat                 |
| Which trees grow on a moor, and how thickly                        | Scattering trees by how thickly they grow      |
| A moor's colours, and how often it rains there                     | Drawing rain                                   |
| A map's outline, size, neighbours and coast                        | Working out where the sun is                   |
| Kenya's tunes, scales and instruments                              | Playing a tune on an instrument                |
| A tawny owl's call, and that it calls at night                     | Making the sound, and choosing when to play it |
| That lions are a "pride", and "deer" has no "s"                    | Putting the word in a sentence                 |
| What a lens costs, and what waders do                              | Taking the coins, and keeping someone dry      |
| The clothes, hair and colours people can choose                    | Dressing a person in them                      |
| The odds of meeting a rare animal, and the coins people start with | The sums that use them                         |
| The titles and words of quests                                     | How a quest works                              |

Code never names one place, animal or thing. `if (town === 'london')` means something is missing from the data: add a column for it. The same goes for kit, so waders get a column that says they keep water out, and code reads the column.

A table in code with a row for each country, town, landscape, animal, plant or piece of kit is data in the wrong place.

## Rules

1. **Change data with a migration.** The seeds are the starting data, and migrations are every change since.
2. **A migration on `main` is finished.** Correct a mistake with another one.
3. **Seeds only change when migrations are flattened into them**, in a PR that does nothing else. The data is exactly the same before and after.
4. **Ids are for good.** Correct a row, and never delete one or use its id for something else. Photos and saves point at them.
5. **Old data stays.** A photo is drawn and scored with the data it was taken with.
6. **Older clients have to cope.** Add columns and leave the old ones working. If an older client can't read the new data, raise `FORMAT`, so that it keeps the last it can.
7. **Raw data only.** What people read comes from Wikipedia. Keep the article's title, and no descriptions.
8. **Hypernormalise it.** Store each thing once, one value to a column. Join things with a link table: the fox is one row, each landscape is one row, and a table between them holds only the two ids, once for each landscape the fox lives in. Split up JSON and `key=value` text the same way. An outline's path is one value.
9. **Data comes from a source**, and the [`firm-up`](../../.agents/skills/firm-up/SKILL.md) skill says how.

If a change seems to need data in code, stop and ask Luke.

## Making a migration

Write one in `base/migrations` by hand, or let `pnpm world-data` write it. The [README](README.md#change-something) has the steps. A test compares your branch with `main`, and fails if a seed's data or a finished migration has changed.

Something that moves out of code is starting data that was in the wrong place. If it needs a new table, add the table to `schema.sql` and its rows as a seed file. If it's a new column on a table that's already there, use a migration.

## Still to move

Plenty is still in code: how each town looks, landmarks, most shapes and colours, how landscapes grow and their weather, music, animal calls, what kit does, clothes, the words for animals, the numbers that balance the game, and the words of quests. Correct those where they are, and put anything new in the data if the game can already read it from there. The PR that moves one of these takes it out of this section.

`settings.json`, `drawings.json`, `world.json` and the outlines have no tables yet, so edit those files.
