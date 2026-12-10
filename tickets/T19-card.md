# T19 — The card on screen: its state machine
Status: todo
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
- [ ] `showCard` and `clearCard` are exported and the module is the one already listed in `modules.ts`
- [ ] Every transition and lock is tested
- [ ] build, test, lint pass; committed

## Out of scope
Which card comes next, memory, XP, misses (T27). Drawing (T21).

## Contracts touched
Writes `world.card`. Emits `cardShown`, `cardGraded`, `cardOver`, `sfx`, `haptic`.

## Contract changes
*(Filled in by the implementer.)*

## Notes
*(Filled in by the implementer.)*
