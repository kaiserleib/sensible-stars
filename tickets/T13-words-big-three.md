# T13 — Words: Sun, Moon and rising in every sign
Status: todo
Wave: 1 · Depends on: T00 · Blocks: T18

## Goal
The 36 readings most players will read first and remember longest: the Sun, the Moon and the rising sign in each of the twelve signs.

## Owns
- `src/content/readings/inner.ts` (the `sun`, `moon` and `asc` records; it spreads `INNER_PERSONAL` from `innerPersonal.ts` for the other three, which T14 owns: leave that import alone)

Everything else is read-only.

## Read first
- `docs/design.md` → "Vesper's rules", "Readings: the three-part card", "The tables", "Zodiac facts"
- `tickets/README.md` → "Rules for the words tickets" (binding, with a worked example)
- `src/content/types.ts`, `src/content/limits.ts`, `src/content/zodiac.ts`, `tests/content-rules.test.ts`

## Requirements
1. Write `short`, `tradition`, `traditionOther`, `affirmation`, `smallThing` and `care` for Sun, Moon and `asc` × 12 signs.
2. Sun: who the person is at the centre, what they are proud of, what they give. Small things about doing the thing that makes them feel like themselves, in a small dose. Moon: what they need to feel safe, how they are when tired or upset. Small things about rest, comfort and naming feelings. Rising: how they come across on first meeting, their default manner. Small things about how they enter a room or start a conversation.
3. `traditionOther` describes `{name}` and includes one observable tell ("when {name} goes quiet, …"). `care` is something the player can do for `{name}` this week.
4. `short` works as a quiz option after "Tradition says…": it must be true of this sign and clearly not of the other eleven for the same body. Among the twelve `short`s of one body no two may be confusable.
5. No affirmation and no small thing appears twice across your 36 entries.

## Tests
`npx vitest run tests/content-rules.test.ts` passes for your table with no `STUB` strings left in your file. Add the duplicate check your requirements ask for beside your file.

## Acceptance criteria
- [ ] 36 complete entries
- [ ] The twelve `short` lines for each body are distinct in meaning, not just wording
- [ ] No string in your file starts with `STUB`
- [ ] You re-read every entry against Vesper's rules after writing it, and list in Notes any you were unsure of
- [ ] build, test, lint pass; committed

## Out of scope
Mercury, Venus, Mars (T14). The slow planets (T15).

## Contracts touched
Reads `src/content/types.ts`. No code contracts.

## Contract changes
*(Filled in by the implementer.)*

## Notes
*(Filled in by the implementer.)*
