# T15 — Words: the slow planets in every sign
Status: todo
Wave: 1 · Depends on: T00 · Blocks: T18

## Goal
The 60 readings for Jupiter, Saturn, Uranus, Neptune and Pluto in each sign. Saturn is the app's patron of habits, so its twelve matter most.

## Owns
- `src/content/readings/outer.ts` (`OUTER`)

Everything else is read-only.

## Read first
- `docs/design.md` → "Vesper's rules", "Readings: the three-part card", "The tables", "Zodiac facts"
- `tickets/README.md` → "Rules for the words tickets" (binding, with a worked example)
- `src/content/types.ts`, `src/content/limits.ts`, `src/content/zodiac.ts`, `tests/content-rules.test.ts`

## Requirements
1. Write `short`, `tradition`, `affirmation` and `smallThing` for the five planets × 12 signs.
2. Jupiter: where growth and luck seem to come easily, and where they overdo it; small things about learning one new thing, gratitude named specifically, generosity that costs nothing. Saturn: where they are hard on themselves and where discipline pays off slowly; small things are routines: a fixed bedtime, the same ten minutes every day, one commitment written down, one dropped.
3. Uranus, Neptune and Pluto move so slowly that everyone born within several years shares the sign. Say so in the tradition line ("You share this with everyone born within a few years of you") and keep the reading about the generation's style, with a small thing anyone can do: Uranus about trying one small change of routine, Neptune about imagination and winding down (music, a bath, a page of a novel, less screen before bed), Pluto about letting one small thing go (a grudge note written and binned, one drawer cleared).
4. No affirmation and no small thing appears twice across the 60. With 60 small things, vary the kind: sleep, movement, outdoors, tidying, connection, saying, noticing, rest.

## Tests
`npx vitest run tests/content-rules.test.ts` passes for your table with no `STUB` strings left in your file. Add the duplicate check your requirements ask for beside your file.

## Acceptance criteria
- [ ] 60 complete entries
- [ ] Every Saturn small thing is a routine that could start today
- [ ] No string in your file starts with `STUB`
- [ ] You re-read every entry against Vesper's rules after writing it, and list in Notes any you were unsure of
- [ ] build, test, lint pass; committed

## Out of scope
Saturn returns and retrogrades (T16's sky facts).

## Contracts touched
Reads `src/content/types.ts`. No code contracts.

## Contract changes
*(Filled in by the implementer.)*

## Notes
*(Filled in by the implementer.)*
