# Wave 2 notes: how wave 1 landed

Everything in wave 1 is merged. Read the Notes section of any ticket you build on; this page is the short version. `tickets/WAVE1-NOTES.md` still applies (fixtures, days, flow, dev flags, the content checker).

## The chart (`src/astro`, T01)
Real now. `castChart`, `chartFromLongitudes` and `skyAt` share one `buildChart`. `synastry(a, b)` returns at most five, heaviest first, and its last-resort fill-ins have `weight: 0`. Unknown placements (`known: false`) are skipped by aspects and balance counts. About 0.4 ms a chart.

## Places (`src/places`, T02)
10,224 cities. `searchCities(query, limit = 6)`, `placeOf(city)`, `manualPlace(lat, lon, offsetMin)`, `normalize(s)`. The table is about 170 KB gzipped: **load it with a dynamic `import('../places')` when the place field is first focused**, never from a static import in a scene. 42 groups of far-apart cities share a name and region, so when two results read the same, show their coordinates. Manual entry is a fixed UTC offset: the form should say that daylight time is the player's to account for.

## Lore (`src/lore`, T03)
- Self titles carry the sign ("YOUR MOON IN CAPRICORN"); another person's are "{NAME}'S MOON".
- `placementLine(pl)` has no body name: "Cancer 5 deg, 11th house", " R" after the degree. Prepend the body's name where you need it. Empty string for an unknown placement.
- `aspectLine(a)` → "Sun square Saturn (2.1)"; with names → "Your Mars squares Sol's Moon (2.1)".
- `OUTER` has no text about another person: someone else's Jupiter to Pluto, `mc` and `node` would read "you" under a "{NAME}'S JUPITER" title. **Do not show those cards, or ask those items, for anyone but the player** (the item tables in the design already leave them out for other people).
- `journalPrompt` indexes on `floor(day / 2)` (changed at merge so every prompt comes round).

## The scheduler (`src/game/srs`, T04)
`weightSeen` applies to strength exactly 1. `drawItem` spends exactly one rng value for a non-empty pool, none for an empty one; `requeue` spends none if the item is already queued. `dueRequeue` returns the longest-queued item that has come due. `applyTeach` does not count as `seen`. Exported too: `weightOf`. `Asked` is `{ counts, right }`.

## The save (`src/meta`, T05)
Every wrapper in the T05 ticket exists in `src/meta/index.ts`. Things to know:
- `peopleCharts()` is `[]` until a player exists. `GameScene` falls back to `fixturePeople()` for now (marked `STUB (T32)`).
- **Nothing records a reading yet**: `GameScene` still calls the stub `recordRun`. T30 (wave 3) replaces it with `recordLesson(summarize(w, completed), w.memory, today())` and passes `memory: getMemory()` into the game.
- "Never" is `-1` for `streak.day`, `tonight.day`, `journalDay`.
- `addPerson` returns the id or -1; `updatePerson` and `deletePerson` return a boolean. A birth edit removes that person's whole `p<id>.` branch from progress.
- Settings are `music`, `sfx`, `haptics`, `clock24`.
- The journal lives apart: `src/meta/journal.ts` (pure) and `src/meta/journalStore.ts` (T37). `listPages()` and `recentPages()` return promises; `pageFor(day)` is synchronous over months already loaded; `loadPage(day)` reads. Nothing calls `loadJournal()` at boot yet (T39).

## Art (T06, T07)
- **Tinting:** `r.sprite(id, x, y, { tint: '#rrggbb' })` draws every opaque pixel in that color. Glyphs are white and meant to be tinted. Pass palette colors (`STRENGTH_TINTS`, `SLOT_TINTS`, a ramp step), never a color blended per frame: each new color bakes a sheet that is kept.
- `CONSTELLATION_STARS`, `CONSTELLATION_LINES`, `CONSTELLATION_IDS`, `CONSTELLATION_SIZE` from `src/art`. Stars are in the order they should appear; a `big` star is a 3×3 plus.
- `icon_life` (the scaffold's heart) is still registered only because the stub HUD draws it: T28 deletes it with the stub.
- Vesper: `vesper_calm|pleased|thinking|sleepy` (32×32) and `vesper_full` (48×56), two frames each: draw with `frame: Math.floor(t / 1.2) % 2`. Her moods read by silhouette at 1×. Her antennae are faint on paper: keep her on the night sky, or put a dark disc behind her.

## Sound (T08, T09)
Seventeen sfx ids as in the design. `breath_in`, `breath_out` and `cast` are limited to one voice. Ten `drop`s in a row must be at least 30 ms apart; pitch them up G major pentatonic to sit on `cast`. Songs: `theme`, `reading`, `nightcap`. Nobody has heard any of it yet.

## Theme and widgets (T10, T11, T12)
- `drawNight(r, t, opts?)`, `drawSill`, `SILL_H` from `src/ui` (via `draw.ts`); `drawBackdrop` already draws the sky. Windows, buttons, the select bar and the logo are re-themed. Nothing blinks.
- `src/ui/reading.ts`: `layoutReading(parts, width = 216)`, `drawReading(r, x, y, layout, { reveal?, height? })`, `drawPaper`, `drawTextBlock`, `drawCardSprite`, `wrapRows`. A reading at the limits is 145 px tall.
- `src/ui/option.ts`: `drawOption(r, rect, text, state, { sprite?, align? })`, states `idle|pressed|right|wrong|dim|locked`; `optionRects(count, top, opts?)` returns `MenuItem`s (`option.0`…). A wrong option's text is `DUSK.light` (changed at merge so it stays readable).
- `src/ui/scroll.ts`: `ScrollList`. `pointer(e)` returns the tapped row on the event that completes a tap; `rowAt(x, y)` is geometry only. `begin(r)` / `end(r)` clip. **Scenes get no wheel events**: a screen with a list listens for `wheel` itself.
- `src/ui/textField.ts`: `openTextField(...)` / `TextField` (`multiline: true` for a textarea, `autocapitalize`), `viewportHeight()`, `nameFilter`. **Call `open()` straight from the tap handler** (a menu `activate`), not through `later()`: phones raise the keyboard only inside a gesture. If you open on pointer-down, `preventDefault()` that event. Don't draw the value on the canvas while `isOpen`; call `layout()` every frame; rects are buffer px. Blur does not close the field: `onBlur` fires and you decide.
- `src/ui/stepper.ts`: `Stepper` (horizontal, or `vertical: true` with plus above and minus below: three horizontal steppers don't fit a date across 240 px), `daysInMonth`. `src/ui/toggle.ts`: `Toggle`. Import these three from their files (they are not in `src/ui/index.ts`).

## Words
All text tables are real. Things the code tickets rely on:
- **Scenarios (T17):** every `ask` opens "Your Moon is in Aries and …" / "{name}'s Moon is in Aries and …"; `{name}` appears only in the `ask`. Pool entries are mostly two lines, a third with quoted speech, so shape doesn't give the answer away.
- **Synastry (T22, T23):** `{name}` appears in `smallThing`, `smallThingPartner` and most `move`s: always `fill()` it, including when a `move` is a quiz option.
- **Readings:** within one body the twelve `short`s are distinct, but every rising `short` starts "Comes across" and the slow planets' follow one pattern per planet: **never mix bodies among a question's options.**
- **Teach cards (T16)** have no title of their own: show the sign's, planet's or aspect's name and glyph above the body. House cards are prose, three sentences.
- **Vesper (T25):** `pickLineAvoiding(set, rng, last)`; the caller remembers `last` per set. Two `checkpointPass` lines mention a new constellation and one "the next shelf": use `checkpointPass` only on a first pass that awards one, and not after the last unit (use `lessonEnd` there).
- **Daily (T24):** each Moon `mood` already names its sign. A small thing's id is its position: never reorder.
- **Journal (T38):** `JOURNAL_TEXT` with 6/6/4/2 Vesper lines.
