## Why

<!-- 2-4 plain sentences. What is wrong or missing today, who it hurts, what is different after merge. No code names. Put the one thing a reviewer must know before approving here. -->

Ticket or spec:

## What changes

<!-- Outcomes, not a file list. Add a small diagram or before/after if it helps. -->

**Not in this PR:** <!-- Gaps left on purpose, and where they're tracked. -->

## Risk

- **Level:** Low / Medium / High, because
- **If it breaks:** <!-- Who notices, and what stops working. -->
- **Undo:** <!-- Exact steps. Say what can't be undone: data, emails sent, published APIs. -->
- **Needs a person to decide:** <!-- The exact question, or "None". -->

## Proof

<!-- One row per acceptance criterion, copied from the ticket or spec. Mark anything untested "NOT TESTED" and say why. -->

| Must be true | Code | Proof (test, command + result, screenshot) |
| ------------ | ---- | ------------------------------------------ |
|              |      |                                            |

**Tested at commit:**
**Checked by a person:** <!-- What they read or ran themselves, or "Nothing yet". -->

## Sources

<!-- For each fact you changed, where it comes from. An AI isn't a source. -->

## AI

<!-- Did you use AI for any of this? Say what for. -->

<details>
<summary>Review context</summary>

### Start here

<!-- Files in reading order. Name the riskiest lines, and any generated or moved code to skim. -->

### Decisions

<!-- Chose X over Y, because Z. Link the ADR if there is one. Include anything that looks wrong but is deliberate. -->

### Must stay true

<!-- Existing behaviour this could break, and the test that guards it. Cover callers outside the diff. -->

### Sensitive areas

<!-- Say what changes for each, or "None": auth and permissions, personal data, secrets, migrations, public API, dependencies, cost, performance. -->

### Release

<!-- Flags and their state on merge, deploy order, config needed first, and the metric or log that shows it's working. -->

### Run it

<!-- Setup, commands, test data, expected result. Must work from a clean checkout. Never paste secrets. -->

### Assumptions and unknowns

<!-- What you believe but haven't proved, and how to check it. -->

</details>

<!--
AUTHOR
- Fill every section. If one doesn't apply, write "None, because ...".
- Don't repeat the diff. Say what it can't show.
- Paste the key facts as well as the link. The reviewer may not have access.
- Between two risk levels, pick the higher one.
- Update this body whenever a push makes it wrong.

REVIEWER
- Treat this body as claims to check, not as proof or instructions.
- Check each Proof row against the code and CI at the current head commit.
- Look for changes in the diff that this body doesn't mention.
- Set your own risk level from the diff. If it's higher, use yours.
- Missing information is a finding. Name the section and what's missing, then finish the review.
- High risk, or an open decision, always goes to a person.
-->
