# T21 — The card view: text, options, taps
Status: todo
Wave: 2 · Depends on: T11 · Blocks: T27, T34

## Goal
What a reading looks like: the teach card with its three parts, the question with its options, the feedback state, and the hit-testing that turns a tap or a key into a choice.

## Owns
- `src/game/cardview/**`

Everything else is read-only.

## Read first
- `docs/art-direction.md` → "Sprite sizes" (card, option), the reading layout, Motion and juice (the `cardShown` row), UI (tall screens)
- `docs/design.md` → "The run: a reading", "Controls"
- `tickets/WAVE2-NOTES.md`: how wave 1's APIs landed
- `src/ui/reading.ts`, `src/ui/option.ts` (T11), `src/sim/types.ts` (`Card`, `CardState`)
- `../book-smart-blackjack/src/game/controls/index.ts` for `choiceAt` / `choiceForKey` in a sibling

## Requirements
1. `layout.ts`, pure: `cardLayout(w, height)` → the rects for the card, each option, and CONTINUE, for the current card and phase and for buffer heights 400..520 (extra height goes between the wheel and the card and below the options, as the art direction says). A teach card uses the full card area and a single CONTINUE row; a question shows the title, the optional large sprite (glyph at 3×), the ask, and 2–4 option rows; feedback keeps the options, marks them, shows the `why` in the card under the ask, and CONTINUE replaces nothing: it sits over the bottom option row only if there are 4 options and the screen is 400 tall, otherwise below them.
2. Layers: the card at z 60 and the options at z 65. Teach: `drawReading` with the three labelled parts (a facts card with no affirmation shows two). Ask: title in `PLUM.base` capitals, ask text, options through `drawOption` with states `idle`/`pressed`; number hints `1`–`4` at the left of each option only when a keyboard has been used. Feedback: the right option `right`, the picked wrong one `wrong`, the others `dim`.
3. Motion: on `cardShown` the card slides up 6 px and fades in over 0.15 s; options appear 0.05 s apart. All presentation state in a `WeakMap<World, …>`.
4. `choiceAt(w, x, y)` → the `Choice` for a tap at buffer coordinates given the current phase (options in `ask`; anywhere on the card or CONTINUE → `next` in `teach` and `feedback`), or null. `choiceForKey(w, code)`: `Digit1`–`Digit4` and `Numpad1`–`4` → options; `Space`/`Enter` → `next`, or the highlighted option in `ask` if arrows have moved a highlight; `ArrowUp`/`ArrowDown` move the highlight (return null). Min tap target 44 CSS px: option rows are 30 buffer px, which is enough at every supported scale; assert it in a test for the smallest scale `engine/display.ts` allows.
5. Text always fits: a test lays out the longest legal card (limits from `src/content/limits.ts`, 4 two-line options) at 400 px and asserts nothing overlaps or leaves the buffer.

## Tests
Layout for teach, ask with 2/3/4 options, and feedback at heights 400, 460, 520; `choiceAt` for every region in every phase, including dead zones; `choiceForKey` including the highlight; the longest legal card fits.

## Acceptance criteria
- [ ] You looked at a teach card, a 4-option question, a glyph question and both feedback states at 400 and 520 tall (rule 12)
- [ ] `choiceAt` and `choiceForKey` drive a whole reading in the browser by touch and by keys
- [ ] build, test, lint pass; committed

## Out of scope
The state machine (T19). Vesper's bubble (T26). Sparkles and candles (T28).

## Contracts touched
Reads `world.card`. Listens to `cardShown`, `cardGraded`, `cardOver`.

## Contract changes
*(Filled in by the implementer.)*

## Notes
*(Filled in by the implementer.)*
