# T28 — HUD and juice
Status: done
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
- [x] You looked at a Checkpoint (`/?lesson=u1.cp&mute`) losing its candles and closing (rule 12)
- [x] Nothing on screen is red and nothing shakes
- [x] build, test, lint pass; committed

## Out of scope
Card drawing (T21). Vesper (T26). Results-screen effects (T30).

## Contracts touched
Listens to `lessonProgress`, `lifeLost`, `cardGraded`, `scoreChanged`, `bookClosed`, `runStarted`. Emits `pauseRequested`, `sfx`.

## Contract changes
No contract file was edited. Outside the Owns paths, the smallest changes that the work needed:
- `src/art/icons.sprites.ts`: removed `icon_life` (the scaffold's heart), as WAVE2-NOTES says T28 should.
- `tools/sections/juice.ts` (new): the gallery section "HUD and juice". `tools/sections/fx.ts`: its `shake` and `xp` buttons are gone, since fx no longer has those reactions (and a tool should not be the one emitter of `shake`).
- `src/gfx/fx` exports removed: `Shake`, `SHAKE_MAX`, `FxOptions.hitstop`, `Fx.shake`, `Fx.popups`, and the `fxShake` layer. Nothing outside the folder and that gallery section used them.
- A new draw layer at **z 101** (`hudJuice`), one above the HUD. The z list in `src/sim/world.ts` stops at 100; it is a comment, and I left it alone.

Additive exports: `hudTap`, `hudStateFor`, `hudLayoutFor`, `candleX`, `titleColor`, `HUD_H`, `BAR_W`, `CANDLE_STEP`, `FILL_EASE`, `TITLE_HOLD`, `TITLE_FADE` from `game/hud`; new `HudLayout` fields `row`, `bar`, `titleY`, `candleMidX`, `candleY`, `popupX`, `popupY`. From `game/juice`: `juiceFor`, `initJuice`, `juiceSystem`, `juiceLayers`, `showing`, `dimAlpha` and the timing constants.

## Notes
Decisions made with the user away:

- **The row.** 16 px: at 400 it is the top 16 px of the playfield; with a band (520) it is the 16 px against the playfield's top edge. The bar is at y+3, 5 px tall, with a 1 px `NIGHT.base` rim (without it the `NIGHT.dark` track could not be seen against the top of the sky) and a `TEAL.light` top row on the fill. The title sits under it in capitals. `topRowY` in a band moved down 1 px (`pfTop - 13`); `OVERLAY_TOP_H` is now 16.
- **Fades step down the palette** (title: `PAPER.light`, then `DUSK.light`, `base`, `dark` over 0.5 s; the "+12": `GOLD.light`, `base`, `dark`). Text is never drawn in a blended color, so no extra sheets get baked. The glints do fade by alpha (`SpriteOpts.alpha`), and the dim is a `globalAlpha` rect.
- **Endless reading:** `icon_s5` and the count of right answers where the bar would be.
- **Candles:** lit ones on the left, so the rightmost lit candle is the next to go. The HUD reads `world.run.lives`; in god mode none go out. The wisp is juice's: four 1 px `DUSK` pixels that leave the wick, sway and thin out over 0.9 s, clipped to the row.
- **The glints** take the option's rect from `game/cardview`'s `optionY`, `CARD_X`, `CARD_W`, `OPTION_H`. Each lasts 0.6 s less a stagger of up to 0.15 s, so all are gone 0.6 s after the answer. Top speed is about 75 px/s.
- **The candle reacts to `lifeLost`, not `cardGraded`:** the director already decides when a miss counts (strikes, god mode), so juice does not decide it again. Juice ignores a `lifeLost` in a reading without strikes.
- **"+12" ignores the event's `x`, `y`** (the director sends the middle of the options) and rises 10 px inside the HUD row, just right of the bar, as the ticket asks.
- **The smoke and the "+12" draw at z 101**, above the HUD: on a tall screen the HUD paints its band at z 100 and would cover them at 75.
- **The dim leaves the HUD lit** (dim 90, HUD 100, as the z list has it). It covers the bands too, and clears on the next `runStarted`.
- **`pauseRequested`.** The HUD has no pointer of its own, so it exports `hudTap(world, x, y)`, which emits `pauseRequested` on a hit. `GameScene` is not mine and still calls `hudPauseHit` and sets its own flag; both work.
- **fx.** `Fx` now listens only to `haptic` and `toast`. `shake.ts` and `popups.ts` are deleted (the popup also blinked in its last quarter). The toast bar is re-colored from the scaffold's pink and cyan to `NIGHT`/`PLUM`/`PAPER`. `hitstop.ts` stays, unused, only because `src/main.ts` imports `setHitstopSink`.
- **Sounds.** Juice emits `candle` and `close_book`. It does not emit `chime` or `hm`: those are in the art direction's table for `cardGraded`, but not in this ticket's requirements. See follow-ups.

Follow-ups:
- **T21:** keep `optionY`, `CARD_X`, `CARD_W`, `OPTION_H` exported from `game/cardview` (or tell juice where the options went). On a tall screen "extra height goes between the wheel and the card": if options move with it, the glints need the same offset.
- **T30 / T34:** `GameScene.onPointer` can call `hudTap(w, e.x, e.y)` instead of `hudPauseHit`. `src/main.ts` can drop `setHitstopSink`, then `src/gfx/fx/hitstop.ts` and `GameLoop.hitstop` can go. `shake` and `hitstop` are still in `GameEvents` and `tests/sim/harness.ts`, with no emitter and no listener.
- **Whoever owns answers' sounds (T19 or T34):** nothing emits `chime`, `hm` or `page` yet.
- The fx particle pool (`ring`, `sparks`, `shards`, in the scaffold's bright ramps) has no caller left. T34 can delete it if T26's motes don't want it; `src/debug/overlay.ts` reads `fxFor(world).particles.count`.

Verified: build, test (838), lint, and `E2E_PORT=5178 npm run e2e` (8 passed). I played `/?lesson=u1.cp&mute` in headless Chromium at 480×800 and 480×1040 through a right answer, three misses and the close, and read the screenshots: glints, "+10", title and its fade, each candle going out, the dim. The gallery section loads with no console errors.

Not verified: nobody has heard `candle` or `close_book` in place. Motion was judged from stills 150 to 400 ms apart, not watched. Not run on a phone. Stargazing's HUD was seen only in the gallery (the stub director has no endless reading to play).
