# T12 — Widgets: the text field, steppers, toggles
Status: done
Wave: 1 · Depends on: T00 · Blocks: T29

## Goal
The three inputs the birth form needs, done once: a real text field over the canvas for names and city search, a stepper for numbers, and a segmented toggle.

## Owns
- `src/ui/textField.ts`, `src/ui/stepper.ts`, `src/ui/toggle.ts` and their tests
- `tools/sections/forms.ts`
- `index.html` only for the CSS of the overlay input

Everything else is read-only.

## Read first
- `docs/design.md` → "Controls", "People" (the name rule), "Places" (the search)
- `docs/tech-stack.md` → "Mobile-port requirements", "Display & resolution"
- `src/engine/display.ts` and `src/main.ts` (how `__scene.items()` turns buffer px into CSS px: the text field needs the same mapping)

## Requirements
1. `src/ui/textField.ts`: `class TextField` wrapping one DOM `<input type="text">` absolutely positioned over a buffer-space rect. `open({ rect, value, maxLength, placeholder, filter?, testId, onChange, onSubmit, onBlur })`, `close()`, `setRect(rect)`, `value`, `isOpen`. It re-positions on resize and on every `layout()` call (the caller calls it each frame; do nothing if the rect in CSS px is unchanged). Styled to look like part of the canvas: transparent background, `PAPER.light` text, a monospace font sized so its cap height matches the `ui` font at the current scale, no outline, no native clear button, `autocapitalize="words"`, `autocomplete="off"`, `autocorrect="off"`, `spellcheck="false"`, `enterkeyhint="done"`, font size never under 16 CSS px (iOS zooms the page otherwise: if the scaled text would be smaller, scale the input with a CSS transform instead). `filter` is applied on every input event (the name filter: letters, digits, space, `'`, `-`; no leading space). Enter calls `onSubmit` and blurs. Only one field is open at a time; opening another closes the first. `data-testid` is set so e2e can type into it.
2. While a field is open, keyboard events must not reach the game's key handlers (stop propagation on the input), and a tap on the canvas outside the field blurs it.
3. `src/ui/stepper.ts`: `class Stepper` for an integer in `[min, max]` with optional wrap, a `format(value)` and a label: `layout(rect)`, `draw(r)`, `pointerDown/Up(x, y)`, `update(dt)` (hold to repeat: after 0.4 s, 8 steps a second, 20 a second after 2 s), `keyStep(dir)`, `onChange`. Minus and plus are 28×28 hit areas with `icon_minus` / `icon_plus` (drawn as plain marks if the sprites are absent). Emits `tick` through the menu sfx helper on every change.
4. `src/ui/toggle.ts`: a segmented control of 2 to 4 labels (`AM` / `PM`; the four kinds) with draw, hit-test and a selected index.
5. A gallery section with a live text field, a date made of three steppers that respects month lengths, and a toggle.
6. **Multi-line.** `open({ multiline: true, … })` uses a `<textarea>` instead: wrapping, vertical scrolling inside its rect, `maxLength`, Enter inserts a newline (no `onSubmit`), `enterkeyhint="enter"`, `data-testid` as given. Expose `viewportHeight()` (from `window.visualViewport` when present, in buffer px) so a screen can keep its DONE button above the phone keyboard, and call `onChange` on every input event. The journal (T39) writes its pages in this.

## Tests
Stepper: bounds, wrap, hold-to-repeat timing, formatting. Toggle: hit-testing. Text field with jsdom or a minimal fake DOM if the test environment has none (check `vitest.config.ts`; if there is no DOM, test the pure parts: the filter, the rect mapping function, and keep DOM code thin): the name filter, `maxLength`, the CSS rect for a buffer rect at integer and fractional scales with letterboxing.

## Acceptance criteria
- [x] A text field can be opened over the gallery canvas, typed into on desktop, and closed; you tried it (rule 12)
- [x] The input's font size is at least 16 CSS px at phone widths
- [x] Keys typed into the field do not trigger menu shortcuts
- [x] A multi-line field accepts 2,000 characters, scrolls, and reports every change
- [x] build, test, lint pass; committed

## Out of scope
The birth form itself and city results (T29).

## Contracts touched
None (a `tick` sfx id is used; T08 defines it).

## Contract changes
- `src/main.ts` (outside Owns, additive, 3 lines): imports `setTextFieldHost` and calls `setTextFieldHost({ canvas, layout: () => display.layout })`. The field has to know the canvas and the display layout, and only `main.ts` holds the `Display`.
- No contract file touched. `src/ui/index.ts` is not edited (T11 is adding to it in parallel): import from `src/ui/textField`, `src/ui/stepper`, `src/ui/toggle` directly, or the coordinator can re-export them at merge.
- `index.html` is not edited: see Notes.

## Notes
**What landed**
- `src/ui/textField.ts`: `TextField` (`open`, `close`, `setRect`, `layout`, `value` get/set, `isOpen`, `focus`, `blur`, `viewportHeight`), `setTextFieldHost(host)`, `openTextField()`, `viewportHeight()`, and the pure parts `nameFilter`, `applyInput`, `fieldCss`, `visibleBufferHeight`. `open` also takes `multiline` and `autocapitalize` (`'words'` by default; the journal wants `'sentences'`).
- `src/ui/stepper.ts`: `Stepper` (`layout`, `draw`, `pointerDown`, `pointerUp`, `update`, `keyStep`, `value`, `display`, `setRange`, `focused`, `onChange`, public `minus` / `plus` rects), `daysInMonth(year, month)`, and the small helpers the toggle shares (`inside`, `ring`, `tickSfx`, `WidgetRect`).
- `src/ui/toggle.ts`: `Toggle` (`layout`, `draw`, `hit`, `segment`, `pointerDown`, `keyStep`, `index`, `focused`, `onChange`).
- `tools/sections/forms.ts`: gallery section "Forms", live: a name field, a month / day / year date that respects month lengths and leap years, a minute stepper, AM / PM and the four kinds, a 2,000-character notes field, and a status line that counts keys reaching the page.

**Calls made (the user was away)**
- **The overlay's CSS is injected by `textField.ts`, not written in `index.html`.** The gallery has its own HTML page, so CSS in `index.html` would leave the gallery field unstyled, and injecting lets the colours come from the palette. Critical styles are one `<style id="canvas-field-style">`, added once on first `open`.
- **Blur does not close the field.** `onBlur(value)` fires and the caller decides (the gallery closes it). `close()` never fires `onBlur`. Enter calls `onSubmit` and then blurs, so both callbacks fire unless `onSubmit` closed the field. Escape blurs too, and does not reach the game.
- **The name filter folds rather than refuses.** Accented letters become plain ones ("Zoe" for "Zoë"), curly apostrophes and en dashes become `'` and `-` (iOS types the curly ones by default), and doubled spaces collapse. The bitmap font is ASCII, and a keystroke that does nothing reads as a broken keyboard. The 12-character limit is the caller's `maxLength`.
- **`maxLength` is enforced in code as well as by the attribute** (`applyInput`), since some Android keyboards and all programmatic sets ignore the attribute.
- **Steppers have two layouts.** Horizontal (minus, value, plus) as the ticket describes, and `vertical: true` (plus above, minus below), because three horizontal steppers do not fit a date across 240 px with 28 px buttons. The label is drawn in the small font above the control and takes 10 px of the rect.
- **`setRange` and the `value` / `index` setters are silent** (no sound, no `onChange`): they are the caller's own changes. Only presses, holds and `keyStep` emit.
- **`tick` is played with `playSfx`, not the menus' `sfx()` helper**, whose type only admits the three `ui_*` ids and lives in a file this ticket does not own. The id is written as `'tick' as SfxId` because T08 has not added the preset yet: until it merges the audio module ignores the unknown id (a dev-only console warning, once). The toggle plays `tick` on a change as well.
- **Focus rings.** Both widgets have a `focused` flag that draws a gold ring, for T29's keyboard navigation. Nothing sets it here.
- The font stack is `ui-monospace, Menlo, Consolas, "Roboto Mono", "Liberation Mono", monospace` with a cap-height ratio of 0.7, so the text is `6 * scale / 0.7` CSS px, floored at 16 px with a CSS `scale()` making up the difference.

**For T29 and T39**
- Call `open()` straight from the tap's handler (a menu `activate`, which runs on pointer-up), not through `later()`: phones only raise the keyboard inside a user gesture. If you open on pointer-*down*, call `preventDefault()` on that event or the browser moves focus off the new input at once (the gallery does this).
- Don't draw the value on the canvas while `isOpen`: the DOM draws it. Call `layout()` every frame; it writes styles only when the CSS rect changed.
- Rects are **buffer** px, as menus use, not playfield px.
- `viewportHeight()` is the buffer y of the bottom of what the keyboard leaves visible; keep DONE above it.

**Not verified**
- No real phone: the on-screen keyboard, iOS's zoom-on-focus (the 16 px floor is checked by computed style at 320, 360 and 390 px wide in Chromium, not on iOS), whether iOS raises the keyboard from the pointer-up handler, and `viewportHeight()` with a real keyboard up (unit-tested with a faked `visualViewport`; in desktop Chromium it reports the whole buffer).
- The `tick` sound: no preset exists on this branch, so nothing was heard.
- `icon_minus` / `icon_plus` sprites do not exist yet (T06), so only the plain-mark fallback was seen.
- Hold-to-repeat rates are unit-tested; in headless Chromium the gallery ran at about 23 fps with `dt` capped, so the on-screen rate there was slower than real time.

**Checked by hand (Playwright, Chromium)**: opened the name field over the gallery canvas, typed, saw the filter and the 12 limit, Enter submitted and closed; typed 2,000 characters into the notes field, it scrolled and every change arrived; tapping the canvas outside closed it; keys typed into a field never reached a window key listener; in the real app at 390×844, 360×740 and 320×568 the font was 16 px, `p`, arrows, Enter, Space and WASD typed into a field left the title screen alone, and the same Enter with the field closed moved on. `npm run e2e` passed (8 of 8).
