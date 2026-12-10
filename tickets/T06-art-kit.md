# T06 — Art kit: glyphs, icons, constellations, stars
Status: todo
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
- [ ] Every id in the sprite list exists
- [ ] You looked at the gallery section (rule 12) and every glyph is recognisable: say in Notes which ones are the weakest
- [ ] Glyphs can be drawn in any tint without one sprite per color
- [ ] build, test, lint pass; committed

## Out of scope
Vesper (T07). The wheel (T20). The night-sky background drawing (T10 uses your star sprites or plots its own).

## Contracts touched
Possibly an additive tint option on the sprite path (`src/gfx/renderer.ts`, `canvasRenderer.ts`, `sprite.ts`): list it.

## Contract changes
*(Filled in by the implementer.)*

## Notes
*(Filled in by the implementer.)*
