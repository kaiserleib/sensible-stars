# T34 — Integration, bots, balance, dev saves
Status: todo
Wave: 4 · Depends on: all before · Blocks: T35, T36

## Goal
Make it one app: everything running together, every stub gone, bots playing every reading, a balance table for the Checkpoints, the dev saves, and the follow-ups earlier tickets left.

## Owns
- Anything, for integration fixes (say what and why in Notes)
- `tests/sim/**`
- `src/ui/debugSaves.ts`
- `tests/ids.test.ts`, `tests/content-rules.test.ts` (turning `BUILDING` off)
- `docs/*` (keeping them true)

Everything else is read-only.

## Read first
- Every ticket's Notes (follow-ups) and `tickets/WAVE4-NOTES.md`
- `docs/design.md` (all of it), `docs/tech-stack.md`
- `../spotter-school/tests/sim/` (`balance.test.ts`, `playthrough.test.ts`, `course.ts`, `bots.ts`) and its T24 ticket

## Requirements
1. **No stubs.** `grep -rn STUB src tests` is empty, and wave 0's scaffolding is deleted (`tests/wave0.test.ts`, `src/content/stub.ts`, `src/content/synastryStub.ts`, `src/scenes/stubScene.ts`); `BUILDING` is false in both audits and they pass (every event has an emitter and a listener or is in an exact exception list with its reason: `shake` and `hitstop` are never emitted; every sfx preset is played; every sprite and song asked for exists; no `STUB` string in any text table).
2. **Bots** (`tests/sim/bots.ts`): `quizBot(skill)` with `SKILLS` novice 0.6, typical 0.85, expert 0.97 chance of a right answer on an item at strength ≤ 1, rising by 0.05 per strength above that (capped at 0.99); `godBot`. `tests/sim/course.ts`: a headless "player" that keeps a save across readings and days (`applyLesson`), so a bot can take the whole course: lessons, then the Checkpoint, repeating a failed Checkpoint the next day.
3. **Playthrough tests:** each skill takes the whole main path and one person's branch on a timed chart and on a no-birth-time chart without a crash or a deadlock; every lesson id from `unitLessons` runs; Tonight's review and Stargazing run; same seed → same hash.
4. **Balance table** (in Notes and in `docs/design.md` → a new "Balance" section): for each Checkpoint and skill, over 200 seeds: pass rate on the first attempt after doing the unit's lessons once, and mean misses. Targets: expert ≥ 95%, typical 60–90%, novice 10–40%. Tune only `src/content/` numbers (`LESSON`, `SRS`) to meet them, and say what you changed. Also report the mean cards and estimated minutes for a first pass of each lesson (teach cards 12 s, questions 8 s).
5. **Dev saves** (`src/ui/debugSaves.ts`): `fresh` (no player), `mid` (a player in unit 3 with one person, a mixed memory, a streak of 4, an open small thing from yesterday), `all` (a player and two people, everything passed, memory mostly strong with some due today). The sample people are fictional, with real cities from the table.
6. **Read everything a player can read once.** Generate every teach card, every question and every reading for the two fixture people into a text file (a script under `tools/`, output gitignored), and read it for Vesper's rules, for sense (composed sentences that don't parse, a `{name}` left in, "Your your"), and for answers given away by the options. Fix what you find in the content or the composer and list it.
7. **Walk the app in a browser** at 390×844 and 360×640: onboarding, a lesson, a Checkpoint failed and passed, My Chart, adding a person, the pair screen, the person's branch, Tonight's Sky on two days, Stargazing, settings, about. Fix what only breaks together. Check tall and short buffers (`?h=400`, `?h=520`).
8. Keep `docs/` true: update tech-stack's dev flags and hooks tables, the feature-folder table, and the design wherever the build diverged.
9. **The journal:** write, edit, export and delete a page in the walk-through; check that DELETE EVERYTHING leaves no `journal.` key in storage and RESET PROGRESS leaves them all; give the `mid` and `all` dev saves a few fictional pages (through `useMemoryJournal`) so the Journal screen and its strip have something to show; read all 84 prompts once more for Vesper's rules.

## Tests
`npm run test:sim` if the scaffold separates it, otherwise within `npm run test`: the playthroughs and the balance run (the balance run may be skipped by default behind an env flag if it takes over 30 s; say how to run it).

## Acceptance criteria
- [ ] No `STUB` anywhere; both audits pass with `BUILDING` off
- [ ] The playthrough tests pass for three skills and both kinds of chart
- [ ] The balance table is in Notes and in the design doc, and the targets are met or the miss is explained
- [ ] You walked every screen at two phone sizes and listed what you fixed and what you left
- [ ] A list of human-judgment checks is in Notes: the music and sounds no one has heard, the glyphs' legibility, the readings' tone, whether a lesson feels the right length
- [ ] build, test, lint and e2e pass on the branch
- [ ] build, test, lint pass; committed

## Out of scope
PWA and deploy (T35). The full e2e suite and perf (T36).

## Contracts touched
Any, additively; list them.

## Contract changes
*(Filled in by the implementer.)*

## Notes
*(Filled in by the implementer.)*
