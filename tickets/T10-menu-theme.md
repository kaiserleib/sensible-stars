# T10 — Menu theme: the night sky, panels, buttons, logo
Status: done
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
- [x] Every scaffold scene renders in the new theme; you looked at the title, settings, pause and results (rule 12)
- [x] The sky is identical between visits and fills 400 to 520 px heights
- [x] e2e still passes
- [x] build, test, lint pass; committed

## Out of scope
New screens and menu items (T30 and later). Vesper on the title (T30). The wheel (T20).

## Contracts touched
`UI` values in `src/gfx/palette.ts`.

## Contract changes
- `UI` in `src/gfx/palette.ts`: values only, every key kept. `windowTop` and `windowBottom` are now the same color (windows are flat), `barWarn` is `GOLD.base` (no red), `shadow` is `NIGHT.outline`, `textPink`/`textCyan` point at `ROSE.light`/`TEAL.light`.
- `src/ui/draw.ts` (additive): re-exports `drawNight`, `drawSill`, `SILL_H`, `NightOpts` from `night.ts`, so scenes get them from `'../ui'` without `src/ui/index.ts` (not mine) changing. New `BANDS_PAPER`, `BANDS_TEAL`, `BANDS_ROSE`. `BANDS_CYAN` and `BANDS_PINK` still exist as aliases of teal and rose.
- `drawPanel(r, x, y, w, h, accent?)`: `accent` is now optional and only re-tints the border. `drawWindow` (`src/gfx/ui.ts`) gained an optional `border` color.
- `src/ui/logo.ts` (additive): `drawLogoStar(ctx, cx, cy)`, `LOGO_STAR_R`.
- No change to `tests/wave0.test.ts` or any signature it calls.

## Notes
Calls made with nobody to ask:
- **Stars are placed once over 240×520** (90 of them, seed `'sensible-night'`), and a shorter buffer shows the top of the same sky: about 70 at 400 px. So the sky does not rearrange itself between devices either. Stars are plain rects, not T06's `sky_star*` sprites, so this ticket does not wait on T06.
- **Bands** end at 40%, 65%, 85% and 100% of the height: `NIGHT.outline`, halfway to `NIGHT.dark`, `NIGHT.dark`, `NIGHT.base`. Flat steps, no dither.
- **The shooting star** is a pure function of `t` (`shootingAt`), gaps hashed into 40 to 90 s, 1.6 s long, about 90 px/s. The first one comes 40 to 90 s after the app opens.
- **The sill** is also `drawSill(r, t)` on its own, because `MenuScene` (not mine) calls `drawBackdrop(r, t)` with no options: `TitleScene.draw` calls `drawSill` over it. `drawNight(r, t, { sill: true })` does both.
- **`drawNight` and `drawSill` zero `offsetY` and shake** while they draw, then restore them, so they fill the buffer from any caller.
- **Buttons.** Resting `PLUM.dark` with a `PLUM.light` edge; focused is the select bar (`PLUM.base`, same edge, `ui_cursor` at its left); pressed without focus is `PLUM.base`; disabled is `DUSK.dark` with a `DUSK.base` edge and dim text. Left-aligned labels (value rows) moved from x+8 to x+13 to leave room for the cursor. `ITEM` (the resting label) is `PAPER.base`; focused and pressed labels are `PAPER.hot`.
- **Nothing blinks now** (rule 13): the cursor leans 1 px once a second instead of blinking at 4 Hz, the select bar no longer pulses, and NEW BEST on the results stays on instead of flashing.
- **The title logo** settled from 70 px up in half a second (280 px/s at its fastest, over the 120 px/s limit); it now settles 6 px.
- **The logo's star** sits up and to the right of the last S of STARS, in the space the longer word above leaves. It is skipped if a future name leaves no room.
- **RESET PROGRESS and YES, RESET** lost their pink label and look like any other option: there is no alarm color to give them.
- **The boot screen** shows the sky at `t = 0` with the name in gold.

Not verified, or left for others:
- The pause overlay was looked at in the running app; title, settings and the reset question in the app at 480×800, the title also at 400×866; results only in the gallery (drawn by the real scene over the sky), not at the end of a real reading.
- Not looked at on a phone.
- `src/gfx/font.ts` still defaults the text shadow to `#000000`; the art direction wants `NIGHT.outline` (`UI.shadow` now holds it). That file is not mine. One line for T34, or whoever owns the font.
- `src/gfx/fx/toasts.ts` and `src/art/icons.sprites.ts` still use the scaffold's `VOID`, `PINK` and `CHROME` (T28 and T06). The old neon ramps are still exported from `palette.ts` for them; delete them once nothing reads them.
- The four sky bands step visibly at the last boundary (`NIGHT.dark` to `NIGHT.base`). It matches the art direction as written; a dithered row would soften it if anyone minds.
- T30: the title's last button ends at y 371 at 400 px tall and the sill starts at 376, so there is no room for a ninth row without moving things.
