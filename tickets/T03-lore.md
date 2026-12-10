# T03 — Lore: turning a chart into words
Status: done
Wave: 1 · Depends on: T00 · Blocks: T18, T31, T33

## Goal
The pure library that composes what the app says about a chart from the text tables: the three-part reading for any placement, house, aspect or pair, and tonight's sky. Screens and the question maker never read the text tables for readings directly; they ask lore.

## Owns
- `src/lore/**`

Everything else is read-only.

## Read first
- `docs/design.md` → "Readings: the three-part card", "The tables", "Tonight's Sky", "Vesper's rules"
- `docs/tech-stack.md` → the `src/lore` row
- `src/content/types.ts`, `src/content/zodiac.ts`, `src/content/limits.ts`, `src/sim/fixtures.ts`

## Requirements
1. `Reading { title, tradition, affirmation, smallThing }`. Every function is pure, takes `PersonChart`s (never a save), and returns text with `{name}` already filled. The text tables are stubs while you work (`STUB …` strings): build and test the composition, not the words.
2. `readPlacement(p, body, viewer: 'self' | 'other')`: inner bodies from `INNER[body][sign]` (`tradition` and `smallThing` for `self`; `traditionOther` and `care` for `other`); outer bodies from `OUTER`; `mc` borrows the affirmation and small thing of `OUTER.saturn[sign]` and `node` those of `OUTER.jupiter[sign]`, with a tradition line composed from `BODY_FACTS[body].stands` and the sign's name. Returns null when the placement is not `known`. Titles: `self` → "YOUR MOON IN CAPRICORN"; `other` → "{NAME}'S MOON" (capitals). Every title fits `LIMITS.title` with a 12-character name.
3. `readHouse(p, house)`: one sentence per planet in that house from `HOUSES.inHouse[planet]` + the theme; with three or more planets, one sentence naming them all. Affirmation and small thing from `HOUSES.houses[house - 1]`. Null when houses are unknown or the house is empty.
4. `readAspect(p, aspect)`: "Your {noun a} and your {noun b} {phrase}." then "Tradition calls this a {kind}: {feel}." The phrase and affirmation variants are picked by a stable hash of the two body ids (not rng). The small thing is `ASPECT_TEXT.smallThing[aspect.b][aspect.tone]`.
5. `readElement(p)` and `readRuler(p)`: composed from `TEACH.element[dominant]`, the counts, and for the ruler the ruling planet's own reading. `readRuler` is null without a birth time.
6. `readSynastry(you, other, aspect)`: `SYNASTRY[synKey(a, b)][tone]`; `smallThingPartner` replaces `smallThing` when `other.kind === 'partner'` and it exists. Title like "SQUARE: YOUR MARS, THEIR MOON", within `LIMITS.title`.
7. `tonightReading(sky, you, day)`: steps 2 to 6 of "Tonight's Sky" exactly, including both index formulas and the kind tables; `transit` is the heaviest from `transits(sky, you.chart)` or null. `transitLine` reads "{Planet} {verb} your {natal noun}". `small` is `{ id: '<kind>.<n>', kind, text }`; `smallThingText(id)` returns the text for a saved id (or an empty string for an unknown one).
8. `placementLine(pl)` → "Capricorn 14°" plus ", 6th house" when known and " R" when retrograde (ASCII: write the degree as "14 deg" if the font lacks `°`: check `src/gfx/font.ts`). `aspectLine(aspect, names?)` → "Sun square Saturn (2.1)". `unhelpful(kind: 'self' | 'other', rng, n)` → `n` distinct strings from the matching pool.
9. Export a `TonightReading` type. Keep the stub's exports and signatures; where the stub's shape was wrong for the design, fix it and list the change.
10. The journal's prompt: `journalPrompt(sky, you, day)` → `{ id, text }` per `docs/design.md` → "The journal" step 3 (even days from the phase group of `sky.phase`: phases 0–1 `new`, 2–3 `waxing`, 4–5 `full`, 6–7 `waning`; odd days from the player's natal Moon sign, falling back to the phase group when the Moon's sign is not `known`; the index formula), `nextJournalPrompt(id)` → the next prompt in the same set, wrapping, and `journalPromptText(id)` (empty string for an unknown id). Text from `JOURNAL_TEXT` in `src/content/journal.ts`. Test the alternation, the fallback, the wrap and determinism.

## Tests
With hand-made charts (`chartFromLongitudes`, `fixturePeople()`): each function returns the right table rows for known placements and null for unknown ones; `{name}` never survives in output; titles fit their limit for a 12-`M` name; `tonightReading` is the same for the same day and chart and differs across days; the small-thing kind follows the transit planet, and the Moon's element on a quiet sky; the affirmation index formula; `unhelpful` never repeats within a draw and is deterministic for a seed; partner override.

## Acceptance criteria
- [x] Every export in the tech-stack row exists
- [x] No function touches the DOM, a clock or `Math.random()`
- [x] The tests above pass against the stub tables and will not break when real words land (they assert structure, not wording)
- [x] build, test, lint pass; committed

## Out of scope
Writing any reading text (the words tickets). Cards and questions (T18). Drawing (T11).

## Contracts touched
Reads `src/astro/types.ts`, `src/sim/types.ts`, `src/content/types.ts`.

## Contract changes
All in `src/lore` (the stub's exports and signatures are otherwise kept) plus one test file outside it:

- `readPlacement` titles for `self` now carry the sign ("YOUR MOON IN CAPRICORN"; the stub said "YOUR MOON"), as the ticket asks.
- `placementLine(pl)` no longer starts with the body's name: "Cancer 5 deg, 11th house" (the stub said "Sun in Cancer 5, 11th house"). It returns an empty string for a placement that is not `known`.
- `aspectLine` ends with the orb: "Sun square Saturn (2.1)", and with names "Your Mars squares Sol's Moon (2.1)".
- `readSynastry` titles are "SQUARE: YOUR MARS, THEIR MOON" (the stub used `aspectLine` with names).
- `readAspect` titles and `readSynastry` titles call the rising sign "RISING", not "RISING SIGN".
- Added: `readElement(p, viewer = 'self')` takes an optional viewer (the `c.<P>.element` item exists for everyone); `fitSentences(lead, body, limit)` is exported.
- `tests/wave0.test.ts`: two expectations updated for the title and `placementLine` changes above.

## Notes
Decisions made without the user (away):

- **No degree sign.** `src/gfx/font.ts` has no `°`, so `placementLine` writes "14 deg".
- **Where the R goes.** The ticket lists the house before the " R"; I put the R straight after the degree ("Scorpio 5 deg R, 5th house") because "5th house R" reads as if the house were retrograde. One line to swap in `placementLine` if the other order is wanted.
- **Composed traditions are fitted to the card.** `readElement` is a counts sentence ("Four of your ten planets are in water signs. The rest: 3 earth, 2 air, 1 fire.") followed by as many whole sentences of `TEACH.element[dominant].body` as still fit `LIMITS.tradition` (a teach body may be six lines, a tradition four). `readRuler` does the same with "{Planet} rules {Sign}, your rising sign, so {Planet} leads your chart." and the ruling planet's own tradition; its affirmation and small thing are the ruling planet's. So T16 gets the most out of an element card by putting the point in its first sentence or two.
- `readElement`'s affirmation is `AFFIRMATIONS[dominant][sunSignIndex mod 24]` (stable per chart); its small thing is the teach card's, or empty when it has none.
- **`mc` and `node`:** "The Midheaven stands for what you are known for. Yours is in Gemini, a mutable air sign." For someone else, "Sol's is in ...". The first sentence keeps the generic "you" of `BODY_FACTS.stands`.
- **Outer bodies for `other`:** `OUTER` has no `traditionOther` or `care`, so a reading of someone else's Jupiter to Pluto (and their `mc`/`node` advice) is the second-person text under a "{NAME}'S JUPITER" title. No lesson item uses these; T31 may prefer not to show outer-planet cards for other people.
- **`readHouse`** counts the ten planets only (not `asc`, `mc`, `node`). Three or more: "Your Sun, Moon and Venus are all in your 4th house: home and family."
- **`readAspect`** hashes the two body ids in sorted order (`hashSeed` from `engine/rng`), so A-B and B-A get the same phrase and affirmation; the affirmation uses different bits from the phrase. "Tradition calls this an opposition" gets its "an".
- **Quiet sky:** the design gives no index for the quiet line; it is `day mod 6`.
- Every index formula uses a never-negative remainder and the table's real length (24, 15, 12, 3 today), so a short table cannot index out of range.
- Ids are parsed strictly: `smallThingText('rest.')`, `journalPromptText('moon.capricorn.')` and `nextJournalPrompt('phase.new.x')` are unknown ids, not row 0.
- `unhelpful` removes duplicate strings from the pool before drawing.

Not verified: nothing here draws, so there was nothing to look at. The limit checks for composed text (`readElement`, `readRuler`, the `mc`/`node` line, the many-planets house line) run against STUB tables, which are short; `fitSentences` is tested on its own with long text. The one- and two-planet house sentences are not fitted: they rely on T16 keeping `inHouse` phrases short (two of them plus two themes must fit four lines).
