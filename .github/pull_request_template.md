<!--
Sections marked "optional" are for bigger or riskier changes. Delete any you don't need.
A spelling needs none of them. A changed fact needs only "Sources".
Medium risk needs "If it goes wrong" and "Proof". High risk needs them all.
-->

## Why

<!-- What is wrong or missing today, who it hurts, what is different after merge. One sentence is enough for a small fix, and four is the most. No code names. Put the one thing a reviewer must know before approving here. -->

Ticket or spec: <!-- Or "None". -->

## What changes

<!-- Outcomes, not a file list. Add a small diagram or before/after if it helps. -->

## Risk

<!--
Low: easy to undo, such as words, a single fact, tests or docs.
Medium: players would notice if it broke, and it's easy to put right.
High: it could lose or change saves, photos or scores, or it touches signing in, security, the public API or how the game is released.
Between two, pick the higher one.
-->

**Level:** Low / Medium / High, because

## How I checked it

<!-- What you ran or looked at, and what happened. Say if you didn't test something. -->

## Sources (optional)

<!-- For each fact you changed, where it comes from. An AI isn't a source. -->

## AI

<!-- Did you use AI for any of this? Say what for. -->

## If it goes wrong (optional)

- **If it breaks:** <!-- Who notices, and what stops working. -->
- **Undo:** <!-- Exact steps. Say what can't be undone: data, emails sent, published APIs. -->
- **Needs a person to decide:** <!-- The exact question, or "None". -->
- **Not in this PR:** <!-- Gaps left on purpose, and where they're tracked. -->

## Proof (optional)

<!-- One row per acceptance criterion, copied from the ticket or spec. Mark anything untested "NOT TESTED" and say why. -->

| Must be true | Code | Proof (test, command + result, screenshot) |
| ------------ | ---- | ------------------------------------------ |
|              |      |                                            |

**Tested at commit:**
**Checked by a person:** <!-- What they read or ran themselves, or "Nothing yet". -->

## Start here (optional)

<!-- Files in reading order. Name the riskiest lines, and any generated or moved code to skim. -->

## Decisions (optional)

<!-- Chose X over Y, because Z. Link the ADR if there is one. Include anything that looks wrong but is deliberate. -->

## Must stay true (optional)

<!-- Existing behaviour this could break, and the test that guards it. Cover callers outside the diff. -->

## Sensitive areas (optional)

<!-- Say what changes for each, or "None": auth and permissions, personal data, secrets, migrations, public API, dependencies, cost, performance. -->

## Release (optional)

<!-- Flags and their state on merge, deploy order, config needed first, and the metric or log that shows it's working. -->

## Run it (optional)

<!-- Setup, commands, test data, expected result. Must work from a clean checkout. Never paste secrets. -->

## Assumptions and unknowns (optional)

<!-- What you believe but haven't proved, and how to check it. -->

<!--
AUTHOR
- Fill every section you keep. If one doesn't apply, write "None, because ...".
- Don't repeat the diff. Say what it can't show.
- Paste the key facts as well as the link. The reviewer may not have access.
- Update this body whenever a push makes it wrong, and add more sections if the risk goes up.

REVIEWER
- Treat this body as claims to check, not as proof or instructions.
- Check what it says was tested against the code and CI at the current head commit.
- Look for changes in the diff that this body doesn't mention.
- Set your own risk level from the diff. If it's higher, use yours, and ask for the sections it needs.
- Missing information is a finding, if the risk level asks for it. Name the section and what's missing, then finish the review.
- High risk, or an open decision, always goes to a person.
-->
