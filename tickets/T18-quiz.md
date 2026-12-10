# T18 — The question maker
Status: done
Wave: 2 · Depends on: T01, T03, T04, the words tickets · Blocks: T27, T30, T34

## Goal
The pure library that knows which items and teach groups exist for a given set of people, builds the card for any of them, and resolves the course table into the lesson a particular player gets.

## Owns
- `src/game/quiz/**`

Everything else is read-only.

## Read first
- `docs/design.md` → "Items: what the scheduler tracks" (every id, question and option rule), "The course" (the table, the no-birth-time rules, the small-pool rule), "The run: a reading"
- `docs/tech-stack.md` → "Items, groups and cards" and the `game/quiz` row
- `tickets/WAVE2-NOTES.md`: how wave 1's APIs landed
- `src/content/course.ts` (the pattern language is documented at its top), `src/content/zodiac.ts`, `src/sim/types.ts` (`Card`, `CardFocus`, `LessonSpec`), `src/lore` (readings), `src/sim/fixtures.ts`

## Requirements
1. Split into `items.ts` (which items and groups exist), `ask.ts` (question cards), `teach.ts` (teach cards), `course.ts` (specs). Everything is pure and takes `people: readonly PersonChart[]`; the player is the person with id 0.
2. **Items.** `zodiacItems()` (the 125), `personItems(p)` (the table in the design: which kinds for person 0 and for others, only for `known` placements), `pairItems(you, other)` (from `synastry()`), `allItems(people)`. `groupOf(item)` and `groupItems(group, people)` implement "Teach groups" exactly, with the group ids listed there. `itemBody(item)` → the `BodyId` an item is about, or null (the chart screen tints glyphs with it). An item id for something that does not exist for these people is simply not in the lists, and `makeAsk`/`makeTeach` return null for it.
3. **`makeAsk(item, people, rng)`** builds the `Card` for every item kind in the design's three tables: the question text, the right answer, the distractors by the stated rule (for `c.*.sign.*`: the opposite sign, a neighbouring sign, one at random; for `means`: the `short` of three other signs for the same body; for `do`: three from `unhelpful()`; kinds and elements: the others), shuffled with `rng`, `correct` set, `why` (for facts: a one-line restatement; for `means`: the reading's tradition line cut to the limit; for `do` and synastry `do`: the scenario's or reading's own why/small thing), `title`, `sprite` (glyph questions), and `focus`. Questions about another person say `{name}'s`; about the player, "Your". No option may equal another option.
4. **`makeTeach(group, people)`** builds the teach `Card`: zodiac groups from `TEACH` (title, body, small thing; sign cards carry the glyph as `sprite`; sky facts from `SKY_FACTS`), chart groups from `src/lore` (`readPlacement`, `readHouse`, `readAspect`, `readElement`, `readRuler`, `readSynastry`), with `covers` = `groupItems(group, people)` and the right `focus`.
5. **Specs.** `lessonSpec(id, people)`: parse the id (`parseLessonId`), take the unit from `UNITS` or `BRANCH`, expand the patterns for these people, drop groups and items that don't exist, and return a `LessonSpec` (`questions` and `strikes` from `LESSON`; a lesson's `pool` is the items of its own groups plus the items of the unit's earlier lessons' groups; a Checkpoint's is the unit's whole pool; `review` is every item in the pools of earlier units on the same path, and for a branch also `c.0.*`). Null for a lesson that doesn't exist for this chart (unit 5 lesson 3 without a birth time; a branch for an unknown person). `unitLessons(people, person?)` → for each unit on that path, its lesson ids in order ending with the Checkpoint. `tonightSpec(people, memory, today)` → the due items over `allItems`, most overdue first, capped at `TONIGHT.reviewMax`, or null when nothing is due. `stargazingSpec(people, memory)` → every item with strength ≥ 1, endless, `LESSON.stargazingStrikes`.
6. Card text must fit: titles within `LIMITS.title`, asks within `LIMITS.ask`, options within `LIMITS.option`, with a 12-`M` name. Where composed text could overflow (a long name in a question), use the shorter form the design allows ("Their Moon is in…").

## Tests
With `fixturePeople()` and hand-made charts (time known and unknown, a pair with many aspects and a pair with none in orb): the item counts in the design (125 zodiac; 42 for a timed player; 17 for another person; up to 10 a pair); every item in `allItems` yields an ask card with 2–4 distinct options, a valid `correct`, a non-empty `why` and text within limits; every group in every lesson of `unitLessons` yields a teach card whose `covers` are real items; `groupOf(item)` round-trips; every lesson id from `unitLessons` yields a spec with a non-empty pool; no-birth-time charts drop exactly what the design says; determinism for a seeded rng; `tonightSpec` ordering and cap.

## Acceptance criteria
- [x] Every export in the tech-stack row exists
- [x] A property test makes a card for every item and group of three different sets of people and checks limits and option uniqueness
- [x] No text table is read for readings except through `src/lore`
- [x] build, test, lint pass; committed

## Out of scope
Scheduling (T04, T27). Drawing (T21). The words.

## Contracts touched
Reads `src/sim/types.ts`, `src/astro`, `src/lore`, `src/content`.

## Contract changes
- `groupOf(item, people?)`: a second, optional argument. The group of a `c.<P>.house.<planet>` item is the house that planet sits in, which only the chart knows; without `people` that one kind returns null. Every other id resolves from the id alone, as before.
- New exports from `game/quiz`: `zodiacItems()` (the stub already had it; the tech-stack row doesn't list it) and `itemExists(item, people)`.
- `unitLessons` stays a flat `string[]` as the stub had it (each unit's lessons, then its Checkpoint); use `parseLessonId` to split it by unit.
- `tests/wave0.test.ts`: the quiz block's two stub numbers updated (125 zodiac items; four options for `c.0.sign.moon`).
- Nothing changed in `src/sim`, `src/content`, `src/lore` or `src/astro`.

## Notes
Decisions made with nobody to ask:
- **`short`, scenarios and `move` are read from the content tables directly**; `src/lore` exports no way to get them. Every *reading* (a teach card's three parts, and the `why` of `means`, `element`, `ruler` and synastry `do`) comes through `src/lore`. That is how the acceptance box is read as ticked.
- **Full stops are taken off move options.** Every written `right` and `move` ends with a full stop (or a closing quote) and no entry in the unhelpful pools does, so the punctuation gave the answer away. `do` and synastry `do` options are shown without a final full stop.
- **Without a birth time the course leaves the rising sign out altogether**, `g.planet.asc` and `z.planet.asc` included, so unit 1 lesson 2 "teaches the element only" as the design says. `z.planet.asc` is still one of the 125 in `allItems`; the course just never teaches or asks it for that player.
- **An unknown Moon** (no time, and it changed sign that day) drops `g.c.0.moon` but keeps the Moon's planet card.
- **Titles of questions never carry the answer**: "YOUR MOON", not lore's "YOUR MOON IN CAPRICORN"; glyph questions are "THE SIGNS" / "THE PLANETS". Teach cards use lore's title when it fits `LIMITS.title` and 30 characters, else a shorter one (synastry: "YOUR SUN, THEIR RISING").
- **Focus avoids giving the answer away** where that was cheap: no `sign` on a glyph question, no `aspect` on "make a..." questions (the line on the wheel would be the answer). A `c.<P>.sign.<body>` question does ring the body, which shows its sign to anyone who can read the wheel; T20/T21 may want to hide the mini wheel's sign band for those.
- **Long names:** every composed ask and why is tried with the name first and falls back to "their" ("Your Sun opposes their rising sign. Vesper suggests...") when twelve `M`s would overflow. In practice the named form fits nearly everywhere.
- "..." is three full stops and "degrees" is spelled out: text is ASCII only.
- `z.opposite` never offers the sign itself as a wrong option.
- `tonightSpec().questions` is the size of the pool, as the stub had it. The design also says tonight's review ends "after 15 questions": T27 owns that rule (`TONIGHT.reviewMax`).
- `stargazingSpec` falls back to every item when nothing has been met, so a dev link on a fresh save has something to ask.
- A `review` list leaves out anything already in the lesson's own pool.

For later tickets:
- **T27:** `lessonSpec` returns null for a lesson that doesn't exist for this chart; `makeAsk` / `makeTeach` return null for an id that doesn't exist. A pool smaller than `LESSON.minPool` is yours to fill from `review` (a pair with nothing in orb has a 4-item "two of you" unit; `p<P>.2.2` doesn't exist for it).
- **T27 / T30:** a player with planets in more than six houses has `c.0.house.*` items whose group is in no lesson (the design caps the cards at six), so those are asked in unit 5 without a teach card first. `groupOf` still names their group and `makeTeach` still makes the card, if the director wants to show it on first meeting.
- **T31:** `itemBody` is the last part of the id when that is a body, so it is null for aspect, element and ruler items.
- **Words:** 62 of the 96 scenario `right`s end in quoted speech against 4 of 60 pool entries, so "the one with a question in quotes" is often the right answer. Worth evening out in the pools.
- "Most of your planets are in..." is the design's wording, but the dominant element is often three or four of ten. The `why` gives the real counts.

Not verified: nothing here draws, so nothing was looked at on screen. The cards were read as text (a dump of one card per kind, including a twelve-`M` name), and build, test, lint and the e2e smoke pass.
