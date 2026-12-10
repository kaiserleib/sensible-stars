# T11 — Widgets: the three-part card, options, scrolling lists
Status: todo
Wave: 1 · Depends on: T00 · Blocks: T21, T31, T33

## Goal
Three drawing-and-hit-testing widgets every reading screen shares: the paper card with its three labelled parts, the option row, and a scrolling list.

## Owns
- `src/ui/reading.ts`, `src/ui/option.ts`, `src/ui/scroll.ts` and their tests
- `tools/sections/cards.ts`

Everything else is read-only.

## Read first
- `docs/art-direction.md` → "Sprite sizes" (card and option), Typography, UI, the reading layout
- `docs/design.md` → "Readings: the three-part card" (the limits)
- `src/gfx/wrap.ts`, `src/content/limits.ts`, `src/gfx/renderer.ts`, `src/ui/menu.ts` (hit testing conventions)

## Requirements
1. `src/ui/reading.ts`. `layoutReading(parts, width) → ReadingLayout` (pure: wraps each part with `wrapText`, returns rows and the total height) and `drawReading(r, x, y, layout, opts?)`. `parts` is `{ title?, sprite?, body, affirmation?, smallThing?, labels? }`; empty parts are left out. The paper look from the art direction: `PAPER.light` body, 1 px `PAPER.dark` edge, each part with a 2 px `PLUM.base` band at its left and its label in the `small` font (`TRADITION SAYS`, `SAY IT`, `THE SMALL THING`; overridable), text in `NIGHT.dark` without a shadow, line height 10. `opts.reveal` (0..1) fades the parts in one after another for a teach card. A reading at the design's maximum lengths fits in 236 px of height.
2. Also `drawPaper(r, x, y, w, h)` (the bare card) and `drawTextBlock(r, text, x, y, width, opts)` (wrapped text with color, align, max lines, returning the height used), for screens that need paper without the three parts.
3. `src/ui/option.ts`. `drawOption(r, rect, text, state)` with `state` one of `idle`, `pressed`, `right`, `wrong`, `dim`, `locked`: two wrapped lines at most, vertically centred, the looks from the art direction (right is gold, wrong is dusk, never red); an optional leading sprite. `optionRects(count, top, opts?)` → the 216×30 rects with 3 px gaps the reading layout gives.
4. `src/ui/scroll.ts`. A `ScrollList` class for rows of fixed or given heights inside a viewport rect: drag to scroll with a little momentum and rubber-band at the ends, wheel and arrow keys, `rowAt(x, y)` that distinguishes a tap from a drag (a pointer that moved more than 6 px is a drag), a 2 px scroll thumb, and clipping through `r.ctx` save/clip/restore. It draws nothing itself beyond the thumb: the caller gets visible row indexes and rects.
5. A gallery section: a full three-part reading at maximum lengths, a facts card with a large glyph, every option state, and a scroll list of 40 rows you can drag.

## Tests
`layoutReading`: row counts and heights for known strings, empty parts omitted, the maximum-length reading within 236 px. `optionRects` geometry for 2, 3 and 4 options. `ScrollList`: clamping, momentum decay to rest, tap versus drag, `rowAt` with a scroll offset, keyboard and wheel.

## Acceptance criteria
- [ ] The three widgets are exported with the names above and have gallery entries you looked at (rule 12)
- [ ] Text never overflows a card or an option at the limits in `src/content/limits.ts`
- [ ] build, test, lint pass; committed

## Out of scope
Using them in a reading (T21) or a screen (T31, T33). Text fields and steppers (T12).

## Contracts touched
None.

## Contract changes
*(Filled in by the implementer.)*

## Notes
*(Filled in by the implementer.)*
