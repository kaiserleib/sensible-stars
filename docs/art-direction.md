# Art Direction — Sensible Stars

A clear night seen from a warm room. Deep indigo sky, candle-gold glyphs, cream paper cards, a pale green moth in a cardigan. Calm above all: nothing flashes, nothing is red, nothing shakes. The glyphs and the text must always be readable; everything else is allowed to be quiet. Everything is drawn in code at 240×400 logical px: string-grid pixel maps compiled by `src/gfx/sprite.ts`. **No image files.**

## Rules
1. **15-bit color.** Every palette color is representable in SNES BGR555 (each channel a multiple of 8). `gfx/palette.ts` provides `snes()` to quantize, and a test asserts every palette entry is quantized.
2. **Ramps, not colors.** Each material is a ramp (`outline → dark → base → light → hot`), lit from the top-left. Re-skin a sprite by swapping its ramp (`rampPal()` in `src/art/grid.ts`).
3. **Outlines.** 1 px, the darkest step of the sprite's own ramp, never pure black. Glyphs have no outline: they are single-color line art, tinted at draw time.
4. **No anti-aliasing, no sub-pixel drawing.** Integer coordinates only. Wheel lines and rings are drawn with integer pixel plotting (Bresenham and midpoint circle), not canvas paths.
5. **Readability hierarchy:** text and the option being read > glyphs in focus > Vesper > the rest of the wheel > the sky. The sky stays dark and desaturated (value ≤ 30%).
6. **No red, no alarm.** A wrong answer dims to `DUSK`; it never turns red. No screen shake at all (`shake` is never emitted). No full-screen flashes. Motion is slow: nothing moves faster than 120 px/s except the cast animation.
7. **Gold means learned.** Gold is kept for what the player has earned or mastered (strength 5 glyphs, constellations, the streak) and for the right answer in feedback.

## Palette

Defined in `src/gfx/palette.ts` (wave 0). Use these ramps; don't add colors without adding a ramp.

| Ramp | outline → dark → base → light → hot | For |
|---|---|---|
| `NIGHT` | `#080818` `#101030` `#181848` `#283070` `#4050a0` | the sky, window bodies, the wheel's disc |
| `PLUM` | `#180820` `#301040` `#502060` `#783890` `#a868c0` | panels, buttons, the selected option's body |
| `GOLD` | `#402808` `#805018` `#d09030` `#f0c860` `#fff0b0` | earned things, the right answer, candle flames, focus rings |
| `PAPER` | `#383028` `#807060` `#d0c0a0` `#e8e0c8` `#f8f8e8` | cards, the main text color on dark (`light`), Vesper's mug |
| `TEAL` | `#082828` `#104848` `#208080` `#50b0a8` `#a0e0d8` | water, links, the progress bar, easy aspects |
| `ROSE` | `#301020` `#602040` `#b04870` `#e080a0` `#f8c0d0` | fire, hearts, hard aspects (never as an error color) |
| `MOTH` | `#183020` `#306040` `#70a878` `#a8d8a0` `#e0f8d0` | Vesper's wings and body, earth |
| `DUSK` | `#101018` `#282838` `#484860` `#787898` `#a8a8c8` | dimmed and disabled things, wrong answers, air |

Roles: background base `NIGHT.outline` → `#080818` (also `themeColor` in `game.config.json`, `index.html`, the manifest and `capacitor.config.ts`). Text on dark: `PAPER.light`; dim text `DUSK.light`; headings `GOLD.light`. Text on a paper card: `NIGHT.dark`; its headings `PLUM.base`. Elements: fire `ROSE`, earth `MOTH`, air `DUSK` (light), water `TEAL`.

Person slot colors (the tint of each person's glyphs on a bi-wheel and their row marker): slot 0 `GOLD.light`, then `TEAL.light`, `ROSE.light`, `MOTH.light`, `PLUM.hot`, `DUSK.hot`.

Strength tints for a glyph, 0 to 5: `DUSK.base`, `DUSK.light`, `PAPER.base`, `PAPER.light`, `GOLD.base`, `GOLD.light`.

## Sprite list (ids are a contract)

Prefixes (all listed in `SPRITE_PREFIXES` in `tests/ids.test.ts`): `gl`, `gp`, `ga`, `vesper`, `con`, `icon`, `ui`, `sky`, `fx`.

| Id | Size | Frames | Notes |
|---|---|---|---|
| `gl_aries` … `gl_pisces` (the twelve `SIGNS`) | 9×9 | 1 | Sign glyphs, one color (`#` only), drawn white and tinted. The traditional shapes, as recognisable as nine pixels allow |
| `gp_sun`, `gp_moon`, `gp_mercury`, `gp_venus`, `gp_mars`, `gp_jupiter`, `gp_saturn`, `gp_uranus`, `gp_neptune`, `gp_pluto`, `gp_asc`, `gp_mc`, `gp_node` | 9×9 | 1 | Planet and point glyphs, one color. `gp_asc` is "AC" and `gp_mc` "MC" in 4×5 letters |
| `ga_conjunction`, `ga_sextile`, `ga_square`, `ga_trine`, `ga_opposition` | 7×7 | 1 | Aspect glyphs, one color |
| `vesper_calm`, `vesper_pleased`, `vesper_thinking`, `vesper_sleepy` | 32×32 | 2 each (a slow wing-and-blink idle, 1.2 s a frame) | Vesper from the chest up: pale green wings with long tails cropped by the frame, feathery antennae, round reading glasses, a plum cardigan, a mug in `PAPER`. Pleased: eyes closed in a smile, antennae up. Thinking: looking up, a hand to her chin. Sleepy: eyes half shut, steam off the mug |
| `vesper_full` | 48×56 | 2 | The whole of her, for the title and onboarding: wings spread, tails trailing |
| `con_u1` … `con_u8`, `con_p1`, `con_p2` | 24×24 | 1 | Constellations: 5 to 8 stars (`GOLD.light`, 1–2 px) joined by 1 px `GOLD.dark` lines. u1 Lamp, u2 Hearth, u3 Calendar, u4 Letter, u5 House, u6 Bridge, u7 Mountain, u8 Weathervane, p1 Knot, p2 Two Lanterns |
| `con_empty` | 24×24 | 1 | The same slot before it is earned: a few `DUSK.base` dots (a step brighter than a window's fill, so the slot shows) |
| `icon_candle`, `icon_candle_out` | 7×11 | 1 | Checkpoint misses left: lit, and snuffed with a wisp |
| `icon_pause` | 7×7 | 1 | HUD (in the scaffold) |
| `icon_s0` … `icon_s5` | 5×5 | 1 | An item's strength: an empty dot growing to a full gold star |
| `icon_moon0` … `icon_moon7` | 11×11 | 1 | The eight phases, new to waning crescent |
| `icon_fire`, `icon_earth`, `icon_air`, `icon_water` | 9×9 | 1 | Elements, in their ramps |
| `icon_partner`, `icon_friend`, `icon_family`, `icon_colleague` | 9×9 | 1 | A heart, two dots joined, a house, a cup |
| `icon_retro` | 5×5 | 1 | A small "R" with a slash, beside a retrograde planet |
| `icon_lock`, `icon_check`, `icon_dot`, `icon_new` | 7×7 | 1 | Course path and lists; `icon_new` is the unread dot |
| `icon_plus`, `icon_minus` | 7×7 | 1 | Steppers |
| `icon_w0` … `icon_w4` | 9×9 | 1 | The weather inside: clear (a small sun or star), breezy, cloudy, rain, storm (a cloud with one soft bolt in `GOLD`, not alarming) |
| `icon_quill` | 9×9 | 1 | The journal |
| `ui_cursor` | 7×7 | 1 | Menu arrow (in the scaffold) |
| `sky_star0` … `sky_star3` | 1×1 to 5×5 | 2 each (twinkle) | Background stars |
| `fx_glint`, `fx_mote` | 5×5, 3×3 | 3, 2 | A right answer's sparkle; drifting motes around Vesper |

## The wheel

Drawn by `src/ui/wheel.ts` with pixel plotting, at any radius from 40 to 100 px.

- A disc of `NIGHT.dark`, a 1 px outer ring of `PAPER.base`, and a sign band (11 px wide at radius 100, 9 px at 44) holding the twelve sign glyphs, each in its element's color; 1 px spokes at each sign boundary in `NIGHT.light`.
- The rising sign's first degree is at 9 o'clock and signs run anticlockwise, as on a printed chart. Without a birth time, 0° Aries is at 9 o'clock and no house numbers are drawn.
- House numbers 1–12 in the `small` font just inside the band, `DUSK.base` (large wheel only).
- Planet glyphs sit on a ring inside the band at their longitude. Glyphs closer than 11 px along the ring are fanned apart symmetrically, each joined to its true position on the band's inner edge by a 1 px tick.
- Aspect lines cross the centre disc: `TEAL.base` for easy, `ROSE.base` for hard, `GOLD.base` for a conjunction's short arc; dotted when the orb is over half the allowed orb. At most 8 lines.
- **Bi-wheel:** the player's glyphs on the inner ring in slot color 0, the other person's on a second ring outside it in their slot color; only the top five synastry lines are drawn.
- **Focus:** a focused glyph gets a 13×13 `GOLD.light` ring that pulses slowly (1.6 s); everything else on the wheel drops to 60% brightness.
- **Mini wheel** (88 px across, in a reading): no house numbers, no aspect lines unless the card is about an aspect, sign glyphs only for the focused sign and its neighbours when the card is about a sign.

## Sprite sizes
| Thing | Size (px) | Notes |
|---|---|---|
| Glyphs | 9×9 | Tap targets around them are 24×24 on the large wheel; the nearest glyph within 14 px wins |
| Vesper in a reading | 32×32 | Sits right of the mini wheel; her bubble is a `PAPER` panel up to 150 px wide, 3 lines |
| A card | 216 wide | `PAPER.light` body, 1 px `PAPER.dark` edge, a 2 px `PLUM.base` band on the left of each of the three parts with its label (`TRADITION SAYS`, `SAY IT`, `THE SMALL THING`) in the `small` font |
| An option | 216×30 | `PLUM.dark` body, `PLUM.light` edge; pressed `PLUM.base`; right (feedback) `GOLD.dark` body with a `GOLD.light` edge; picked-and-wrong `DUSK.dark` with `DUSK.light` text (dimmed, still readable) |

## Backgrounds
One night sky for every screen (`drawNight(r, t)` in `src/ui/night.ts`): a vertical gradient in four bands from `NIGHT.outline` (top) to `NIGHT.base` (bottom), about 70 stars placed from a presentation rng seeded once (so the sky is the same every visit), a tenth of them twinkling on a 2 to 5 s cycle, and one slow shooting star every 40 to 90 s. On the title, a window frame and a candle stub sit at the bottom edge, 24 px tall.

## Motion and juice
Reactions the juice ticket implements, all gentle:

| Event | Reaction |
|---|---|
| `cardShown` | the card slides up 6 px and fades in over 0.15 s; `page` |
| `cardGraded` right | 5 `fx_glint` sparkles rise from the option; the focused glyph on the mini wheel steps one tint brighter over 0.4 s; `chime` |
| `cardGraded` wrong | the picked option settles 1 px and dims over 0.3 s; `hm`; in a Checkpoint the next candle goes out with a wisp |
| `bookClosed` | the screen dims to 50% over 0.8 s; Vesper `sleepy` |
| `constellationEarned` | on the results screen: the stars appear one by one (0.12 s apart), then the lines draw; `shimmer` |
| a strength reaching 5 | the item's row on the results screen gets a slow gold sweep |

No hit flash, no shake, no hitstop anywhere.

## Typography
The scaffold's **8 px bitmap font** (`'ui'`) and **small HUD font** (`'small'`), unchanged. Sentence case for everything Vesper says and every reading; capitals for buttons, labels and headings. On paper cards text has no drop shadow; on the sky it keeps the 1 px shadow in `NIGHT.outline`. Line height 10 px for `ui`, 7 px for `small`. Wrapping goes through `wrapText()` in `src/gfx/wrap.ts`.

## UI
Windows: `NIGHT.dark` body, 1 px `PLUM.light` border, 1 px `NIGHT.outline` outside it; no gradient. The selected menu row: a `PLUM.base` bar with `ui_cursor` at its left. Buttons as the option style above. HUD: a top row 16 px tall: the progress bar (`TEAL.base` on `NIGHT.dark`, 120 px) at left, candles in the middle when misses count, the pause button at right (hit area 44 CSS px). On tall screens the extra height goes between the wheel and the card and below the options; nothing overlays the card. Tap targets are at least 44 CSS px.

Reading layout at 400 px tall (y from the top of the buffer): HUD 0–16; mini wheel centred at (50, 66), Vesper at (212, 44), her bubble from x 100 to 236, y 62 to 108; the card 12..228 wide from y 116 to 260 for a question (prompt area) or to 352 for a teach card; options from y 266, four rows of 30 px with 3 px gaps (to 395); CONTINUE (a teach card or feedback) is the last 30 px row.

## App icon
The 64×64 icon: the night sky, a gold ring (the wheel's rim) with four sign ticks, and Vesper's face with her glasses in the middle. It is composed in code from the game's sprites (`tools/pwa/icons.ts` → `renderScene()`), with a maskable variant inside the 80% safe zone.
