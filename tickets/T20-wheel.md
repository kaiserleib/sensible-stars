# T20 — The wheel, large and small
Status: done
Wave: 2 · Depends on: T01, T06 · Blocks: T31, T32

## Goal
The chart wheel: the picture of a birth chart, drawn in pixels at any size, single or as a bi-wheel for two people, with hit-testing; and the mini wheel that sits above every card in a reading.

## Owns
- `src/ui/wheel.ts`, `src/ui/wheelGeometry.ts` and tests
- `src/game/wheelview/**`
- `tools/sections/wheel.ts`

Everything else is read-only.

## Read first
- `docs/art-direction.md` → "The wheel" (every rule), Palette (element ramps, slot tints, strength tints), the reading layout
- `docs/tech-stack.md` → `CardFocus` under "Items, groups and cards"; draw z
- `tickets/WAVE2-NOTES.md`: how wave 1's APIs landed
- `src/astro/types.ts`, `src/sim/fixtures.ts`

## Requirements
1. `wheelGeometry.ts`, pure: the angle on screen for a longitude given the chart's orientation (rising sign's first degree at 9 o'clock, signs anticlockwise; 0° Aries at 9 o'clock without a birth time); glyph positions on a ring with the fan-out rule (glyphs closer than 11 px along the ring are spread symmetrically about their mean, preserving order, each keeping a tick to its true position); house-number and sign-glyph positions; aspect line endpoints. All integer pixels.
2. `drawWheel(r, spec)` where `spec` = `{ cx, cy, radius (40..100), chart, other?: chart, tints?: per-body colors, slot?, otherSlot?, aspects?: Aspect[] | SynAspect[], focus?: { bodies, otherBodies, sign, aspect }, mini?: boolean, t, progress?: 0..1 }`. Rings, spokes and lines are plotted pixel by pixel (midpoint circle, Bresenham) into the buffer: no canvas arcs, no anti-aliasing. Sign glyphs in their element colors; planet glyphs in `tints[body]` or `PAPER.light`; unknown placements are not drawn; retrograde planets get `icon_retro` beside them on the large wheel. Aspect lines by tone, dotted over half orb, at most 8. The focus ring pulses on a 1.6 s cycle and the rest dims to 60%.
3. `progress` (the cast animation): 0..0.5 the rings and signs sweep in clockwise; 0.5..1 the planets appear one by one in `BODIES` order. T32 drives it; `1` or undefined is the finished wheel.
4. Bi-wheel: with `other`, the first chart's glyphs on the inner ring in `slot` color and the other's on an outer ring in `otherSlot` color, oriented by the first chart; only the given aspects are drawn, from inner glyph to outer glyph.
5. `wheelHit(spec, x, y)` → `{ body, of: 'chart' | 'other' } | { sign } | null`: the nearest glyph within 14 px, else the sign band segment under the point.
6. Cache the static part of a wheel (rings, signs, spokes) in an offscreen canvas keyed by the spec's static fields, so a frame is a blit plus glyphs. No per-frame allocation in `drawWheel` after the first call for a given spec.
7. `game/wheelview`: a layer at z 20 drawing the mini wheel (88 px across, centre (50, 66) in a reading) for `world.card.card.focus`: the focused person's chart (or the bare zodiac for person −1; a bi-wheel when `other` ≥ 0), the focus rings, the focused sign and its neighbours' glyphs, the aspect line when the card is about an aspect. Glyph tints come from memory: the average strength of the items for that body (`averageStrength` over the items whose `itemBody` is that body; ask the quiz module through its index, and code against its stub signature). When a `cardGraded` is right, the focused glyph's tint steps up over 0.4 s. Between cards it keeps the last wheel.
8. A gallery section: a large wheel for each fixture person, a no-birth-time wheel, a crowded chart (six planets within 20°) to show the fan-out, a bi-wheel, the mini wheel with each kind of focus, and the cast animation scrubbing.

## Tests
Geometry: orientation with and without a birth time; fan-out keeps order, spacing ≥ 11 px and symmetric spread; the stellium case; hit-testing picks the nearest glyph and falls back to the sign. Drawing through a fake renderer or the test canvas: nothing is drawn for unknown placements; at most 8 lines. Wheelview through `createHeadlessGame()`: it reads focus from the card and survives a null card.

## Acceptance criteria
- [x] You looked at every wheel in the gallery (rule 12): glyphs are legible, nothing overlaps in the crowded chart, the bi-wheel's two rings are distinguishable
- [x] `drawWheel` at radius 100 costs under 1 ms a frame after the first (measure in the gallery or a test): 0.25 ms with 8 lines and a focus, 0.18 ms for the bi-wheel, 0.05 ms for the mini, measured by the gallery section in headless Chromium on the build Mac. Not measured on a phone
- [x] The mini wheel follows the card's focus in a running reading (`/?lesson=u1.1&mute`): seen following Virgo, Aquarius and Capricorn. The stub question maker only makes zodiac cards, so body, aspect and pair focus were seen in the gallery and in tests, not in a running reading
- [x] build, test, lint pass; committed (`npm run e2e` passes too)

## Out of scope
The chart and pair screens (T31). The cast sequence (T32).

## Contracts touched
Reads `world.card`, `world.people`, `world.memory`. Listens to `cardShown`, `cardGraded`.

## Contract changes
None to the contracts. `src/game/wheelview/index.ts` keeps `wheelviewModule` and adds exports (`wheelviewSpec`, `MINI_CX`, `MINI_CY`, `MINI_RADIUS`, `STEP_SECONDS`). `src/ui/wheel.ts` and `src/ui/wheelGeometry.ts` are new; neither is exported from `src/ui/index.ts` (import them from their files, as with the stepper).

Where `WheelSpec` differs from the ticket's sketch:
- `chart` may be `null`: the bare zodiac, Aries at 9 o'clock, no glyphs.
- `focus` is `{ bodies?, otherBodies?, sign?, aspect? }` and `focus.aspect` is an `Aspect` object (the line to keep bright), not an `AspectId`. It is drawn even when `aspects` does not list it.
- `slot` and `otherSlot` are slot numbers (`PersonChart.slot`), looked up in `SLOT_TINTS`. On a bi-wheel `tints` is ignored.
- Added: `signs?: 'all' | 'near' | 'none'`, `only?` and `otherOnly?` (draw only these bodies).
- `mini` defaults to true under radius 60.
- Also exported: `castCount(progress, total)`, `focusColor(t)`, `dimmed(color)`, `wheelCacheSize()`, `MAX_ASPECT_LINES`.

## Notes
**For T31 and T32**
- `drawWheel(r, spec)` and `wheelHit(spec, x, y)` take the same coordinates: playfield px, as the renderer's own primitives do. Keep one spec object and change its fields; a frame then allocates nothing. Pass palette colors as tints.
- A spec's `aspects` are drawn only if given: pass `chart.aspects` on My Chart and `synastry(a, b)` on the pair screen. On a bi-wheel an aspect's `a` is a body of `chart` and `b` of `other`, as `synastry` returns them.
- The cast: `progress` 0 to 0.5 sweeps the rings, signs and house numbers in clockwise from 9 o'clock (the disc is there from the start); 0.5 to 1 brings the planets in `BODIES` order, skipping unknown ones. `castCount(progress, 13)` says how many have landed, for timing `drop`. T32 wants 2.4 s of rings and then a planet every 0.15 s: that is `progress = t < 2.4 ? t / 4.8 : 0.5 + (t - 2.4) / (13 * 0.15) / 2`. Aspect lines and focus are held back until `progress` is 1.
- `wheelHit` returns a sign only on the band itself; the empty middle is `null`.

**Calls I made**
- The static cache holds the disc, the two rings, the spokes and the sign glyphs. House numbers are drawn each frame instead (twelve small texts on a patch of disc) so that a fanned glyph's tick passes behind a number rather than through it.
- Dimming is a mix toward the disc color at 60%, not canvas alpha, so the sky never shows through the wheel. The disc itself does not dim. Every dimmed color is cached, so the set of baked glyph sheets stays small.
- The focus ring is a 13 px ring that steps `GOLD.base`, `light`, `hot`, `light` over 1.6 s. A focused sign gets its band segment outlined in the same color, and its glyph in the ramp's `hot` step.
- Ticks are `NIGHT.hot`, not a glyph color: in `DUSK.light` they read as part of a dim glyph. A glyph at its true position keeps a 3 px stub at the band's inner edge on the large wheel and nothing on the mini wheel or on a bi-wheel's inner ring. A glyph that was fanned aside always has a line to its true position (on a bi-wheel's inner ring the line ends in the gap between the rings).
- Aspect lines on a single wheel run between the bodies' true positions on an inner circle; a conjunction is a short gold arc on that circle. On a bi-wheel they run glyph to glyph, stopping 6 px short of each. "Over half orb" uses `ORBS.natal` (plus the luminary bonus) or `ORBS.synastry`; a pair whose orbs were widened is judged against the unwidened table.
- Retrograde marks sit 8 px inside their glyph (toward the centre), where a fanned neighbour can't be.
- Mini wheel signs: all twelve on the bare zodiac; on a chart only the focused sign and its two neighbours, and none when the card names no sign.
- A pair's mini wheel shows only the two bodies in question and the line between them (or each person's Sun, Moon and rising when the card names no body). Two full rings at 88 px are a tangle: the gallery keeps one to show why.
- Before the first card the mini wheel shows the player's chart with nothing in focus. A focus on a person who is not in `world.people` falls back to the bare zodiac.
- Tints: a body with no items (everything, under the stub question maker) keeps `PAPER.light`. After a right answer the focused glyphs show one step brighter (through one half-way color, over 0.4 s) until the next card, which reads memory again. A pair's wheel uses slot colors and does not step.
- Under radius 60 a wheel is laid out as the mini is. A full chart on a mini wheel fits (13 glyphs on a 170 px ring), with little to spare.

**Not verified**
- Nothing was looked at on a phone, and the frame cost is a desktop number.
- A no-allocation frame is by construction (scratch objects, cached layouts and colors), not measured with a profiler.
- The mini wheel beside Vesper and her bubble: T26 is not built, so the reading layout was only seen with the stub card view.
