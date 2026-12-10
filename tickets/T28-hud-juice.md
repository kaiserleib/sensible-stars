# T28 — HUD and juice
Status: todo
Wave: 2 · Depends on: T06, T08 · Blocks: T34

## Goal
The top row of a reading (progress, candles, pause) and the small rewards: sparkles on a right answer, a candle going out on a miss that counts, the dim when the book closes.

## Owns
- `src/game/hud/**`, `src/game/juice/**`
- `src/gfx/fx/**` only to remove or quieten scaffold effects this app never uses

Everything else is read-only.

## Read first
- `docs/art-direction.md` → UI (the HUD row), Motion and juice (the table is the spec), Rules 6 and 7
- `docs/design.md` → "The run: a reading" (kinds of reading and their misses)
- `tickets/WAVE2-NOTES.md`: how wave 1's APIs landed
- `src/game/hud/` as stubbed; `../book-smart-blackjack/src/game/hud/` and `juice/`

## Requirements
1. HUD at z 100, 16 px tall: the progress bar (120 px, `TEAL.base` on `NIGHT.dark`, filled `done / total` from `lessonProgress`, easing over 0.2 s; for an endless reading it shows the count of right answers as a number instead); candles in the middle only when `world.lesson.spec.strikes > 0`: one `icon_candle` per miss left and `icon_candle_out` for each used; the pause button at the right (`icon_pause`, hit area 44 CSS px), emitting `pauseRequested`. Keep `hudLayout()` and `hudPauseHit(x, y)`.
2. The lesson title in the `small` font under the bar for the first 2 s of a reading, then fades.
3. Juice, each exactly as the art direction's table: right → five `fx_glint` rise from the picked option's rect (ask `game/cardview` for it through its index if it exports the layout; otherwise from the tap position remembered by listening to `cardGraded` and reading the layout function) and fade in 0.6 s; wrong in a reading with strikes → the next candle goes out with a wisp of 4 px smoke, `sfx candle`; `bookClosed` → a `NIGHT.outline` dim to 50% over 0.8 s at z 90 and `sfx close_book`; `scoreChanged` → a small "+12" in `GOLD.light` rising 10 px from near the progress bar.
4. No shake, no hitstop, no flash anywhere: make sure the scaffold's fx system no longer reacts to anything this app emits in those ways, and that `shake` and `hitstop` have no emitters.
5. All randomness from a presentation rng (`createRng(seed + '#fx')`).

## Tests
HUD layout at 400 and 520; progress from events; candles for 3, 2, 1, 0 misses left and none in a lesson; `hudPauseHit`. Juice through `createHeadlessGame()` by emitting events: particles spawn and expire, the dim reaches 50% and stops, nothing is spawned for a wrong answer in a lesson without strikes.

## Acceptance criteria
- [ ] You looked at a Checkpoint (`/?lesson=u1.cp&mute`) losing its candles and closing (rule 12)
- [ ] Nothing on screen is red and nothing shakes
- [ ] build, test, lint pass; committed

## Out of scope
Card drawing (T21). Vesper (T26). Results-screen effects (T30).

## Contracts touched
Listens to `lessonProgress`, `lifeLost`, `cardGraded`, `scoreChanged`, `bookClosed`, `runStarted`. Emits `pauseRequested`, `sfx`.

## Contract changes
*(Filled in by the implementer.)*

## Notes
*(Filled in by the implementer.)*
