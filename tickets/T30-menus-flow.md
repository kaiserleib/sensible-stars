# T30 — Menus and flow: title, course, results, pause, settings, about, stats
Status: todo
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
- [ ] You walked title → course → a lesson → results → course in a browser, by touch (rule 12), and a Checkpoint to a constellation
- [ ] Every menu reachable from the title opens and returns
- [ ] About contains the three honesty statements and the 988 line
- [ ] `E2E_PORT=5180 npm run e2e -- --trace off` passes
- [ ] build, test, lint pass; committed

## Out of scope
Onboarding (T32), My Chart and pairs (T31), People and the form (T29), Tonight's Sky (T33): their routes exist in `flow.ts`, their scenes are theirs.

## Contracts touched
May add `itemLabel` to `game/quiz` (additive).

## Contract changes
*(Filled in by the implementer.)*

## Notes
*(Filled in by the implementer.)*
