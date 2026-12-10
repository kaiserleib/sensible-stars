# T10 — Menu theme: the night sky, panels, buttons, logo
Status: todo
Wave: 1 · Depends on: T00 · Blocks: T29, T30, T31, T32, T33

## Goal
The look every screen shares: the night sky behind everything, windows, the selection bar, buttons, and the Sensible Stars logo. After this the scaffold's neon menus are gone and the title already looks like the app.

## Owns
- `src/ui/night.ts`, `src/ui/draw.ts`, `src/ui/logo.ts`, `src/gfx/ui.ts`
- the `UI` role ramp in `src/gfx/palette.ts` (values only; keep every key)
- `src/scenes/TitleScene.ts`, `SettingsOverlay.ts`, `PauseOverlay.ts`, `ResultsOverlay.ts`, `BootScene.ts` for restyling only (no new behaviour: T30 owns their content)
- `tools/sections/menus.ts`

Everything else is read-only.

## Read first
- `docs/art-direction.md` → Palette, Backgrounds, Typography, UI
- `src/ui/draw.ts`, `src/ui/menuScene.ts`, `src/gfx/ui.ts` as scaffolded
- `../spotter-school/src/ui/draw.ts` and its T09 ticket for how a sibling re-themed

## Requirements
1. `drawNight(r, t, opts?)` in `src/ui/night.ts`: the four-band gradient, about 70 stars from a fixed presentation seed (the same sky every visit; never `world.rng`), a tenth of them twinkling on 2–5 s cycles, one slow shooting star every 40–90 s, and with `opts.sill` the window frame and candle stub along the bottom 24 px. It fills the whole buffer at any height from 400 to 520. Replace `drawBackdrop`'s body with a call to it so every existing scene gets the sky.
2. Re-point the `UI` roles and the helpers in `src/ui/draw.ts` and `src/gfx/ui.ts` at the new ramps: windows `NIGHT.dark` with a 1 px `PLUM.light` border and `NIGHT.outline` outside; text `PAPER.light`, dim `DUSK.light`, headings `GOLD.light`; the select bar `PLUM.base`; bars `TEAL.base` on `NIGHT.dark`; no gradients, no pink, no cyan. Export `TEXT`, `DIM`, `GOLD`, `ITEM` with the new values (same names).
3. `drawButton` gains the option look from the art direction (`PLUM.dark` body, `PLUM.light` edge; `pressed`, `disabled` states) and stays source-compatible with its current callers.
4. The logo: "SENSIBLE" over "STARS" in the big-text helper with a `GOLD` band ramp, a small four-point star replacing the dot-less gap between the words or sitting above the second S; no glow, no chrome. `drawLogo(r, x, y)` keeps its signature.
5. Title, settings, pause and results still work exactly as before, in the new look. The e2e smoke test must still pass (`E2E_PORT=5160 npm run e2e -- --trace off`).
6. A gallery section: the sky at 400 and 520 tall, a window, every button state, the select bar, the logo.

## Tests
Update `src/ui/ui.test.ts` and `src/gfx/palette.test.ts` as needed (every `UI` color still quantized). A test that `drawNight` draws the same star positions on two calls and never reads `Math.random` for placement (seeded).

## Acceptance criteria
- [ ] Every scaffold scene renders in the new theme; you looked at the title, settings, pause and results (rule 12)
- [ ] The sky is identical between visits and fills 400 to 520 px heights
- [ ] e2e still passes
- [ ] build, test, lint pass; committed

## Out of scope
New screens and menu items (T30 and later). Vesper on the title (T30). The wheel (T20).

## Contracts touched
`UI` values in `src/gfx/palette.ts`.

## Contract changes
*(Filled in by the implementer.)*

## Notes
*(Filled in by the implementer.)*
