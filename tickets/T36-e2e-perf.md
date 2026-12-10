# T36 — End-to-end tests and performance
Status: todo
Wave: 5 · Depends on: T34 · Blocks: —

## Goal
The browser tests that prove the app works by touch on a phone-sized screen, and a performance check on a throttled CPU.

## Owns
- `e2e/**`
- `tools/release/screenshots.mjs` and `tools/ads/clips.mjs` only to point them at real moments

Everything else is read-only.

## Read first
- `docs/tech-stack.md` → "Dev URL flags", "Dev hooks", "Testing"
- `docs/design.md` → "Dev moments", "Screens and flow"
- `e2e/smoke.spec.ts`, `e2e/helpers.ts` as they stand
- `../spotter-school/e2e/` and its T26 ticket

## Requirements
1. Specs, all by touch at 390×844 unless noted, each with a fresh in-memory save unless noted, and each asserting no console errors or page errors: (1) **onboarding**: fresh → Vesper's pages → the form filled (name typed into `field-name`, date and time stepped, a city searched and picked) → the cast → the big three → the course. (2) **a lesson**: `?save=mid` → course → start the next lesson → answer every question by reading `__game.world.card` (right answers) → results → course shows it done. (3) **a Checkpoint failed and passed**: three wrong answers close the book and show AGAIN; a second run with right answers awards the constellation. (4) **my chart**: open, tap a glyph, a reading card appears, close. (5) **people and the pair**: add a person through the form, open THE TWO OF YOU, tap an aspect. (6) **Tonight's Sky**: `?save=mid&day=N` → check in DID IT → through to the small thing → REVIEW runs and ends; reopening the same day gives no second reward (assert XP unchanged). (7) **settings and about**: toggles persist across a reload (with the real store), About shows the 988 line, DELETE EVERYTHING returns to onboarding. (8) **keyboard**: a lesson played with `1`–`4` and `Enter` on a desktop viewport. (9) **the journal**: Journal → WRITE → skip the breath, pick a weather, type into the page's field (`field-page`), DONE → the page is listed with its first line; reload with the real store and it is still there; edit it; delete it. Also from Tonight's Sky: WRITE returns to Tonight's Sky afterwards. (10) **pause and resume**, and backgrounding the page (`visibilitychange`) pauses.
2. Helpers in `e2e/helpers.ts`: `tapItem(page, id)` via `__scene.items()`, `answer(page, right: boolean)`, `playReading(page, { wrong? })`, `fillBirthForm(page, …)`, `waitForScene(page, name)`.
3. **Performance** (`e2e/perf.spec.ts`), with 4× CPU throttling via CDP at 390×844: a reading, the large chart wheel, the bi-wheel, and the course scrolling each hold a median frame under 16.7 ms and a 95th percentile under 33 ms over 5 s (from `__perf()`); the first search of the city table takes under 150 ms; boot to title under 2.5 s. If something misses, profile it and fix it if the fix is inside the code that is slow and small; otherwise report it with numbers.
4. Point `tools/release/screenshots.mjs` and `tools/ads/clips.mjs` at real moments (the cast, a right answer, the bi-wheel, a constellation) so stages 7 and 8 start from something that runs. They only need to lint and name valid flags.
5. The suite runs with `E2E_PORT=5186 npm run e2e -- --trace off` in under 4 minutes.

## Tests
This ticket is tests.

## Acceptance criteria
- [ ] Ten specs and the perf spec pass three times in a row
- [ ] The perf numbers are in Notes
- [ ] Any app bug the tests found is fixed (small) or listed with a failing-test reference (large)
- [ ] build, test, lint pass; committed

## Out of scope
New features.

## Contracts touched
The dev hooks, additively (list any added).

## Contract changes
*(Filled in by the implementer.)*

## Notes
*(Filled in by the implementer.)*
