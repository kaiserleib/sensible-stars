# T06 — Art kit: glyphs, icons, constellations, stars
Status: done
Wave: 1 · Depends on: T00 · Blocks: T20, T28, T30

## Goal
Every sprite except Vesper: the sign, planet and aspect glyphs the whole app is read through, the icons, the ten constellations and the background stars.

## Owns
- `src/art/glyphs.sprites.ts`, `src/art/icons.sprites.ts`, `src/art/constellations.sprites.ts`, `src/art/sky.sprites.ts`, `src/art/fx.sprites.ts`
- `src/art/index.ts` (registrations)
- `tools/sections/art.ts` (a gallery section)

Everything else is read-only.

## Read first
- `docs/art-direction.md` → Rules, Palette, "Sprite list" (the ids are a contract: use them exactly)
- `src/gfx/sprite.ts`, `src/art/grid.ts`, the existing `src/art/icons.sprites.ts` for the pattern
- `../spotter-school/src/art/` for how a kit is organised

## Requirements
1. The twelve sign glyphs `gl_<sign>` and thirteen body glyphs `gp_<body>`, 9×9, one color, no outline, drawn so they can be tinted at draw time (check how `r.sprite` tints or re-skins: if it cannot tint a white sprite, register each glyph once per strength tint and slot tint is NOT acceptable; instead add the smallest additive tint option to the sprite path and list it under Contract changes). The traditional shapes: a ram's horns, the bull's circle and horns, the twins' pillars, and so on; Mercury's horned circle-and-cross, Saturn's sickle, Jupiter's "4". They must be told apart at a glance at 1× and at 3×.
2. The five aspect glyphs `ga_<kind>`, 7×7: conjunction a circle with a tail, sextile a six-pointed asterisk, square a square, trine a triangle, opposition two circles joined.
3. Icons per the sprite list: `icon_candle`, `icon_candle_out`, `icon_s0`…`icon_s5`, `icon_moon0`…`icon_moon7`, the four elements, the four kinds, `icon_retro`, `icon_lock`, `icon_check`, `icon_dot`, `icon_new`, `icon_plus`, `icon_minus`; keep `icon_pause` and `ui_cursor`.
4. Constellations `con_u1`…`con_u8`, `con_p1`, `con_p2` and `con_empty`, 24×24, per the list: each a recognisable stick figure of its name (a lamp, a hearth, a calendar page, an envelope, a house, a bridge, a mountain, a weathervane, a knot, two lanterns). Export from the file a `CONSTELLATION_STARS: Record<id, {x, y}[]>` and `CONSTELLATION_LINES` (pairs of star indexes), in sprite pixels, so the juice ticket can draw them star by star; the sprite is rendered from that data.
5. `sky_star0`…`sky_star3` (two frames each) and `fx_glint` (3 frames), `fx_mote` (2 frames).
6. A gallery section showing every glyph at 1×, 2× and 3× in each strength tint and each element color, every icon, and every constellation beside its name.
7. The journal's icons: `icon_w0`…`icon_w4` (clear, breezy, cloudy, rain, storm; the storm is a cloud with one small gold bolt and must not look alarming) and `icon_quill`, per the sprite list.

## Tests
`tests/ids.test.ts` already checks ids named in the source exist. Add a test that every id in the art direction's list is registered, that every glyph grid is 9×9 (aspects 7×7) and uses one color, and that each constellation's stars lie inside 24×24 with every line joining two real stars.

## Acceptance criteria
- [x] Every id in the sprite list exists (Vesper's are T07's; `ui_cursor` is the scaffold's, in `src/gfx/ui.ts`)
- [x] You looked at the gallery section (rule 12) and every glyph is recognisable: say in Notes which ones are the weakest
- [x] Glyphs can be drawn in any tint without one sprite per color
- [x] build, test, lint pass; committed (`E2E_PORT=5156 npm run e2e` also passes, 8 of 8)

## Out of scope
Vesper (T07). The wheel (T20). The night-sky background drawing (T10 uses your star sprites or plots its own).

## Contracts touched
Possibly an additive tint option on the sprite path (`src/gfx/renderer.ts`, `canvasRenderer.ts`, `sprite.ts`): list it.

## Contract changes
- **`SpriteOpts.tint?: string`** (`src/gfx/renderer.ts`), additive. `r.sprite(id, x, y, { tint: '#rrggbb' })` draws every opaque pixel of the sprite in that color. `flash` wins over it; it is ignored on a rotated draw (no glyph rotates).
- **`tintSheet(c, color)`** and **`CompiledSprite.tints`** (`src/gfx/spriteCache.ts`), additive: one tinted sheet is baked per (sprite, color) on first use and dropped when the sprite is redefined. `canvasRenderer.ts` picks it when `tint` is set. The lookup is a `Map.get` on the color string, so a tinted draw allocates nothing after the first.
- **`src/art/index.ts` now exports** `CONSTELLATION_IDS`, `CONSTELLATION_STARS`, `CONSTELLATION_LINES`, `CONSTELLATION_SIZE` and the types `ConstellationId`, `ConstellationStar`.
- **`tests/art.test.ts`** is new (outside Owns, as the ticket's Tests section asks; same place as the siblings').

## Notes
- **Tinting.** The sprite path could not tint, so the option above was added. Pass palette colors (`STRENGTH_TINTS`, `SLOT_TINTS`, a ramp step), not a color computed per frame: each new color bakes a sheet that is kept. A glyph "stepping one tint brighter over 0.4 s" should step between palette tints, not blend.
- **Glyph files export their grids** (`SIGN_GLYPHS`, `BODY_GLYPHS`, `ASPECT_GLYPHS` in `glyphs.sprites.ts`) in case the wheel wants to plot them itself; the sprites are the supported way.
- **Weakest glyphs**, looked at in the gallery at 1x, 2x and 3x: `gl_capricorn` (the sea-goat's loop is the hardest shape to fit in nine pixels; it reads as a "V" with a looped tail and is unlike any other glyph, but a newcomer would not name it), `gp_pluto` (the PL monogram reads as a "P" on a base line, a little like an "E" at 1x), `gl_virgo` and `gl_scorpio` (both an "m"; told apart by the closed loop against the upright arrow, clear at 2x, small at 1x), `ga_trine` (a triangle with slightly bowed sides) and `icon_retro` (an "R" with a tick at 5x5). The rest read at once at 1x.
- **`gp_mc` is not in 4x5 letters.** A 4 px "M" closes into a solid block, so it is a 5 px M and a 3 px C (still 9 wide, 5 tall, on the same rows as `gp_asc`, which is 4x5 as specified).
- **`gp_moon`** is a filled crescent with its horns to the left, as the printed glyph usually is.
- **Constellations.** Each star is `{ x, y, big? }` in sprite pixels from the top-left: a `big` star is a 3x3 plus with a `GOLD.hot` centre (one per constellation, two for the Two Lanterns), the rest are one `GOLD.light` pixel. Lines are 1 px `GOLD.dark`, drawn with Bresenham in the order listed; stars are listed in the order they should appear. The Calendar's marked day and the Mountain's star are joined to nothing on purpose. Star counts are 5 to 8.
- **Outlines.** Only `icon_pause`, the candles and the moons carry a dark edge. The other icons are 5 to 9 px and sit on dark panels, where a 1 px outline in the ramp's darkest step would cost a third of the drawing and show nothing; they are shaded with their ramp instead. No sprite uses the auto-outline, so every sprite is exactly its listed size.
- **`icon_pause`** was re-skinned from the scaffold's `CHROME` to `PAPER`. **`icon_life`** (the scaffold's pink heart, not in the sprite list) is still registered because the scaffold HUD draws it: T28 should delete it when it replaces the HUD.
- **Element icons:** fire a flame, earth a sprout, air two gusts, water a drop. **Kinds:** a heart, two dots joined, a house, a steaming cup. **Weather:** a small sun, gusts, a cloud, the cloud with teal rain, the same cloud with a two-pixel gold bolt.
- **Stars:** `sky_star0` and `sky_star1` are 1x1 (dim and bright), `sky_star2` is 3x3, `sky_star3` is 5x5 and faintly gold. Frame 0 is the steady look, frame 1 the dim half of a twinkle.
- **Gallery:** the "Art kit" section. Glyph sheets are drawn at true 1x, 2x and 3x whatever the gallery zoom, in the six strength tints, the four element colors (each ramp's `light`), the six person slots, and as `NIGHT.dark` ink on `PAPER.light`.
- **Not verified:** the glyphs on the wheel itself (T20) or on a real phone screen; only the gallery in headless Chromium at `deviceScaleFactor: 1`. The fx and sky frames were looked at as stills, not animated in place.
