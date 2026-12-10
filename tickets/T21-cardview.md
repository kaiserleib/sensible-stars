# T21 — The card view: text, options, taps
Status: done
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
- [x] You looked at a teach card, a 4-option question, a glyph question and both feedback states at 400 and 520 tall (rule 12): in the gallery section "Card view (T21)". In the app only questions and feedback were seen, because the stub director shows no teach cards
- [x] `choiceAt` and `choiceForKey` drive a whole reading in the browser by touch and by keys: `?lesson=u1.1` to the results screen four times (touch and keys, 400 and 519/520 tall), with every third answer wrong; keys used digits, arrows then Enter, and Space
- [x] build, test, lint pass; committed (`E2E_PORT=5171 npm run e2e` passes too, after the helper change below)

## Out of scope
The state machine (T19). Vesper's bubble (T26). Sparkles and candles (T28).

## Contracts touched
Reads `world.card`. Listens to `cardShown`, `cardGraded`, `cardOver`.

## Contract changes
- `src/game/cardview` keeps every export the stub had, with the same signatures (`optionY(i)` and the `CARD_*` / `OPTIONS_Y` constants are still the 400 px playfield numbers). Added: `cardLayout(w, height, frame?)`, `layoutCard(card, phase, picked, height, frame?)`, `defaultFrame(height)`, `viewLayout(w)` (the layout in use, buffer px: the one to ask where an option is), `highlighted(w)`, `CONTINUE_LABEL`, `OPTION_HIT_H`, `HIT_ABOVE`, `HIT_BELOW`, the motion constants, and the types `CardLayout`, `AskLayout`, `Frame`, `Rect`.
- **Behavior change, on purpose:** in a teach card or feedback only the card and CONTINUE mean `next` (the stub took a tap anywhere below the HUD). In feedback the option rows do nothing.
- **Behavior change, on purpose:** the 3 px gap between two rows belongs to the nearest row (1 px above a row, 2 px below). `tests/wave0.test.ts` expected a gap to be dead: that line now expects `opt0`, and one more checks the 2 px above the first row.
- `e2e/helpers.ts` → `tapNext` tapped option row 0 to leave feedback. It now taps the card at playfield (120, 180).
- New file `tools/sections/cardview.ts` (the gallery section).

## Notes
Calls made with the user away:

- **Tall buffers.** `layoutCard` works in buffer px inside a frame: `top` (where the playfield starts) and `bottom` (the lowest px it may use). By default the frame is a centred playfield with everything under it free, and the height under the playfield is spent like this: the first 33 px become a fifth row, so CONTINUE has a row of its own under four options (buffers of 466 px and up); the rest is split between the gap under the wheel and the space under the last row. The split depends on the buffer alone, so the card never moves between cards or between a question and its feedback. A teach card grows into the fifth row.
- **But the HUD still claims that space.** `hudLayout().bottomBand` says the space under the playfield is a solid strip, and the stub HUD paints it at z 100, over the options. So the module passes a frame that ends at `pfBottom` while `bottomBand` is true. With today's HUD that means every buffer of 440 px or more (every phone) gets the 400 px layout inside the centred playfield, and only 401 to 439 px spreads. **When T28 (or T34) stops painting a bottom band in a reading, or reports `bottomBand: false`, the spread layout switches itself on**; nothing here needs changing. This is the art direction and the scaffold's bands disagreeing; I did not work around it further.
- **CONTINUE over an option.** The ticket puts CONTINUE over the bottom row when there are four options and no fifth row. That hides the answer whenever the answer or the pick is the bottom row, so it sits over the lowest row that is neither (the bottom row otherwise). It can therefore land on row 3 or row 2, between two marked rows; it looks a little odd and hides nothing that matters. Because of the point above, this is what phones show until the bottom band goes.
- **CONTINUE appears when it starts working** (`TIMING.teachLock`, `TIMING.feedbackLock`), so all four marks are visible for the first half second of feedback and nothing is drawn that ignores a tap.
- **Tap targets: the ticket's claim is wrong.** 30 px is not 44 CSS px at every scale. `engine/display.ts` has no minimum scale; it takes an integer scale down to 85% of the best fit, and a 360 CSS px wide phone at 3× gets scale 4, where a row is 40 CSS px. Giving the gaps to the rows makes the target 33 px, which is exactly 44 there (the test asserts it for 360×640 and 390×844 at 1×, 2×, 3×). The visible row is still 40 CSS px on that phone, and anything narrower than 360 is under 44 either way.
- **No verdict line in feedback.** The stub's "YES." / "NOT QUITE." are gone: the marks and Vesper (T26) say it. The `why` sits under a 1 px `PAPER.base` rule and fades in.
- **Wrong pick:** it drops 1 px at once and goes from its idle color to `wrong` after 0.15 s (two steps, not a 0.3 s blend, to stay on the palette). Fades step in quarters for the same reason.
- **The arrow highlight** uses the `pressed` look (the palette's "selected option's body") without its 1 px drop. A new card or a graded answer clears it.
- **Number hints** show once any card key has been used in this reading; the flag is per world (the ticket asks for all state in the `WeakMap`), so a keyboard player sees them from the first key press of each reading, not from the start.
- **Sprites on a card.** Ids starting `gl_` or `gp_` are tinted `PLUM.dark` on paper; anything else keeps its colors. A question's sprite is scaled to fit 27 px (a 9 px glyph at 3×, an 11 px icon at 2×, a 24 px constellation at 1×); a teach card's header sprite to 18 px.
- **Teach labels** are T11's defaults (`TRADITION SAYS`, `SAY IT`, `THE SMALL THING`) for every teach card, facts cards included. If composed facts cards want a different first label, T18 or T27 needs a way to say so on `Card`.
- The layout imports from `src/ui/index.ts`, which works under Vitest.

Follow-ups:
- **T28:** see the bottom band above. Sparkles "rise from the option": use `viewLayout(w)?.options[i]` (buffer px), not `optionY(i)`, or they will be off once the layout spreads.
- **T34 / T36:** `__game.point` and `e2e/helpers.ts` → `optionPoint` assume the 400 px playfield numbers. They are right while the bands hold the layout in the playfield (and within a row's height from 401 to 439 px); once it spreads, point them at `viewLayout`.
- **T26:** the card's top edge is at playfield y 116 or lower at every height, so a bubble ending at y 108 clears it.

Not verified: a teach card inside the running app (gallery only); the spread layout inside the running app (gallery and tests only, since the HUD's band keeps it off); sound; a real phone.
