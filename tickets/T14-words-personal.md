# T14 — Words: Mercury, Venus and Mars in every sign
Status: todo
Wave: 1 · Depends on: T00 · Blocks: T18

## Goal
The 36 readings for how a person talks, loves and pushes: Mercury, Venus and Mars in each sign.

## Owns
- `src/content/readings/innerPersonal.ts` (`INNER_PERSONAL`: the `mercury`, `venus` and `mars` records)

Everything else is read-only.

## Read first
- `docs/design.md` → "Vesper's rules", "Readings: the three-part card", "The tables", "Zodiac facts"
- `tickets/README.md` → "Rules for the words tickets" (binding, with a worked example)
- `src/content/types.ts`, `src/content/limits.ts`, `src/content/zodiac.ts`, `tests/content-rules.test.ts`

## Requirements
1. Write `short`, `tradition`, `traditionOther`, `affirmation`, `smallThing` and `care` for Mercury, Venus and Mars × 12 signs.
2. Mercury: how they think, learn and talk; small things about saying, asking, writing down, listening. Venus: how they show and receive affection and what they enjoy; small things about appreciation, pleasure without spending, telling someone what you like about them. Mars: how they act, compete and argue; small things about moving the body, saying no plainly, pausing before replying when angry, finishing one thing.
3. Mars is where tradition gets blunt. Describe a temper as a tempo ("quick to flare, quick to finish"), never as a threat, and never excuse it: the small thing for a hot Mars is always the pause, the walk or the plain sentence.
4. `traditionOther` includes one observable tell; `care` is something the player can do, never a way to manage or placate `{name}`. For Mars `care` is usually about arguing well with them: "Tell {name} early and plainly when something bothers you; hints land badly."
5. `short` rules and the no-duplicates rule as in T13 (across your 36 entries).

## Tests
`npx vitest run tests/content-rules.test.ts` passes for your table with no `STUB` strings left in your file. Add the duplicate check your requirements ask for beside your file.

## Acceptance criteria
- [ ] 36 complete entries
- [ ] No Mars entry reads as an excuse for bad behaviour
- [ ] No string in your file starts with `STUB`
- [ ] You re-read every entry against Vesper's rules after writing it, and list in Notes any you were unsure of
- [ ] build, test, lint pass; committed

## Out of scope
Sun, Moon, rising (T13). Scenario questions (T17).

## Contracts touched
Reads `src/content/types.ts`. No code contracts.

## Contract changes
*(Filled in by the implementer.)*

## Notes
*(Filled in by the implementer.)*
