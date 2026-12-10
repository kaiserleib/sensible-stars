# T30 — Menus and flow: title, course, results, pause, settings, about, stats
Status: done
Wave: 3 · Depends on: T05, T10, T18 · Blocks: T34

## Goal
The app around the readings: the title with Vesper, the course path with its unlock rules, the results screen, pause, settings, About (where the app is honest about itself) and stats.

## Owns
- `src/scenes/TitleScene.ts`, `CourseScene.ts`, `courseModel.ts`, `ResultsOverlay.ts`, `PauseOverlay.ts`, `SettingsOverlay.ts`, `AboutScene.ts`, `StatsScene.ts`, `titleModel.ts`, `GameScene.ts`, `flow.ts`, `BootScene.ts` and their tests
- `src/ui/results.ts`, `src/ui/settings.ts`

Everything else is read-only.

## Read first
- `docs/design.md` → "Screens and flow" (every screen named in the title above), "The course" (unlocking, constellations), "Scoring" (ranks), "Vesper" (title sets), "Save data", "Audio" (which song where)
- `docs/art-direction.md` → UI, Motion and juice (`constellationEarned` and the strength-5 sweep on results)
- `tickets/WAVE3-NOTES.md`: how the earlier waves' APIs landed
- `src/meta/index.ts` (the save API), `src/game/quiz` (`unitLessons`, `lessonSpec`, `tonightSpec`, `stargazingSpec`), `src/game/lesson` (`summarize`)
- `../spotter-school/src/scenes/` (`CourseScene.ts`, `courseModel.ts`, `ResultsOverlay.ts`, `TitleScene.ts`, `titleModel.ts`, `StatsScene.ts`): port from these

## Requirements
1. `courseModel.ts`, pure: from `unitLessons(people)` for the main path and for each person, plus the save's finished and passed sets, build the path: units with their lessons' states (`done`, `open`, `locked`), the Checkpoint's state, the constellation earned or not; the unlock rules from the design (unit n + 1 after unit n's Checkpoint; lessons in order; a Checkpoint after its lessons; a person's branch after unit 1's Checkpoint, its second unit after its first; Stargazing after unit 8). `nextUp(model)` → the lesson the big button starts.
2. `CourseScene`: the vertical path, scrolling (`ScrollList`), each unit a node with its title, lesson dots, Checkpoint mark and constellation sprite (`con_empty` until earned); after unit 8, "THE PEOPLE IN YOUR SKY" with one row per person (their two units), or "Add someone on the People screen" when there is nobody; STARGAZING at the bottom when open, with the best run. Tapping an open lesson shows its title and START; a locked one says what opens it ("Finish Fire, earth, air, water first"). It opens scrolled to `nextUp`.
3. `GameScene`: builds the world for `flow.launch({ lessonId, seed?, startT? })` from the save (`peopleCharts()`, `getMemory()`, `dayNumber()`, `skyAt(noonMs(day))`, the spec from the quiz module), runs it, forwards taps and keys as choices and pointer events to scenes, opens pause on `pauseRequested` or `Esc`, and on `runOver` (or LEAVE from pause, with `completed: false`) calls `recordLesson(summarize(...), world.memory, today)` and opens results. The dev hooks `__game.world` and `__game.pause()` keep working.
4. `ResultsOverlay`: right out of asked; XP counting up, with each bonus on its own line; up to six items that moved up, each with a short label for the item (from the quiz module: add a pure `itemLabel(item, people)` there if it lacks one and list it as a contract change) and its new strength name and `icon_s<n>`, with the slow gold sweep for a new strength 5; the constellation drawing itself star by star when a Checkpoint was passed for the first time (`CONSTELLATION_STARS`/`LINES` from the art kit, `sfx shimmer`); a rank-up line when the rank changed; Vesper with a line from `lessonEnd`, `checkpointPass`, `flawless` or `closeBook`; buttons AGAIN (a closed Checkpoint) and CONTINUE (back to the course). The `nightcap` song.
5. `TitleScene`: the logo, `vesper_full` with a bubble (`greet`, or `back1/3/7` by `daysAway`), the streak (a flame-free word: "4 nights running") and rank under the logo, and the menu in the design's order (JOURNAL opens `flow.journal()`, a route T39 adds in this wave: call it through `flow` and, until it merges, the stub scene) with `icon_new` beside TONIGHT'S SKY when unread today. The window sill and candle. The `theme` song. Without a player it goes to `flow.onboarding()`.
6. `PauseOverlay`: RESUME, SETTINGS, LEAVE (asks once: "Leave this reading? What you've learned so far is kept. LEAVE / STAY"). `SettingsOverlay`: music, sound, haptics, 24-hour time, RESET PROGRESS and DELETE EVERYTHING, each asking twice in plain words. DELETE EVERYTHING also calls `clearJournal()` (`src/meta/journalStore`) and says so ("…your people, your progress and your journal"); RESET PROGRESS leaves the journal and says so.
7. `AboutScene`: the text in the design's "About" bullet, written out in full in Vesper's voice, scrolling: what this is; what it isn't; where to turn (the 988 line verbatim); nothing leaves this device; credits; version; PRIVACY POLICY (opens `PRIVACY_URL` through the platform's external-link service).
8. `StatsScene`: per the design: rank and XP with a bar to the next rank, streak and best, small things kept, nights with a journal page, the six-bar strength histogram over `allItems(people)`, the constellations earned, Stargazing best.
9. `flow.ts`: every route in the tech-stack's list, and the dev flags `?lesson=`, `?scene=`, `?t=` honoured at boot.

## Tests
Port the sibling's model tests: `courseModel` for a fresh save, mid-course, everything passed, a player with no birth time (unit 5 has two lessons), with zero, one and five people; `nextUp`; `titleModel` (which Vesper set by days away; the unread dot). Results: the lines shown for a lesson, a passed Checkpoint (first time and repeat), a closed one, Stargazing. GameScene through the e2e smoke test.

## Acceptance criteria
- [x] You walked title → course → a lesson → results → course in a browser, by touch (rule 12), and a Checkpoint to a constellation (a Playwright script with touch taps on an iPhone 13 profile, screenshots read; against the wave-0 stub director, so no teach cards and no Vesper lines inside the reading)
- [x] Every menu reachable from the title opens and returns (the five screens other tickets own are still their stubs here)
- [x] About contains the three honesty statements and the 988 line (`src/scenes/menuText.test.ts`)
- [x] `E2E_PORT=5180 npm run e2e -- --trace off` passes (10 of 10, after the spec changes listed below)
- [x] build, test, lint pass; committed

## Out of scope
Onboarding (T32), My Chart and pairs (T31), People and the form (T29), Tonight's Sky (T33): their routes exist in `flow.ts`, their scenes are theirs.

## Contracts touched
May add `itemLabel` to `game/quiz` (additive).

## Contract changes
All additive unless it says otherwise.
- **`src/game/quiz`: `itemLabel(item, people)`** (new file `label.ts`, exported from the index, with `label.test.ts`): "Leo: ruler", "Your Moon: sign", "Sol's Venus: meaning", "Mars and Sol's Moon: in practice". An id it cannot name comes back unchanged. At most 34 characters for the fixtures; with a twelve-letter name a synastry label is longer, and the results screen drops to the small font when a label does not fit.
- **`GameSceneData.onDone?: () => void`**: where CONTINUE on the results goes. Default: the course, or the title after `tonight`. T33 can pass `onDone: () => flow.tonight()` when it starts the review. `flow.launch({ lessonId: 'tonight' })` and `'stargazing'` now work (they use `tonightSpec` / `stargazingSpec`); with nothing due, `tonight` goes straight to `onDone`.
- **`ResultsData` changed shape** (it was the scaffold's `{ launch, result: RunResult }`): now `{ launch, summary, result: LessonResult, people, onDone? }`. Only `GameScene` builds one.
- **`GameScene.leave()`** (new), called by the pause menu's LEAVE.
- **Results menu ids changed:** `retry` / `menu` became `again` / `continue`. Pause: `restart` and `quit` are gone; `leave`, then `stay` / `go`. Settings: `privacy` moved to About; `reset` and `delete`, then `keep` / `go`. The title's ids are unchanged. `docs/tech-stack.md` → "Dev hooks" lists them.
- **`SLIDERS` label** `SFX` → `SOUND` (the key is still `sfx`). `src/ui/settings.ts` also gained `RESET_STEPS`, `RESET_DONE`, `LEAVE_CONFIRM`; `src/ui/results.ts` gained the results model (`resultsModel`, `movedUp`, `closingSet`, `constellationReveal`).
- **Outside my Owns paths, each the smallest change that would do:**
  - `e2e/smoke.spec.ts`: `save=fresh` → `save=all` (a fresh save now goes to onboarding, as the ticket requires); the course needs two taps (the lesson, then `start`); `retry` → `continue` and on to the course; a first launch is expected at `OnboardingScene`, with a second test for the title; a `reachQuestion` helper reads past teach cards so the spec also passes with the real director.
  - `tools/sections/menus.ts`: its "Screens" block is removed (it entered `ResultsOverlay` with the scaffold's data and a `TitleScene` with no player). The screens are in the new `tools/sections/screens.ts`.
  - `docs/tech-stack.md`: `itemLabel` in the feature table and the menu ids under "Dev hooks".
- **New files in `src/scenes` beyond the Owns list:** `aboutModel.ts`, `statsModel.ts`, `vesperLine.ts`, `menuText.test.ts`. `vesperLine(set)` picks one of Vesper's lines for a screen outside a reading and remembers the last per set; T31 to T33 are welcome to use it.
- `RunResult` and `recordRun` in `src/meta/index.ts` are no longer used by anything. They are T05's file, so they are still there: delete them at integration.

## Notes
**Calls made with nobody to ask**
- **The title's menu is two columns of four.** Eight rows at a 34 px pitch (the 44 CSS px target on a 360 px phone) need 272 px, which does not fit under the logo, the status line and Vesper at 400. The design's order reads across, then down. Checked at 400 and 520: the last row ends at 368, the sill starts at 376.
- **No player.** Boot goes to onboarding unless `isOnboarded()`; the title, the course and a reading go to onboarding when `player()` is null. So `?save=fresh` lands on onboarding, and `?save=fresh&scene=…` still opens the screen asked for.
- **`?save=all` has people now, from `BootScene`** (`devSave`, marked `STUB (T34)`): Juniper, Sol and Wren (no birth time), `onboarded` set, no progress. `debugSave('all')` is T34's and had nobody in it, and without a player `?lesson=`, the e2e, the store screenshots and ad capture would all land on onboarding. T34: move this into `debugSaves.ts` and delete `devSave`.
- **The course.** Tapping a reading selects it; the footer shows the unit, "Lesson 2" or "Checkpoint", where it stands or what opens it, and START (READ AGAIN for one already done: finished lessons and passed Checkpoints can be read again). A person's row holds both their units, three cells each. Stargazing's row appears only once it is open. Arrows walk the readings, Enter starts the selected one, Esc is BACK. `menuItems()` reports the lessons on screen as items, so `__scene.items()` and the e2e can tap them.
- **Results.** Titles: LESSON DONE, PASSED, BOOK CLOSED, REVIEW DONE, STARGAZING, KEPT SO FAR. AGAIN is offered after a closed Checkpoint and after Stargazing (which always ends on its third miss). Vesper's set: `closeBook` for a closed Checkpoint and for Stargazing; `flawless` for a Checkpoint with no misses; `checkpointPass` only on a first pass that is not the last unit of its path (unit 8, or a person's second unit); otherwise `lessonEnd`. A reading left early gets no line: none of the four sets fits it. Items that moved up are listed strongest first, net of the whole reading (an item that dropped and climbed back to where it began is not listed).
- **LEAVE** records the reading with `completed: false` and shows the results, as the ticket says; with nothing answered yet it goes straight back to the course, because "0 of 0" says nothing.
- **Settings in a reading leaves out the two resets.** The reading would write its memory back over a reset, and deleting the player mid-question has nowhere good to go. DELETE EVERYTHING ends at onboarding. PRIVACY POLICY moved from Settings to About, where the ticket puts it.
- **About's text** is in `src/scenes/aboutModel.ts` rather than `src/content` (not mine to add to), and a test holds every string on these screens to Vesper's rules.
- `GameScene` calls `playSong('reading')` itself; the director may also request it, which is harmless.

**Not verified**
- **Sound.** Everything was run with `?mute`: `shimmer` on a constellation, `nightcap` on the results and `theme` on the menus are called, and nobody has heard them.
- **The real director (T27).** This worktree has the stub: Vesper's lines in a reading, teach cards, `checkpointStart` and the real `summarize` were not seen with these screens. The results read only `LessonSummary` fields the contract names.
- **A real phone.** Touch was Playwright's emulation on iPhone 13 and Pixel 7 profiles.
- **The gold sweep** on a new MASTERED row was seen finished (the row gold), not mid-sweep.
- **The other tickets' screens** (Tonight, Journal, Chart, Onboarding) were opened and left as their wave-0 stubs.
- **PRIVACY POLICY** was not tapped (it opens a new tab).

**Follow-ups**
- T33: pass `onDone` when starting tonight's review, or CONTINUE goes to the title.
- T32: after BEGIN, `flow.course()` opens on `u1.1` selected.
- T34: `devSave` in `BootScene`; `RunResult` / `recordRun`; the stub `stubScene.ts` once the last stub is gone; `con_empty` is close to invisible on a window (`DUSK.dark` on `NIGHT.dark`), so an unearned constellation reads as a blank slot on the course and on Stats.
- T36: the smoke spec's middle still wants rewriting for the finished app.
