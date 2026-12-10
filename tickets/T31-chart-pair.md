# T31 — My Chart and The Two of You
Status: todo
Wave: 3 · Depends on: T03, T05, T11, T20 · Blocks: T34

## Goal
The two screens where a player looks at a chart: their own (or anyone's) wheel with a reading behind every glyph, and the bi-wheel for a pair with the aspects between them.

## Owns
- `src/scenes/ChartScene.ts`, `chartModel.ts`, `PairScene.ts`, `pairModel.ts` and tests

Everything else is read-only.

## Read first
- `docs/design.md` → "Screens and flow" (My Chart, The two of you), "Synastry", "Vesper" (`aboutPerson`, `unknownTime`)
- `docs/art-direction.md` → "The wheel", Palette (strength tints, slot tints)
- `tickets/WAVE3-NOTES.md`: how the earlier waves' APIs landed
- `src/ui/wheel.ts` (T20), `src/ui/reading.ts`, `src/ui/scroll.ts` (T11), `src/lore` (T03), `src/meta` (T05), `src/game/quiz` (`itemBody`, `personItems`), `src/game/srs` (`averageStrength`)

## Requirements
1. `chartModel.ts`, pure: for a `PersonChart` and a memory: the rows of the placement list (glyph, body name, `placementLine`, the body's tint from the average strength of its items; unknown placements listed last as "needs a birth time"), the rows of the aspect list (`aspectLine`, tone), the balance line ("Fire 4 · Earth 2 · Air 3 · Water 1" in ASCII), and `readingFor(selection)` → the `Reading` from lore for a body, a house, an aspect, the element or the ruler.
2. `ChartScene` (`flow.chart(personId = 0)`): the person's name and kind at the top (for the player, "MY CHART"); the large wheel (200 px) with tints and aspect lines; under it two tabs, PLACEMENTS and ASPECTS, each a `ScrollList`. Tapping a glyph on the wheel or a row selects it: the wheel focuses it and a paper card slides up from the bottom with the three-part reading (`viewer` is `self` for the player and `other` for anyone else, so another person's card shows `traditionOther` and `care`), with CLOSE. Arrow keys step through bodies. On tall screens the lists get the extra height.
3. The first time another person's chart opens, Vesper appears with a line from `aboutPerson` (once, via `hasSeen`/`markSeen`). A chart with no birth time shows one dim line under the wheel from `unknownTime` and an ADD A BIRTH TIME link to the form.
4. `pairModel.ts`, pure: `synastry(you.chart, other.chart)` → rows ("Your Mars square {name}'s Moon", tone, weight as one to three dots) and `readingFor(aspect)` via `readSynastry`.
5. `PairScene` (`flow.pair(personId)`): "YOU AND {NAME}"; the bi-wheel (radius 96) with the top five lines; the list of aspects; tapping one focuses both glyphs and shows its three-part card. Under the list, always, one dim line: "A chart explains a style. It never excuses a behaviour." If either chart lacks a birth time, a line says which aspects that leaves out.
6. Both screens show the night sky, BACK at the top left (and `Esc`), and expose their tappable rows through `__scene.items()` for e2e.

## Tests
The models with `fixturePeople()` and a no-birth-time chart: row counts and order, tints from a hand-made memory, the reading chosen for each kind of selection (self and other), the pair rows and wording with the bodies either way round, the line about a missing birth time.

## Acceptance criteria
- [ ] You looked at both screens in a browser at 400 and 520 tall, tapped a glyph and a row on each, and read the cards (rule 12)
- [ ] Another person's chart never shows second-person text about them (it uses `traditionOther` and `care`)
- [ ] build, test, lint pass; committed

## Out of scope
The wheel itself (T20). Editing people (T29). Lessons about a chart (T27).

## Contracts touched
None.

## Contract changes
*(Filled in by the implementer.)*

## Notes
*(Filled in by the implementer.)*
