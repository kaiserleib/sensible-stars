# T36 — End-to-end tests and performance
Status: done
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
- [x] Ten specs and the perf spec pass three times in a row (27 tests, 77 s each time)
- [x] The perf numbers are in Notes
- [x] Any app bug the tests found is fixed (small) or listed with a failing-test reference (large): none found
- [x] build, test, lint pass; committed

## Out of scope
New features.

## Contracts touched
The dev hooks, additively (list any added).

## Contract changes
All additive. `docs/tech-stack.md` → "Dev hooks" and "Testing" are updated to match.

- **Dev hooks (`src/main.ts`):**
  - `__game.card()`: the card on screen as `viewLayout` has it: `{ phase, card, options[], cont }`, each a `{ cssX, cssY }` to tap; `null` with no card up. T34's notes asked for this in place of the option rows the old helper worked out for itself.
  - `__scene.point(x, y)`: buffer px → `{ cssX, cssY }`, for things that are not menu items (a glyph on a wheel).
  - `__save()`: the save as it stands, read-only.
- **`__perf()` (`src/debug/overlay.ts`):** `run` gains `simP50`, `simP95`, `renderP50`, `renderP95`, `frameP50`, `frameP95`, from rings of the last 4,096 ticks, renders and frames (recording allocates nothing; `stats()` sorts a copy). Tested in `src/debug/debug.test.ts`. Requirement 3 asks for a median and a 95th percentile "from `__perf()`", which had only means and maxima.
- **`e2e/helpers.ts`:** `tapItem(page, id, scene?)` (it was `(page, scene, id)`); `optionPoint` is gone (`cardPoints` reads the hook). New: `tapUntil`, `tapAt`, `hasItem`, `itemIds`, `scene(page, expr)`, `save`, `world`, `cardPoints`, `bufferPoint`, `glyphPoint`, `playReading`, `reachQuestion`, `fillBirthForm`, `storedPlayer`, `reload`.
- **`e2e/playwright.config.ts`:** three projects. `iphone` (390×844) runs every spec but perf; `pixel` (412×915) runs the smoke spec only; `perf` runs after both. Four workers, tests in parallel. Locally Chromium runs with the frame-rate cap off, as in spotter-school.
- Outside Owns, each the smallest change that would do: `src/main.ts`, `src/debug/overlay.ts`, `src/debug/debug.test.ts` (the hooks above) and `docs/tech-stack.md` (their rows, and the e2e paragraph under "Testing").

## Notes

### What is here
Eleven spec files in `e2e/`, 27 tests in all (21 on the iPhone project, the 5 smoke tests again on the Pixel, 6 perf). Every test collects console errors and page errors and asserts there were none.

| Spec | What it does, by touch at 390×844 unless it says otherwise |
|---|---|
| `onboarding` | `?save=fresh`: Vesper's two pages, the form (name typed into `field-name`, day, month, year, hour and minute stepped, "Lisbon" searched and picked), the cast, the Sun, Moon and rising cards, BEGIN, the course on `u1.1`. Checks the saved birth and that `onboarded` is set only at BEGIN |
| `lesson` | `?save=mid`: the course opens on `u3.2`; START; every card read and every question answered right from `world.card`; results; the save has it finished; the course shows it done and has moved to `u3.3` |
| `checkpoint` | `?save=mid&lesson=u3.cp`: three wrong answers, BOOK CLOSED with AGAIN and no constellation; AGAIN; every answer right, PASSED with a constellation, and the course shows the unit's as earned |
| `chart` | My Chart: the Moon's glyph found with the wheel's own `wheelHit` and tapped, its card up, CLOSE; then the Sun's row |
| `people` | ADD, the form (a partner, AM picked), the short cast, CONTINUE, the person's menu, THE TWO OF YOU, an aspect row, its card, CLOSE |
| `tonight` (two tests) | `?save=mid&day=20800`: DID IT (+15), on to the small thing (+30, the streak, a new small thing), NOT TONIGHT, REVIEW played to its end, back on the night's last page, DONE; the same night again opens on the Moon and changes nothing in the save. Second test: WRITE from the offer, the page written, and LEAVE comes back to Tonight's Sky with the offer gone and the page in the Journal |
| `settings` | The real store: HAPTICS and 24-HOUR toggled, a reload, both still set; About's text has the 988 line word for word and scrolling brings it into view; DELETE EVERYTHING (KEEP at the second question changes nothing; confirmed twice, it goes to onboarding with an empty save), and a reload is still a first launch |
| `keyboard` | 1280×800, no touch: arrow and Enter through the title and the course, the lesson with `1`–`4` and Enter, Enter on the results, Escape back to the title |
| `journal` | The real store: WRITE, SKIP, a weather, `field-page` filled, DONE (+20), the page listed with its first line; a reload, still listed; EDIT (the field holds the old text), DONE, no second reward; a reload; DELETE from the strip's cell (KEEP first), the journal empty; a reload, still empty |
| `pause` | The HUD's button freezes the sim, RESUME runs it; `visibilitychange` to hidden puts the pause menu up, and a second one does not stack another; Settings from the pause menu has no resets; LEAVE, STAY, LEAVE, LEAVE: KEPT SO FAR, XP kept, the lesson not finished |
| `smoke` | Boots (first launch, and with a player), a reading from the course with one answer, `?lesson=&t=` to the results, `?scene=` and BACK. Also on the Pixel |

### Performance
`E2E_PORT=5186 npm run e2e -- --trace off`, on this Mac, headless Chromium, 390×844 at DPR 3, **CPU throttled 4×** through `Emulation.setCPUThrottlingRate`, five seconds each after 1.5 s of warm-up. Across the three runs the medians and 95th percentiles agreed to within 0.3 ms; these are the third run's.

| | median frame | 95th pct | worst frame | tick p50 / p95 | render p50 / p95 | ticks/s |
|---|---|---|---|---|---|---|
| A reading (Stargazing, the bot answering) | 0.4 ms | 3.7 ms | 5.9 ms | 0 / 0.1 | 0.4 / 3.6 | 60.2 |
| The large wheel (a glyph tapped, the card up, a tab change) | 3.6 ms | 6.3 ms | 10.0 ms | 0 / 0 | 3.6 / 6.3 | 59.8 |
| The bi-wheel (an aspect tapped, the card up) | 3.7 ms | 6.1 ms | 7.7 ms | 0 / 0 | 3.7 / 6.1 | 60.2 |
| The course, wheeled up and down the whole time | 0.5 ms | 3.5 ms | 4.3 ms | 0 / 0 | 0.5 / 3.5 | 60.0 |
| **Limit** | **16.7** | **33** | | | | |

- First search of the city table: **30.9 ms** (limit 150), which includes building its index; the second took under 0.1 ms; importing the module took 24 ms from the dev server.
- Boot to the title: **333 ms** throttled (limit 2,500), 141 ms unthrottled.
- No frame over 50 ms anywhere. Nothing missed, so nothing was profiled or changed.

**How to read them.** "Frame" is the JavaScript of one sim tick plus one render pass (median of each added, and 95th percentile of each added): what a 60 Hz display pays per frame. It is built that way because the perf project runs with the frame-rate cap off, so the page rendered 150 to 245 frames a second while the sim kept its 60 ticks, and most measured frames hold no tick. The per-frame percentiles as measured (`frameP50`, `frameP95`) are asserted against the same limits and came out the same, because a tick costs almost nothing here. This is JavaScript time, with `present()` inside the render figure; it is not the compositor or the GPU, and Chrome's throttle slows the main thread only.

**Boot is measured on the dev server**: a few hundred unbundled modules, warm in Vite's cache, on localhost. A production build loads fewer, larger files and is not measured here, because the dev hooks that say "the title is up" exist only in dev builds.

### App bugs
None found. Two things looked like bugs and were not:
- The hour stepper goes round the clock face and leaves AM / PM alone (12 PM, minus three, is 9 PM). `fillBirthForm` has an `ampm` option for it.
- Between two cards a reading draws no card at all for a few ticks (`idle`). A store screenshot taken a fixed time after a bot's answer landed there, so the "right answer" shot now answers by a tap of its own and waits on the card's clock.

### Decisions made with the user away
- **Which specs run where.** The ticket says 390×844; the Pixel project used to run everything, which would double the suite for little. Only the smoke spec runs on it now.
- **The real store** is the browser context's own `localStorage` and a fresh one per test. `storedPlayer` puts Juniper in it through the save's own `addPerson` and `markSeen`, loaded in the page as the app's own module instance (`import('/src/meta/index.ts')`, as `tools/autopilot.mjs` already does with the bots), then opens the page again. `reload` flushes the save and the journal first, so a test never races the 300 ms debounce.
- **State no hook carries** (a results title, the course's model, which page Tonight's Sky is on, the journal's rows) is read from the scene on top through `__scene.flow.top()`, which was already there. These are private fields in TypeScript: a rename breaks the spec that reads it, which names the field. I kept the new hooks to three rather than add one per screen.
- **No fixed waits in a reading.** A card ignores presses for its first quarter to half second, and an ignored press changes nothing, so the helpers press, look for the card to move on, and press again. `tapItem` keeps one 150 ms pause before a tap.
- **Parallel.** Four workers; every test has its own context and its own save, so they share nothing. The perf project waits for the others so it has the machine to itself.
- **`tools/release/screenshots.mjs`** takes six shots: the cast finished, a right answer, My Chart with the Moon's card, the bi-wheel with an aspect's card, a constellation earned (`u3.cp` on `mid`, the last question), the title. I ran the Android set and the iOS right-answer shot and looked at them; they are what they say. The store ticket chooses, orders and captions.
- **`tools/ads/clips.mjs`**: `answer`, `checkpoint`, `review`, `cast`, `chart`, `pair`, `constellations`, `title`, `bed`. `capture.mjs` (not mine) boots everything on `?save=all`, has no field for `?scene=`, and writes `seed` into the URL as it stands, so the screen clips carry their flag on the seed (`seed: 'ad&scene=pair'`). I filmed `answer`, `cast` and `pair` to check: 648, 480 and 300 frames. A constellation being earned cannot be a clip yet: it is on the results overlay, where `capture.mjs` stops, so `constellations` is the Stats screen with all eight.

### Not verified
- **A real phone, and any browser but Chromium.** Touch is Playwright's emulation; the keyboard over a text field is not there at all. The perf numbers are a desktop CPU slowed four times, not a phone's GPU or its browser.
- **Sound.** Every URL is muted.
- **CI.** The config's `CI` branch (two workers, one retry, the cap left on) is copied from spotter-school and has not run on a hosted runner.
- **The `checkpoint`, `review`, `chart` and `constellations` clips and the iPad screenshot set** were not run, nor the iOS set beyond its right-answer shot; `answer`, `cast`, `pair` and the Android set were.
- **Stargazing, RESET PROGRESS, manual place entry, editing or deleting a person, EXPORT, a chart with no birth time** have no e2e test: the ticket's ten flows do not include them. T34 walked them by hand.

### Follow-ups
- Stage 8 (ads): give `capture.mjs` a `query` field and a way to film an overlay after the run, then move the screen clips off the seed and add the constellation.
- Vite refuses a second dev server on one checkout, so `npm run dev` has to be stopped before `npm run e2e` (in the docs now).
