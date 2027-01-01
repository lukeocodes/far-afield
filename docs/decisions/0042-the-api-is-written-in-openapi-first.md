---

status: accepted
date: 2027-01-01
decision-makers: Luke Oliff
---

# Write the API in OpenAPI first, and generate the rest

## Context and Problem Statement

The page asks the server for eight things, and the mobile apps will ask for the same ones. The two sides have to agree on what's sent, and people can have an older page or app open. Where is that written down, and what makes sure that both sides keep to it?

## Decision Drivers

- Generate as much as possible (Luke, 2027-01-01).
- It should match how Life does it (Luke, 2027-01-01).
- Older pages and apps have to keep working.

## Considered Options

- An OpenAPI file written by hand, with everything else generated from it
- TypeScript types written by hand
- TypeSpec, which generates the OpenAPI file

## Decision Outcome

Chosen option: "An OpenAPI file written by hand" (Luke, 2027-01-01), because Life does the same with the same tools, and one file can make types, checks and documentation.

- [`openapi.yaml`](../../packages/api-spec/openapi/openapi.yaml) is the source of truth. Change it, then run `pnpm spec:generate`.
- [Hey API](https://heyapi.dev) makes the TypeScript types, the Zod checks and the calls in `packages/api-spec/src/generated`. They're committed, and never changed by hand. Its version is fixed, as it's still changing.
- [Redocly](https://redocly.com/docs/cli) checks that the file is good OpenAPI, as part of `pnpm check`.
- **The spec is only added to.** Nothing is taken away, and nothing new is asked for that older pages don't send.
- **What's inside a save, a photo or a proof stays out of the spec for now** (Luke, 2027-01-01). It belongs to the game's own code in `packages/game`, and a second copy could drift. [`types.ts`](../../packages/api-spec/src/types.ts) puts the two together.
- **The page's calls are generated too**, as functions that send each request. [`api.ts`](../../apps/web/src/client/api.ts) goes around them to sign in again, pack a backup, and send a last one as the page closes. They add 4 kB to the download.
- **The server refuses anything that doesn't fit**, in [`asked.ts`](../../apps/web/src/server/asked.ts). It's more forgiving than the spec wherever one bad part shouldn't cost someone the rest: a bad photo or proof is left out, and the rest of the backup is kept.
- The pages behind shared links (`/caught/`) aren't part of it, because people open them and the game doesn't ask for them.

### Consequences

- Good, because changing what's sent is one edit, and the compiler shows everywhere that it breaks.
- Good, because the mobile apps can use the same file in any language.
- Bad, because OpenAPI takes a lot of lines to say a little.
- Bad, because **a Zod check drops whatever the spec doesn't mention**, which is nearly all of a save. The server only uses it to check a save, and keeps what was sent rather than what it gives back.

### Confirmation

- [`generated.test.ts`](../../packages/api-spec/src/generated.test.ts) fails if the generated code is out of date.
- Every answer in [`app.test.ts`](../../apps/web/src/server/app.test.ts) has to match the spec, with nothing in it that the spec doesn't mention. So does everything that the real page sends there.

## Pros and Cons of the Options

### TypeScript types written by hand

- Good, because there's nothing to generate.
- Bad, because they're gone once the code is built, so nothing checks what really arrives.
- Bad, because only TypeScript can use them.

### TypeSpec

- Good, because it's shorter than OpenAPI.
- Bad, because it's one more language to learn, for eight endpoints.

## Still open

- **Nothing stops a change that would break an older page**, apart from people reading it. Proposed: compare the spec with the last release's on each pull request.
- **There's no page of documentation** made from it.
