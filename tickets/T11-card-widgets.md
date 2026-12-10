# T11 — Widgets: the three-part card, options, scrolling lists
Status: done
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
- [x] The three widgets are exported with the names above and have gallery entries you looked at (rule 12)
- [x] Text never overflows a card or an option at the limits in `src/content/limits.ts`
- [x] build, test, lint pass; committed

## Out of scope
Using them in a reading (T21) or a screen (T31, T33). Text fields and steppers (T12).

## Contracts touched
None.

## Contract changes
- `src/ui/index.ts` (not in Owns; additive): three export blocks at the end of the file for `./reading`, `./option` and `./scroll`, so that `src/game` and `src/scenes` can import the widgets through the folder's index as the rules of the road require. T10 and T12 may append to the same file: keep every block when merging.
- No change to any contract file. There was no wave-0 stub for these three files, so no existing signature changed and `tests/wave0.test.ts` is untouched.

## Notes
What landed, where it goes beyond or reads the brief a particular way:

- **`layoutReading(parts, width = 216)`** returns `{ width, height, textX, textW, titleRows, titleX, titleY, sprite, blocks }`; a block is `{ part, label, y, textY, h, rows }`, all measured from the card's top-left. Text starts 8 px in and wraps at `width - 12`, which is the 204 px the limits are measured at (a test pins this to `LIMITS`). A maximum reading (title, 4 + 2 + 3 lines) is 145 px tall; the longest teach card (6-line body, 3-line small thing, a 3x glyph) is 152 px. Both are well inside 236.
- **Labels.** `labels: { body: '' }` drops that part's label row and keeps its band; a facts card uses this. Any other string replaces the label.
- **`sprite`** is an id or `{ id, scale?, tint?, frame?, size? }`. Layout never touches a canvas, so it takes the sprite's unscaled cell as `size` (default 9, the glyph size) instead of looking it up: pass `size` for anything that is not 9 px. Glyphs are white line art and the renderer has no tint, so `drawCardSprite(r, id, cx, cy, scale?, tint?, frame?)` in `reading.ts` tints through a small cached canvas. If T06 adds tinting to the art kit, this can call it instead.
- **`opts.reveal`** fades the header first and then each part, with alpha stepped in quarters so a fade does not put a long run of off-palette blends on screen. `opts.height` draws the paper taller than the content (a teach card's fixed slot); `opts.paper: false` skips the paper.
- **`drawTextBlock`** defaults to paper text (`NIGHT.dark`, no shadow, line height 10); pass `shadow: true` and a color for the sky. `maxLines` cuts and ends the last kept row with "...". Also exported: `wrapRows` (a cached `wrapText`, since screens draw the same strings every frame), `clampRows`, `rowsHeight`.
- **`drawOption(r, rect, text, state, opts?)`** takes a fifth argument, `{ sprite?, align? }`, for the leading sprite and for centred one-word buttons (CONTINUE). The art direction names four looks; the two it leaves open are mine: `dim` (the other options during feedback) is `PLUM.outline` with a `PLUM.dark` edge and `DUSK.light` text, and `locked` is `NIGHT.dark` with a `DUSK.dark` edge and `DUSK.base` text. `pressed` also sits 1 px lower, as menu items do. Option text has no drop shadow: the renderer's shadow is pure black, which the outline rule rules out.
- **`optionRects`** returns `MenuItem`s (`id: 'option.0'`...), so the result can be handed straight to a `Menu`.
- **`ScrollList`**: `setRows(count, height)` or `setRows(heights)`, `pointer(e)` (returns the tapped row on the event that completes a tap, else -1), `rowAt(x, y)` (pure geometry at the current offset), `pressedRow`, `update(dt)`, `wheel(deltaY)`, `key(key)`, `scrollTo`/`scrollBy`/`ensureVisible`, `first`/`last`/`rowRect(i)`, `begin(r)`/`end(r)` (clip, then the thumb), `thumb()`. The tap-versus-drag rule lives in `pointer`, not `rowAt`: a pointer that travels more than 6 px either way is no longer a tap, and only vertical travel scrolls. A press that stops a coasting list is not a tap either.
- **Momentum.** A flick is capped at 480 px/s and stops in well under a second; past an end the list follows at half speed for at most 24 px and springs back. That is faster than the art direction's 120 px/s ceiling for motion, which I read as being about things that move by themselves, not a list following a finger.
- The gallery section is "Cards, options, lists". `gp_moon`, `gl_capricorn` and `icon_lock` are not drawn until T06 lands, so the section defines stand-ins for those three ids when they are missing (`hasSprite` guards them, so the real ones win after the merge).

Something for whoever owns the art direction: a picked-and-wrong option is `DUSK.base` text on `DUSK.dark`, as specified, and it is hard to read (see the gallery). `DUSK.light` text would keep the dimmed look and stay legible. I built what the doc says.

Follow-ups for later tickets:
- T21: `drawOptions` in the cardview stub can become `optionRects(n, 266)` + `drawOption`; the card is `layoutReading` + `drawReading(r, 12, 116, layout, { height })`.
- T31, T33, T39: scenes get pointers but there is no path yet for wheel events or non-navigation keys to reach a scene, so a screen with a `ScrollList` has to listen for `wheel` itself (or the scene contract grows a hook). `list.key()` takes `KeyboardEvent.key` names.

Looked at (rule 12): the gallery section in Chromium through Playwright at 2x: the full reading, the teach card fully shown and mid-reveal, the unlabelled facts card and text blocks, every option state, and the list after a drag, a tap, a wheel turn, End, and held past the end. Not looked at: a phone, or real touch input (the list was driven with a mouse; touch goes through the same pointer events). `npm run e2e` passes (8 tests), though nothing in the app uses these widgets yet.
