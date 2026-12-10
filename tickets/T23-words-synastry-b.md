# T23 — Words: synastry, the other pairs
Status: todo
Wave: 1 · Depends on: T00 · Blocks: T18

## Goal
The synastry readings for the 21 pairs that don't involve a Sun or a Moon: how two people talk, show affection, argue, grow and commit.

## Owns
- `src/content/synastryB.ts` (`SYNASTRY_B`: the keys `mercury-mercury`, `mercury-venus`, `mercury-mars`, `mercury-jupiter`, `mercury-saturn`, `mercury-asc`, `venus-venus`, `venus-mars`, `venus-jupiter`, `venus-saturn`, `venus-asc`, `mars-mars`, `mars-jupiter`, `mars-saturn`, `mars-asc`, `jupiter-jupiter`, `jupiter-saturn`, `jupiter-asc`, `saturn-saturn`, `saturn-asc`, `asc-asc`)

Everything else is read-only.

## Read first
- `docs/design.md` → "Vesper's rules", "Readings: the three-part card", "The tables", "Zodiac facts"
- `tickets/README.md` → "Rules for the words tickets" (binding, with a worked example)
- `src/content/types.ts`, `src/content/limits.ts`, `src/content/zodiac.ts`, `tests/content-rules.test.ts`

## Requirements
1. Everything in T22's requirements applies word for word: both tones for each key; text that reads true whichever person holds which body; works for any kind of relationship, with romance only in `smallThingPartner`; easy = don't take it for granted, hard = a skill to practise; `move` as a two-line option starting with a verb; no blame; nothing that tolerates bad treatment; no duplicates. Read `tickets/T22-words-synastry-a.md` for the full list.
2. Mercury pairs are about how the two talk and listen. Venus pairs, how they show liking and what they enjoy together. Mars pairs, pace, competition and conflict: every hard Mars entry's small thing is about arguing well (the pause word, one topic at a time, no arguing after 10pm). Jupiter pairs, encouragement and overdoing it together. Saturn pairs, responsibility, criticism and commitments: the small thing is often dividing a chore fairly or saying one appreciation for each criticism. `asc` pairs, first impressions and how each comes across to the other.
3. Venus–Mars is the pair tradition calls attraction. Keep the main text fit for a colleague or a sibling (liveliness, banter, wanting to do things together) and put anything romantic in `smallThingPartner`.

## Tests
`npx vitest run tests/content-rules.test.ts` passes for your table with no `STUB` strings left in your file. Add the duplicate check your requirements ask for beside your file.

## Acceptance criteria
- [ ] 42 complete entries (21 keys × 2 tones)
- [ ] Every entry reads correctly with the bodies assigned either way round: you checked each
- [ ] No string in your file starts with `STUB`
- [ ] You re-read every entry against Vesper's rules after writing it, and list in Notes any you were unsure of
- [ ] build, test, lint pass; committed

## Out of scope
The Sun and Moon pairs (T22).

## Contracts touched
Reads `src/content/types.ts`. No code contracts.

## Contract changes
*(Filled in by the implementer.)*

## Notes
*(Filled in by the implementer.)*
