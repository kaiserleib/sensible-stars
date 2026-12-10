# T05 — Save data: people, memory, progress, streak, the small thing
Status: todo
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
- [ ] `SaveData` matches the design field for field
- [ ] Every wrapper listed is exported from `src/meta/index.ts`
- [ ] A corrupt save never throws and never loses the people list unless that list itself is corrupt
- [ ] Settings screens still build (the scaffold's settings overlay compiles against the new settings shape)
- [ ] build, test, lint pass; committed

## Out of scope
Unlock rules (T30: they need the lesson list from the question maker). Dev saves (T34). Screens.

## Contracts touched
Reads `src/sim/types.ts`, `src/astro` (`castChart`).

## Contract changes
*(Filled in by the implementer.)*

## Notes
*(Filled in by the implementer.)*
