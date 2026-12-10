# T27 — The director: lessons, Checkpoints, review, Stargazing
Status: todo
Wave: 3 · Depends on: T04, T18, T19 · Blocks: T34

## Goal
The module that runs a reading: which card comes next, what an answer does to memory, XP and misses, what Vesper says, and when it ends. It is the rules of the app.

## Owns
- `src/game/lesson/**`

Everything else is read-only.

## Read first
- `docs/design.md` → "Spaced repetition", "The run: a reading" (all of it), "Scoring", "Losing", "Vesper" (which set when)
- `docs/tech-stack.md` → "World", "How a card flows between them", the `game/lesson` row
- `tickets/WAVE3-NOTES.md`: how the earlier waves' APIs landed
- `src/game/srs`, `src/game/quiz`, `src/game/card` (their index exports), `src/content/srs.ts`, `xp.ts`, `timing.ts`, `vesper.ts`
- `../spotter-school/src/game/lesson/index.ts` and its test: port the structure (start, grade, requeue, silent help, cash out, summarize)

## Requirements
1. `startRun(w, skip = 0)`: resets `world.lesson`, `world.run` (`lives` = `spec.strikes`), emits `runStarted { time: skip }`, `lessonProgress`, a `vesperSays` from `lessonStart` / `checkpointStart` / `stargazing` (none for Tonight's review), and requests the `reading` song. With `skip > 0` it plays that many questions answered right, instantly and silently (same rng path), for the dev jump.
2. Choosing the next card, exactly as "How a lesson orders its cards": teach while fewer than `SRS.pendingMax` groups are pending and one is left (skipping groups whose items are all at strength ≥ 1; a group whose teach card is null is skipped); else a requeued miss that has come due; else an item from the oldest pending group (weighted draw within the group), which stops it pending; else `drawItem` from the pool, or from `review` with chance `SRS.reviewChance` when `review` is non-empty, or always from `review` when the pool has fewer than `LESSON.minPool` items. Never the same item twice in a row. An item whose ask card is null is skipped and never drawn again this reading.
3. On `cardShown` for a teach card: `applyTeach` for each covered item, `itemGraded` for each change. On `cardGraded`: `applyGrade`, record the move, `itemGraded`; right → streak + 1, XP `xpForRight(streak)`, `scoreChanged`, a `vesperSays` from `right` or `rightStreak` (4th in a row and later) on about one answer in three (always on the first right answer of a reading); wrong → streak 0, requeue the item, a `vesperSays` from `wrong` followed by nothing else (the card shows the `why`), and in a reading with strikes (unless `world.god`): `lives` − 1, `lifeLost`. `lessonProgress` after every answer.
4. Silent help: in a Checkpoint, when misses reach `SRS.helpAfterMisses`, the next `SRS.helpQuestions` draws pass `help`.
5. Ending. Lesson: after `spec.questions` answers. Checkpoint: the same, or on the last miss: `closed = true`, `bookClosed`, `vesperSays` from `closeBook` (mood `sleepy`), then after `TIMING.closePause` `runOver { victory: false }`. Tonight's review: an item answered right joins `cleared` and leaves the pool; it ends when the pool is empty or after `spec.questions` answers. Stargazing: only on the last miss. A normal end waits `TIMING.endPause` after the last `cardOver`, sets `phase = 'over'` and emits `runOver { victory: true }`.
6. `summarize(w, completed)` → `LessonSummary`: `passed` (a completed lesson; a Checkpoint not closed; Tonight and Stargazing when completed), XP with bonuses (`lesson`, `checkpoint`, `flawless` per `XP`; none for Tonight's review or Stargazing, whose bonus the Tonight scene pays), `moved`. The bonuses are added to `run.score` at the end, before `runOver`, with a `scoreChanged`.
7. Everything through `world.rng`. Per-world state in a `WeakMap` or on `world.lesson`. `world.run.time` advances only while a card is up.

## Tests
Port and adapt the sibling's director tests, driving the real `game/card` module with choices: a lesson teaches before it asks and never has more than 2 groups pending; a group already known is skipped; a miss returns 3–6 cards later; no item twice in a row; the review chance from unit 2 and the small-pool rule; XP for streaks and each bonus; a Checkpoint closing on the 3rd miss with the events in order, and not closing under `god`; silent help raising the share of strong items after 2 misses (statistically, over many seeds); Tonight's review clearing and its cap; Stargazing ending only on the 3rd miss; `summarize` for completed, closed and abandoned readings; the `skip` jump; same seed → same event log.

## Acceptance criteria
- [ ] Every kind of reading runs start to finish headlessly with `quizBot` at each skill
- [ ] A fresh player's first lesson shows a teach card first, and each taught item is asked before the lesson ends when there are questions left
- [ ] No reading can deadlock: a pool that runs out of askable items ends the reading cleanly (tested)
- [ ] build, test, lint pass; committed

## Out of scope
Saving the result (GameScene and T30 call `recordLesson`). Drawing anything.

## Contracts touched
Writes `world.lesson`, `world.memory`, `world.run`, `world.phase`. Emits `runStarted`, `scoreChanged`, `lifeLost`, `runOver`, `itemGraded`, `lessonProgress`, `vesperSays`, `bookClosed`, `songRequested`.

## Contract changes
*(Filled in by the implementer.)*

## Notes
*(Filled in by the implementer.)*
