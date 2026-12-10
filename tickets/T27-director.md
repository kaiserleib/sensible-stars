# T27 — The director: lessons, Checkpoints, review, Stargazing
Status: done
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
- [x] Every kind of reading runs start to finish headlessly with `quizBot` at each skill
- [x] A fresh player's first lesson shows a teach card first, and each taught item is asked before the lesson ends when there are questions left
- [x] No reading can deadlock: a pool that runs out of askable items ends the reading cleanly (tested)
- [x] build, test, lint pass; committed

## Out of scope
Saving the result (GameScene and T30 call `recordLesson`). Drawing anything.

## Contracts touched
Writes `world.lesson`, `world.memory`, `world.run`, `world.phase`. Emits `runStarted`, `scoreChanged`, `lifeLost`, `runOver`, `itemGraded`, `lessonProgress`, `vesperSays`, `bookClosed`, `songRequested`.

## Contract changes
No contract file changed (`sim/types.ts`, `sim/world.ts`, `engine/events.ts` are untouched) and no event was added. Outside `src/game/lesson/**`, three tests that had the stub's behaviour written into them were adjusted, each by the smallest change:
- `tests/wave0.test.ts` ("a question locks, grades, shows feedback and goes"): sends the teach cards on before the first question, logs question events only, and expects strength 2 (seen on its teach card, then right) where the stub left 1.
- `src/game/card/card.test.ts` ("with the game as shipped"): `if (first === 'teach')` became a `while`, since two groups are taught before the first question.
- `e2e/smoke.spec.ts` (title → course → reading): sends teach cards on until a question is up, and after the feedback waits for "one more card" instead of "a second question" (the card after the first answer is the next teach card).

Additive exports from `src/game/lesson`: `POPUP_X`, `POPUP_Y`, `PRAISE_CHANCE`, `STREAK_AT`, `SKIP_MAX`. `startRun(w, skip = 0)` and `summarize(w, completed)` keep their signatures.

Behaviour other tickets will notice (all inside the contract, but different from the stub):
- `summarize().xp` is `run.score` as it stands. The director adds the bonuses to the score itself just before `runOver` (one `scoreChanged` for their sum), so a summary taken in a `runOver` listener includes them and `bonuses` lists them; a summary taken earlier, or of an abandoned reading, has none. The stub added them on top inside `summarize`.
- `summarize(w, true).passed` is true for Stargazing even though it always ends `closed` with `runOver { victory: false }`: ending on the last miss is how it completes. Only a closed Checkpoint is "not passed".
- `lessonProgress` for Tonight's review is `{ done: cleared, total: items in the review }`, not questions answered: the review ends when everything is cleared, so that is what the bar should show. Every other kind is `{ done: asked, total: spec.questions }` (0 = endless).
- `startRun` resets `world.lesson`, `world.run` and `world.phase`, so calling it again on the same world restarts the reading. It does not clear a card left on screen (`world.card` is the card module's).
- `lesson.cards` counts cards really shown: questions skipped by `?t=` are in `asked` and not in `cards`.
- After the book closes the last question stays in `world.card` (in feedback, under the dim) through `runOver`; the director no longer calls `clearCard`.

## Notes
**What is in the folder.** `index.ts` (the director) and `lesson.test.ts` (46 tests, driving the real card module with choices, plus `runSim` with `quizBot` at each skill over every lesson of the fixture course, a branch, Tonight and Stargazing).

**Order of the next card**, as built: (1) the question a just-shown "untaught" teach card was for; (2) a teach card, while fewer than `SRS.pendingMax` groups are pending and one is left (no card, or nothing new on it: skipped); (3) a miss whose turn has come; (4) a weighted draw within the oldest pending group, which stops it pending; (5) a draw from what this reading taught and has not asked, when those items would otherwise run out of questions, or the pool is small; (6) `review` (always when the pool is under `LESSON.minPool`, else with chance `SRS.reviewChance`); (7) the pool.

**Calls made while the user was away:**
- *Tonight's cap.* The ticket says the review ends "after `spec.questions` answers"; WAVE3-NOTES says `questions` is the pool size and the director applies `TONIGHT.reviewMax`. With the first, one miss would end the evening with that item uncleared, against the design ("when each has been answered right once, or after 15 questions"). So Tonight ends when its pool is empty or after `TONIGHT.reviewMax` answers, and a pool longer than that is cut to its first fifteen.
- *The review pool is the due items* of `spec.review` at the start of the reading (the design's "due items from earlier units"; the spec lists all of them). If the pool is small and nothing is due, it falls back to review items the player has met, so a small lesson is not ten questions on two facts.
- *Review is mixed into Checkpoints too*, since `lessonSpec` gives them a `review` list. The design's sentence only names lessons. If Checkpoints should test their unit alone, the fix is for the director to ignore `review` when `kind === 'checkpoint'` (one line) or for `lessonSpec` to hand Checkpoints an empty list.
- *A miss waits its 3 to 6 cards.* While an item is queued to come back it is left out of ordinary draws, so it cannot return sooner by luck; if only queued misses are left, the next comes back early rather than end the reading. A teach card counts as a card. Two misses due on the same card come back one after the other, so a pile-up can make one a card or two late.
- *Never twice in a row* holds whenever anything else can be asked. With a single askable item left (the last uncleared item of a review, a one-item pool) it is asked again: the alternative is ending the reading.
- *"Each taught item is asked before the lesson ends when there are questions left"* is a guarantee only when no miss takes the slot: once the items a teach card introduced and nobody has asked are as many as the questions left, draws come from them. A lesson that teaches more items than it has questions (unit 3: sixteen items, ten questions) cannot ask them all; the rest stay SEEN and due.
- *An untaught new item gets its teach card first in every kind of reading* (WAVE3-NOTES: houses past the six cards), Checkpoints included, and is then the next question. On a fresh save a dev link to a Checkpoint or Stargazing therefore opens with teach cards.
- *Vesper.* Opening line: `lessonStart` / `checkpointStart` / `stargazing`, mood `calm`, none for Tonight. Right: `pleased`, always on the first right answer and then with chance 1/3; `rightStreak` from the 4th in a row. Wrong: one `wrong` line, mood `thinking`. The closing miss gets the `closeBook` line (mood `sleepy`) instead of a `wrong` line, not after one. She never repeats the last line of a set. `{name}` is filled with the branch's person (else the player), though none of these sets uses it today.
- *Silent help* is given once, when a Checkpoint's misses reach `SRS.helpAfterMisses`; it lasts `SRS.helpQuestions` questions however each is chosen (a returning miss uses one up).
- *`?t=N`* really plays N right answers through the same code with events off: memory, XP, `moved`, the streak and the rng end exactly where a player who got them right would be (a test compares the two). N is cut to leave one question, and to `SKIP_MAX` (500) in Stargazing.
- *Nothing to ask* (every item's question is null): the reading ends at once with `runOver { victory: true }` and no bonus. `summarize(w, true).passed` is still true for a lesson in that state, on purpose: a lesson nothing can be asked in should not block the course.
- *A world nobody called `startRun` on* still runs its reading (no `runStarted`, opening line or song). The stub did this, and the card, juice and wheelview tests rely on it.

**Looked at:** `/?mute&lesson=u1.1` on the dev server at 360×640: the teach card with Vesper's opening line, the second teach card, the first question and its feedback with her "Right you are." No console errors. `E2E_PORT=5177 npm run e2e`: 8 passed (after the smoke change above).

**Not verified:** nothing on a real phone; no sound was listened to (the director emits no sfx itself); long-run balance (how often a Checkpoint closes for each skill) is T34's.

**For later tickets:**
- T30 / GameScene: take the summary inside the `runOver` listener (`summarize(w, true)`), where the bonuses are already in `xp`; for a reading left from the pause menu, `summarize(w, false)`. `runOver.victory` is false for a closed Checkpoint *and* for every Stargazing ending. Pass the saved memory in (`memory: getMemory()`): until then every reading starts from a new player's memory and teaches everything again.
- T33: pay `XP.tonight` yourself; the review's summary has no bonus.
- T34: `tests/sim/smoke.test.ts` still passes but its header calls the director a stub; its `?t=` test's `cards === 1` now holds because skipped cards are not counted. The balance run should check how often silent help and the review mix decide a Checkpoint.
