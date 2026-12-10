# T25 — Words: everything Vesper says
Status: todo
Wave: 1 · Depends on: T00 · Blocks: T26, T30, T32, T33

## Goal
Vesper's voice: about 130 lines across twenty sets. She is why the app feels like a person and not a quiz.

## Owns
- `src/content/vesper.ts` (`VESPER` and its helpers)

Everything else is read-only.

## Read first
- `docs/design.md` → "Vesper's rules", "Readings: the three-part card", "The tables", "Zodiac facts"
- `tickets/README.md` → "Rules for the words tickets" (binding, with a worked example)
- `src/content/types.ts`, `src/content/limits.ts`, `src/content/zodiac.ts`, `tests/content-rules.test.ts`

## Requirements
1. Fill every set in `VESPER_SETS` with at least the count in `docs/design.md` → "Vesper" (write a few more than the minimum for `right`, `wrong` and `greet`, which are seen most).
2. Who she is: a luna moth in a cardigan with reading glasses and a mug of something. Old, kind, amused, unhurried. She has read charts for a very long time and has concluded that most of it comes down to sleeping, eating, and saying the thing. She is on the player's side without flattering them. She never uses exclamation marks, never scolds, never says "should", and never says anything is written in the stars. She can be wry about astrology itself: "Tradition has a great deal to say about that. I say drink some water first."
3. `right` lines are brief and varied ("There it is.", "You've been paying attention."). `wrong` lines are consolation and a nudge, said before the explanation, and never contain the answer ("Not that one. Look again with me."). `closeBook` is the line the design quotes and three siblings of it: rest, not failure. `back1`/`back3`/`back7` welcome without guilt ("There you are. The sky kept. So did I."). `skipped` (a small thing not done) is entirely free of reproach ("Then it wasn't the night for it. There's another one here."). `kept` is pleased, not gushing. `quiet` treats a quiet sky as a gift. `cast` narrates a chart being drawn. `unknownTime` is reassuring about a missing birth time. `aboutPerson` uses `{name}` and reminds the player, lightly, that a chart is a way to understand someone, not a verdict on them. `stargazing` opens the endless mode.
4. Each line fits three lines of her bubble (`LIMITS.vesper`). No two lines in the whole file are the same, and no set has two lines that open with the same three words.
5. Keep `pickLine(set, rng)` and add `pickLineAvoiding(set, rng, last)` so the same line never comes twice in a row. Test both.

## Tests
`npx vitest run tests/content-rules.test.ts` passes for your table with no `STUB` strings left in your file. Add the duplicate check your requirements ask for beside your file.

## Acceptance criteria
- [ ] Every set meets its minimum count
- [ ] Read top to bottom, it sounds like one person
- [ ] No string in your file starts with `STUB`
- [ ] You re-read every entry against Vesper's rules after writing it, and list in Notes any you were unsure of
- [ ] build, test, lint pass; committed

## Out of scope
Readings and scenario explanations (other words tickets). Where each set is shown (T26, T30, T32, T33).

## Contracts touched
Reads `src/content/types.ts`. No code contracts.

## Contract changes
*(Filled in by the implementer.)*

## Notes
*(Filled in by the implementer.)*
