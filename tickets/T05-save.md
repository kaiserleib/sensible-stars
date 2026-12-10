# T05 — Save data: people, memory, progress, streak, the small thing
Status: done
Wave: 1 · Depends on: T00 · Blocks: T29, T30, T31, T32, T33

## Goal
Everything that persists, behind one small API: the people and their births, the memory map, lesson progress, XP, the streak, Tonight's Sky and the open small thing. Plus the cached charts every screen reads.

## Owns
- `src/meta/**`
- `src/ui/settings.ts` and `src/ui/applySettings.ts` only as far as the settings shape changes require

Everything else is read-only.

## Read first
- `docs/design.md` → "Save data", "People", "Tonight's Sky" (steps 1, 6, 7 and the streak), "Scoring"
- `src/meta/*` as scaffolded, and `../spotter-school/src/meta/` (`schema.ts`, `progress.ts`, `index.ts` and their tests): port the structure
- `src/sim/types.ts` (`Person`, `PersonChart`, `Memory`, `LessonSummary`), `src/content/xp.ts`, `src/content/timing.ts`

## Requirements
1. `schema.ts`: `SaveData` exactly as the design lists, `SAVE_VERSION = 1`, `createDefaultSave()`, and `normalize(raw)` that repairs or drops anything malformed field by field (a bad person is dropped, never the whole save; a birth is validated: year in range, real calendar date, minute 0..1439 or null, lat/lon in range). Names are trimmed and cut to `NAME_MAX`. Settings: `music`, `sfx`, `haptics`, `clock24` (remove the scaffold's stick settings and anything else this app has no use for).
2. `progress.ts`, pure functions over `SaveData`: `applyLesson(save, summary, memory, today) → { save, result: LessonResult }` where `LessonResult` = `{ xp, rankBefore, rankAfter, firstPass, streak, streakExtended }`: stores the memory, adds XP, marks a completed lesson finished and a passed Checkpoint passed, keeps the best right-count, extends the streak (design: any finished reading or Tonight's Sky counts for the day; a gap resets to 1), bumps stats, and for `stargazing` keeps the best `right`. An abandoned reading (`completed: false`) still stores memory and XP and nothing else.
3. People: `withPerson(save, { name, kind, birth }) → { save, id }` (max `MAX_PEOPLE`, ids from `nextPersonId`, the first person added is id 0), `withPersonEdited(save, id, patch)` (a changed birth deletes memory entries starting `c.<id>.` and `s.<id>.` and, for id 0, every `c.` and `s.` entry, and un-passes that person's branch; a name or kind change deletes nothing), `withoutPerson(save, id)` (never id 0; deletes their memory and their `p<id>.` progress).
4. Tonight: `openSmall(save, today)` → the open small thing or null, expiring one older than `TONIGHT.smallExpiryDays`; `withCheckIn(save, kept, today)` (+`XP.kept` and `kept` + 1 when kept); `withTonight(save, today, smallId)` → once per day: +`XP.tonight`, streak, sets the open small thing; a second call the same day changes nothing and reports 0 XP.
5. `index.ts`: the app-wide store as scaffolded (`loadSave`, `getSave`, `getSettings`, `updateSettings`, `useMemorySave`, `flushSave`, `resetSave`, `onSaveChange`, `resetSaveForTests`) plus thin wrappers: `people()`, `player()`, `canAddPerson()`, `addPerson`, `updatePerson`, `deletePerson`, `getMemory()` (a copy), `recordLesson(summary, memory, today)`, `isFinished(id)`, `isPassed(id)`, `bestRight(id)`, `streak(today)`, `bestStreak()`, `daysAway(today)`, `totalXp()`, `rank()`, `tonightRead(today)`, `smallOpen(today)`, `checkInSmall(kept, today)`, `recordTonight(today, smallId)`, `keptTotal()`, `stargazingBest()`, `hasSeen(flag)`, `markSeen(flag)`, `isOnboarded()` (a player exists and `seen.onboarded`), `stats()`, `resetProgress()` (keeps people and settings), and from `day.ts`, unchanged: `dayNumber`, `noonMs`, `today()`, `setDayOverride()` (the `?day=` flag).
6. `charts.ts`: `peopleCharts(): PersonChart[]`, casting with `castChart` from `src/astro` and caching per person by a key of their birth; the cache is dropped for a person whose birth changes. `slot` is the index in `people()`.
7. Saving is debounced as scaffolded; every mutation goes through the store. Nothing here reads a clock except `dayNumber()`/`noonMs()`; the pure functions take `today`.
8. The journal's reward: `withJournal(save, today)` → once per day: +`XP.journal`, the streak extended as for any activity, `stats.journalNights` + 1, `journalDay = today`; a second call the same day changes nothing and reports 0 XP. Wrapper `recordJournal(today)` → `{ xp, streak }`, and `journalNights()`. The pages themselves are not yours: T37 owns `src/meta/journal.ts` and `journalStore.ts` in this wave; leave those two files alone and do not re-export them.

## Tests
Port and adapt the sibling's `schema`, `progress`, `save` and `index` tests: normalization of every field (including a hostile save with wrong types, extra people, a 40-character name, a 31 February birth); people add/edit/delete and exactly which memory keys go; lesson, Checkpoint, abandoned and stargazing summaries; the streak across days and gaps; the small thing's life (open, kept, skipped, expired, replaced); Tonight twice in a day; `resetProgress`; the charts cache invalidating on a birth edit.

## Acceptance criteria
- [x] `SaveData` matches the design field for field
- [x] Every wrapper listed is exported from `src/meta/index.ts`
- [x] A corrupt save never throws and never loses the people list unless that list itself is corrupt
- [x] Settings screens still build (the scaffold's settings overlay compiles against the new settings shape)
- [x] build, test, lint pass; committed

## Out of scope
Unlock rules (T30: they need the lesson list from the question maker). Dev saves (T34). Screens.

## Contracts touched
Reads `src/sim/types.ts`, `src/astro` (`castChart`).

## Contract changes
Edits outside `src/meta/**` and the two `src/ui` settings files, each the smallest that keeps the app building on the new save shape:

- `src/scenes/SettingsOverlay.ts`: slider ids `musicVolume`/`sfxVolume` → `music`/`sfx`; the STICK row is gone and a CLOCK row (12 H / 24 H, `settings.clock24`) takes its place; RESET PROGRESS now calls `resetProgress()` instead of `resetSave()`, which would have deleted the people too.
- `src/main.ts`: dropped `setInputSettingsProvider(getSettings)`. The settings no longer carry the stick fields; `src/input` falls back to its own defaults.
- `src/scenes/GameScene.ts`: `peopleCharts()` is now empty until a player exists, so a reading falls back to `fixturePeople()` when it is (marked `STUB (T32)`).
- `src/ui/debugSaves.ts` and `src/ui/ui.test.ts`: `progress.highScore` / `stats.runs` → `xp` / `stats.readings`.
- `src/meta/index.ts` no longer exports `STICK_RADIUS_SCALE_MIN/MAX`, and `Settings`, `Progress` and `SaveStats` have the design's fields in place of the scaffold's. `recordRun(score)` and `RunResult` are kept as a `STUB (T30)` so `GameScene` and `ResultsOverlay` build unchanged: it now saves nothing and its `best` lasts for the session.
- `peopleCharts()` moved from `charts.ts` to `index.ts` (same name, same import path for everyone else); `charts.ts` exports the pure `castPeople(people)`.

Additions to `src/meta` beyond the ticket's list: `PLAYER_ID`, `NEVER`, `cleanName`, `normalizeBirth`, `normalizeMemory`, `birthKey`, `isPersonKind`, the types `Streak`, `Small`, `SmallState`, `NewPerson`, `LessonResult`, `DayResult`, and the pure functions `hasRoom`, `streakOn`, `daysAwayOn`, `withSeen`, `withProgressReset`.

## Notes
Calls made with nobody to ask:

- **"Never" is -1** (`NEVER`) for `streak.day`, `tonight.day` and `journalDay`, not 0, because `?day=0` is a legal day.
- **Return shapes.** `withTonight` and `withJournal` return `{ save, result: DayResult }` with `DayResult = { xp, rankBefore, rankAfter, streak, streakExtended }`; `LessonResult` is that plus `firstPass`. `withCheckIn` returns `{ save, xp }`. Ranks are indices into `RANKS`. `addPerson` returns the id or -1; `updatePerson` and `deletePerson` return whether anything changed; `checkInSmall` returns the XP; `resetProgress()` returns a promise like `resetSave()`.
- **`withPersonEdited` returns the same save object** when the patch is invalid or the id unknown. The form (T29) can validate first with `cleanName` and `normalizeBirth`, which are what the store uses.
- **A birth "changed" means its chart would**: date, minute (including to or from unknown), latitude, longitude, zone or fixed offset. A new label for the same place is not a change.
- **Un-passing a branch** on a birth edit removes that `p<id>.` branch from `finished`, `passed` and `best`, the same as a delete: with the old items gone, a Checkpoint left open would ask things no teach card had shown. The player's own birth edit clears every `c.` and `s.` item, as the ticket says, and leaves all progress alone (there is no `p0.` branch). Other people's branches stay passed although their synastry items are gone. T30 may want to un-pass every `p<P>.2` there.
- **A closed Checkpoint** (third miss) is `completed`, so it counts for the streak and the stats and keeps its best right-count, but is not passed. Tonight's review counts for the streak and the stats and marks nothing.
- **The small thing** can be checked in from the day after it was given (`openSmall` is null on the day itself), for `TONIGHT.smallExpiryDays` days. `expired` is only written if `withCheckIn` is called on one past that; otherwise the next night's simply replaces it. `withTonight` with an empty `smallId` sets no small thing.
- **A clock that goes backwards** neither extends nor resets the streak.
- **Names** are filtered to letters (any script), digits, spaces, `'` and `-`, spaces collapsed, cut to `NAME_MAX`. A person whose name comes out empty is dropped. An unknown `kind` becomes `friend` rather than costing the person.
- **Zones.** A birth whose `place.tz` this device's `Intl` does not know is dropped on load, because no chart could be cast for it. With `tz` null, `offsetMin` must be within -720..840.
- **`resetProgress`** keeps `seen.onboarded` (the player is kept, so onboarding should not run again) and drops the other flags.
- **`peopleCharts()` returns the same array** until the people change: callers must not mutate it. It is `[]` before there is a player.
- **`getMemory()`** is a deep copy; `recordLesson` normalizes what comes back, so a malformed entry never reaches storage.

Verified: build, lint, 410 unit tests, the e2e smoke (8 tests, iphone and pixel), and the settings overlay by screenshot (the CLOCK row toggles, RESET PROGRESS keeps the settings).

Not verified: `loadSave()` against real `localStorage` in a browser with a saved cast (no screen writes people yet; the store path is covered by `save.test.ts` over the in-memory adapter). `castChart` is still T01's stub, so the charts cache was only tested against it.

Follow-ups:
- T30 (or T27): `GameScene` should pass `memory: getMemory()` to `createGame` and call `recordLesson(summarize(w, completed), w.memory, today())` in place of `recordRun`; then delete `recordRun` and `RunResult`. Nothing calls `recordLesson` yet, so no reading is saved.
- T30 owns the unlock rules and the final settings screen; the reset dialog still says "All scores and progress will be erased."
- T32: once onboarding guarantees a player, remove the `fixturePeople()` fallback in `GameScene`.
- T34: `debugSave('all')` needs people, passed units and a memory; the scaffold's stick code in `src/input` now has no setting behind it.
- `docs/tech-stack.md` → "Rules of the road" still names `recordRun` as the save call.
