# T20 — The wheel, large and small
Status: todo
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
- [ ] You looked at every wheel in the gallery (rule 12): glyphs are legible, nothing overlaps in the crowded chart, the bi-wheel's two rings are distinguishable
- [ ] `drawWheel` at radius 100 costs under 1 ms a frame after the first (measure in the gallery or a test)
- [ ] The mini wheel follows the card's focus in a running reading (`/?lesson=u1.1&mute`)
- [ ] build, test, lint pass; committed

## Out of scope
The chart and pair screens (T31). The cast sequence (T32).

## Contracts touched
Reads `world.card`, `world.people`, `world.memory`. Listens to `cardShown`, `cardGraded`.

## Contract changes
*(Filled in by the implementer.)*

## Notes
*(Filled in by the implementer.)*
