# T12 — Widgets: the text field, steppers, toggles
Status: todo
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
- [ ] A text field can be opened over the gallery canvas, typed into on desktop, and closed; you tried it (rule 12)
- [ ] The input's font size is at least 16 CSS px at phone widths
- [ ] Keys typed into the field do not trigger menu shortcuts
- [ ] A multi-line field accepts 2,000 characters, scrolls, and reports every change
- [ ] build, test, lint pass; committed

## Out of scope
The birth form itself and city results (T29).

## Contracts touched
None (a `tick` sfx id is used; T08 defines it).

## Contract changes
*(Filled in by the implementer.)*

## Notes
*(Filled in by the implementer.)*
