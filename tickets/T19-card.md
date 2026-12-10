# T19 — The card on screen: its state machine
Status: done
Wave: 2 · Depends on: T00 · Blocks: T27

## Goal
`world.card`: the one card on screen and its phases: a teach card waiting for CONTINUE, a question waiting for an option, feedback, and the gap before the next.

## Owns
- `src/game/card/**`

Everything else is read-only.

## Read first
- `docs/design.md` → "The run: a reading" (card phases and their locks)
- `docs/tech-stack.md` → "World", the `game/card` row, "How a card flows between them"
- `src/content/timing.ts`, `src/sim/types.ts` (`CardState`, `Card`, `Choice`)
- `../spotter-school/src/game/shot/index.ts` for how a sibling wrote a question state machine as a module

## Requirements
1. `showCard(w, card)`: sets `world.card` to the card in `teach` or `ask` with `t = 0`, emits `cardShown { kind, id }` and `sfx page`. Calling it while a card is up replaces it without emitting `cardOver`. `clearCard(w)` → `idle`, no events.
2. The system (`cardModule.systems`, after the director): advances `t`; in `teach`, a `next` after `TIMING.teachLock` → `cardOver`, `idle`; in `ask`, `optN` with N < options.length after `TIMING.askLock` → set `picked`, `right`, emit `cardGraded { item, right, picked, correct }`, go to `feedback`; in `feedback`, `next` after `TIMING.feedbackLock` → `cardOver`, `idle`. Any other choice is ignored, including an out-of-range option and anything during a lock or while `world.phase` is `over`.
3. Sounds and haptics on grading: right → `sfx chime` (or `chime_hi` with `pitch` rising 3% per step when `world.lesson.streak` ≥ 3 before this answer) and a light haptic; wrong → `sfx hm`. Nothing else: no shake, no hitstop.
4. Per-world state only (`world.card`); no module-level variables.

## Tests
Through `createHeadlessGame()` with a tiny test director that shows cards: each transition; each lock (a choice one tick too early is ignored, one tick later is taken); out-of-range options; replacing a card; the events and their payloads in order; nothing happens when the phase is `over`; determinism.

## Acceptance criteria
- [x] `showCard` and `clearCard` are exported and the module is the one already listed in `modules.ts`
- [x] Every transition and lock is tested
- [x] build, test, lint pass; committed

## Out of scope
Which card comes next, memory, XP, misses (T27). Drawing (T21).

## Contracts touched
Writes `world.card`. Emits `cardShown`, `cardGraded`, `cardOver`, `sfx`, `haptic`.

## Contract changes
None. `showCard`, `clearCard` and `cardModule` keep the stub's signatures. Added exports from `src/game/card`: `runPitch(streak)`, `RUN_AT`, `RUN_PITCH_STEP`, `RUN_PITCH_STEPS`.

## Notes
- **Ticks and locks.** The system adds `dt` to `t` before it looks at the press, so a card shown by the director (which runs first) has `t = dt` at the end of that same tick. A lock of 0.4 s is passed on the 24th tick counting the one the card was shown in; 0.25 s on the 15th; 0.5 s on the 30th (feedback: counting from the tick after the answer). A 1e-9 tolerance keeps float drift from adding a tick.
- **`t` runs in `idle` and when the phase is `over` too**: it is "seconds in this phase" for whoever draws. Presses are ignored when `world.phase` is not `play`; `showCard` itself does not check the phase (the director owns that).
- **Order on an answer:** state is set to `feedback` (`picked`, `right`, `t = 0`), then `cardGraded`, then `sfx` (`chime` / `chime_hi` / `hm`), then `haptic light` for a right answer. So a director's own sound for a miss (`candle`, `close_book`) is emitted before `hm`. The streak is read before `cardGraded`, because the director moves it inside that event.
- **`chime_hi` pitch** is `1 + 0.03 * (streak - 3)`: 1.00 on the 4th in a row, 1.03 on the 5th. The ticket gives no ceiling; I capped it at 10 steps (1.30) so a long Stargazing run does not turn shrill. The three numbers live in `src/game/card/index.ts` rather than `src/content/`, which this ticket does not own: move them to `content/timing.ts` or an audio table if someone wants them with the other tunables.
- **`showCard` emits `sfx page` after `cardShown`.** Not heard: nothing here was listened to.
- **No highlight or focus state** was added to `CardState` (the stub's header suggested it might be needed): the ticket does not ask for it and T21 can read `picked`, `right`, `card.correct` and `t`.
- **Tests** are in `src/game/card/card.test.ts`. They build the game with `createGame({ modules: [testDirector, cardModule] })` rather than `createHeadlessGame()`, because the headless game always includes the real (for now stub) director, which shows its own cards whenever the card is idle. One last test runs through `createHeadlessGame()` with whatever director is there, and is written to survive T27 (it accepts a teach card first).
- Not verified: anything by ear or by eye (no drawing in this ticket). `npm run e2e` was not run.
