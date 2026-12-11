# Wave 4 notes: what integration inherits

Every feature ticket is merged; build, 1,273 tests, lint and the 10 e2e smoke tests pass on `main`. The coordinator walked the title, course, a lesson's teach card, My Chart, a pair, Tonight's Sky, the Journal and the cast in a browser: they all draw, with no console errors. This page is the list of follow-ups the feature tickets left for T34, gathered from their Notes (read those too). Fix them, or say in your Notes why one stays.

## Must do
1. **Dev saves.** `?save=all` is built in `BootScene` (`devSave`, marked `STUB (T34)`) and is not "everything passed": the course shows unit 1 lesson 1 as next. Move it into `src/ui/debugSaves.ts` and make `fresh`, `mid` and `all` what `docs/design.md` → "Dev moments" says, with journal pages through `useMemoryJournal`. Remove the `flags.scene` fixture fallback in `TonightScene.enter()` once the dev saves have a player.
2. **Answers given away by shape.** 62 of 96 scenario `right`s end in quoted speech and only 4 of 60 unhelpful-pool entries do. Rewrite pool entries (in `src/content/scenarios.ts`) until quoted speech is about as common among wrong options as among right ones, keeping every pool rule in T17. Then check the same for synastry `move`s against the toward-others pool (length, `{name}`, punctuation), and for every other question kind when you read the generated cards.
3. **Stubs and scaffolding out:** `tests/wave0.test.ts`, `src/content/stub.ts`, `src/content/synastryStub.ts`, `src/scenes/stubScene.ts` (if nothing uses it), `recordRun` / `RunResult` in `src/meta`, `ensureJournal` in `src/scenes/journalModel.ts` (`loadJournal()` is idempotent now: call it directly), `setHitstopSink` in `main.ts` with `src/gfx/fx/hitstop.ts` and `GameLoop.hitstop`, the unused fx particle kinds, the stick code in `src/input` if nothing reads it, and the `shake` and `hitstop` events if you can remove them cleanly (otherwise list them as the audit's exact exceptions).
4. **Duplicate checks across tables**, as tests: no `smallThing`, `affirmation` or `move` string appears twice anywhere in `INNER`, `OUTER`, `HOUSES`, `ASPECT_TEXT`, `SYNASTRY`, `SMALL_THINGS`, `AFFIRMATIONS`. Reword what collides.
5. **`JOURNAL_ERRORS`** (in `src/meta/journal.ts`) and every string in `src/scenes/*Model.ts` and the scenes themselves are player-facing and outside `src/content`: run them through the content checker's banned-word and ASCII rules in a test.
6. **The cast's sound after a skip:** `sfx cast` keeps rising under the finished wheel. Stop it (add a way to stop a one-voice preset if the mixer lacks one) or make a skip fade it.
7. **Balance**, including whether unit 3 needs a fourth lesson: its lessons teach 16 items each in ten questions, so many items are first asked in the Checkpoint. Report the Checkpoint pass rates as the ticket asks and change `UNITS` or `LESSON` if the targets are missed.

## Should do
- Sparkles on a right answer read `optionY(i)`; use `viewLayout(w)?.options[i]` from `game/cardview`.
- `con_empty` is nearly invisible on a window: brighten it a step so an unearned constellation reads as a slot.
- `GameScene.onPointer` can call `hudTap` instead of `hudPauseHit`.
- `'cast'` is a `?scene=` value: add it to the lists in the docs. Bring `docs/tech-stack.md` → "Feature folders", "Dev URL flags" and "Dev hooks" up to what exists (the stub signatures won, see WAVE1–3 notes; menu item ids are in T29, T30, T31, T32, T39 Notes).
- `tests/sim/smoke.test.ts`'s header still calls the director a stub.
- Timings that live in modules (`game/vesper`, `game/card`'s pitch steps, `onboardingModel`'s cast, `pairModel`'s `DOT_STEPS`): move to `src/content/timing.ts` only if it is a clean move.
- Lines the words tickets flagged as closest to Vesper's rules are listed in the Notes of T13, T14, T15, T16, T17, T22, T23, T24, T25, T38. Read each flagged line in place and soften the ones that need it.

## Known and accepted (do not change in this ticket)
- On screens taller than 440 px a reading stays in the centred 400 px playfield with bands above and below. The spread layout exists in `game/cardview` and is off.
- Journal text with accents or emoji is stored and exported intact but draws as gaps (the pixel font is ASCII).
- An existing journal page opens read-only first (two taps to the keyboard).
- Other people's slow planets, Midheaven and node are listed without reading cards.
- EXPORT on the native shell says it arrives with the app version (stage 7). *(Done at stage 7: EXPORT opens the share sheet in the apps.)*
- Nobody has heard the music or sounds, and nothing has run on a real phone: put both at the top of your human-judgment list.
