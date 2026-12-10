# T25 — Words: everything Vesper says
Status: done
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
- [x] Every set meets its minimum count
- [x] Read top to bottom, it sounds like one person
- [x] No string in your file starts with `STUB`
- [x] You re-read every entry against Vesper's rules after writing it, and list in Notes any you were unsure of
- [x] build, test, lint pass; committed

## Out of scope
Readings and scenario explanations (other words tickets). Where each set is shown (T26, T30, T32, T33).

## Contracts touched
Reads `src/content/types.ts`. No code contracts.

## Contract changes
None to a contract file. Additive exports from `src/content/vesper.ts`: `pickLineAvoiding(set, rng, last?)` (the ticket asks for it) and `VESPER_MIN` (each set's minimum count, so the test and the design table agree in one place). `pickLine` is unchanged. The file no longer imports `stub.ts`.

## Notes
- **Counts.** 146 lines in 20 sets. `closeBook`, `checkpointPass`, `flawless` and `quiet` are at their minimum; every other set has one more, except `greet` 10 (minimum 8), `right` 18 (14) and `wrong` 14 (10).
- **Tests** are in `src/content/vesper.test.ts`: minimum counts, no stubs, no line repeated anywhere in the file, no two lines in a set opening with the same three words, `{name}` only in `aboutPerson`, no "you will", and both pickers.
- **`pickLineAvoiding(set, rng, last?)`** takes the previous line's text (or nothing, or `null`). It draws from `rng` exactly once either way, so swapping it for `pickLine` does not shift a seed's later draws. A `last` that is not in the set is ignored. Callers keep `last` per set themselves.
- **Her voice, as decided.** She says "Let us" and "I am" where she is being unhurried and contracts in the quick lines ("That's the one."), as the ticket's own examples do. Tea, a kettle, a lamp, a ribbon, knitting and a library shelf are her props; they are spread so none appears twice in a set.
- **Evening.** She talks as though it is evening ("tonight", "this evening"), like the rest of the app. One `greet` line covers a morning visit: "It is always evening in here." No line says "Good evening" or "Good morning".
- **No numbers.** No line says how many questions a lesson has or how many misses end Stargazing ("until a few slip past"), so the lines stay true if those tunables change.
- **Lines to check against where they are shown (T26, T30, T32, T33):**
  - `checkpointPass` "There is a new constellation up there for it." and "Look up. I hung something for you." are only true when the pass awards a constellation. If a passed Checkpoint can be retaken, pick around these two or accept the small untruth.
  - `checkpointPass` "The next shelf of the library is open to you." is not true after the last unit's Checkpoint.
  - `cast` "These are the headlines. Think of them as habits, not rules." is the line written for the moment the big three are named; it avoids saying "three" or "rising" so it also works with no birth time. "First the Sun. Then the Moon." suits the drawing itself.
  - `skipped` lines "There's another one here.", "Here is a fresh one to try.", "Tonight's is a new one." and "On to tonight." assume tonight's small thing follows the check-in, as the design orders it.
  - `lessonEnd` "The rest comes round again." and `wrong` "It comes back around. They all do." describe the scheduler, not the sky.
- **Lines I was least sure of**, all kept:
  - `checkpointPass` "Have a biscuit. Tradition insists, and so do I." Tradition says nothing about biscuits; it is her joke about tradition, in the spirit of "I say drink some water first."
  - `closeBook` "Tired heads don't hold stars. Rest." A plain imperative; meant as permission, and it reads that way beside the others.
  - `aboutPerson` "It explains a style. It excuses nothing." The firmest line she has. It is rule 4 nearly word for word, and "lightly" is carried by the other six.
  - `greet` "Have you eaten? Good." assumes the answer. It is a nudge toward a meal, not a check.
  - `flawless` "a miss or two would have been welcome" is there so a perfect run does not make misses sound like failures.
  - `back1` "You were missed, mildly." Wry, and the only line that says she missed the player; it stays on the right side of guilt because of "mildly".
- **Not verified:** the lines were measured by the content test (three lines at 150 px with a twelve-M name) but not seen in her bubble, which T26 draws. Where each row breaks was not looked at.
