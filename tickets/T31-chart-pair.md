# T31 — My Chart and The Two of You
Status: done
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
- [x] You looked at both screens in a browser at 400 and 520 tall, tapped a glyph and a row on each, and read the cards (rule 12)
- [x] Another person's chart never shows second-person text about them (it uses `traditionOther` and `care`)
- [x] build, test, lint pass; committed

## Out of scope
The wheel itself (T20). Editing people (T29). Lessons about a chart (T27).

## Contracts touched
None.

## Contract changes
None to the contracts. Two files outside the four named in Owns, both new, neither touched by another ticket:
- `src/scenes/chartShared.ts`: what the two screens share (`WheelScreen`, the base scene; `CardPanel`, the sliding card; the row plate). It is a scene helper, not a contract.
- `tools/sections/chart.ts`: the gallery section "My Chart and The Two of You".

`__scene.items()` on these two screens returns the buttons and then the rows on screen now (`WheelScreen.menuItems()` adds them); the hook's shape is unchanged.

## Notes
**What is where**
- `chartModel.ts`: `placementRows(p, memory)`, `summaryRows(p)`, `aspectRows(p)`, `balanceLine(p)`, `bodyTints(p, memory)`, `readingFor(p, sel)`, `focusBodies`, `cardGlyph`, `stepRow`, `sameSelection`, `chartHeading`, `viewerOf`. A `ChartSelection` is a body, a house, an aspect, the element or the ruler.
- `pairModel.ts`: `pairRows(you, other)`, `readingFor(you, other, aspect)`, `rowForBody`, `missingTimeLine`, `leftOut`, `weightDots`, `STYLE_LINE`, `pairHeading`.
- Item ids for e2e. Chart: `back`, `tab.placements`, `tab.aspects`, `addTime` (only without a birth time), `close` (only while a card is up), and rows `row.body.<body>`, `row.element`, `row.ruler`, `row.house.<n>`, `row.aspect.<a>-<b>`. Pair: `back`, `close`, `row.aspect.<a>-<b>`. Only rows on screen and not under the card are listed, so scroll first (the mouse wheel works) and wait about 200 ms after CLOSE for the card to slide away. Glyphs are not items: find one with `wheelHit(scene.spec, x, y)`.

**Calls made while the user was away**
- **Rows are 33 px tall** (44 CSS px, as the wave notes ask), two lines each. At 400 tall that shows four and a half placements under the 200 px wheel; at 520, eight. The list scrolls by drag, flick and mouse wheel.
- **The balance line uses commas**: "Fire 4, Earth 2, Air 3, Water 1". The font has no middle dot.
- **The element, the ruler and the houses** have no glyph on the wheel, so they are rows at the end of PLACEMENTS: "Mostly water" for anyone; "Chart ruler" and one row per house that holds a planet for the player only (their cards say "you"). Placements that need a birth time come after those, dim and not tappable.
- **Someone else's chart** has cards for Sun, Moon, rising, Mercury, Venus, Mars and the element only. Their slow planets, Midheaven, node and natal aspects are listed and can be tapped: the wheel focuses them and no card comes up (those rows have no `>` mark). A test checks every case returns no card.
- **A body with no items of its own** (Midheaven, node, another person's slow planets) is tinted by the average strength of the whole chart, so it doesn't sit brighter or dimmer than the rest for ever.
- **Tapping what is already selected puts it down.** `Esc` closes the card first, then leaves. BACK goes to the title from the player's chart and to People from anyone else's and from the pair.
- **Keys:** left and right step through the rows of the tab that is showing (bodies on PLACEMENTS, aspects on ASPECTS and on the pair); up and down walk the buttons in order, because the two tabs sit side by side and spatial navigation never reached the second.
- **Vesper's hello** over someone else's chart is a window at the bottom of the screen; any tap or key puts it away. Her line, and the `unknownTime` line, are picked from a seed of the person and the day, so they hold still through a day.
- **The `unknownTime` line is in the small font** (capitals), to leave the list room at 400 tall.
- **Pair rows** say "Your Mars squares Sol's Moon" (lore's `aspectLine` with names, the verb form), with the orb in its own column under the dots. Dots: weight under 0.4 is one, under 0.7 two, else three (`DOT_STEPS` in `pairModel.ts`; it belongs in `src/content` if anyone wants to tune it).
- **A glyph on the bi-wheel** stands for the heaviest aspect it is part of; a glyph in none does nothing.
- **The line about a missing birth time** follows the style line in the same small block under the list: "Sol's chart has no birth time, so aspects to Sol's rising sign are left out." It names the Moon too when the Moon changed sign that day.
- **Nobody to show** (`?scene=chart` on a fresh save, which the smoke test does): the screen stays up with one line and BACK instead of bouncing, so `tapItem(page, 'ChartScene', 'back')` still works.

**Checked**
- Both screens in Chromium through the dev server at 400 and 520 tall, by touch: a glyph and a row on each, the element, ruler, house and aspect cards, Sol's cards and no-card rows, the first-visit hello (and its absence on the second visit), a chart with no birth time and ADD A BIRTH TIME into the form, the pair with and without a birth time. No console errors.
- build, test (1082), lint, and the e2e smoke suite (8) pass.

**Not checked**
- A real phone. Tap sizes and the drag scroll were only driven by Playwright's touch.
- Sound: every run was muted.
- A name at the full twelve characters in the pair heading ("YOU AND " plus twelve wide letters) was not looked at; "YOU AND MUM O'NEIL" fits with room.
- A pair with a zero-weight fill-in aspect was not looked at on screen (the model gives it one dot).

**For later tickets**
- T34: the `?save=all` save needs people for `?scene=chart` and `?scene=pair` to show anything.
- T36: an e2e for these screens can use the item ids above.
