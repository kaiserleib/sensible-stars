# T18 — The question maker
Status: todo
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
- [ ] Every export in the tech-stack row exists
- [ ] A property test makes a card for every item and group of three different sets of people and checks limits and option uniqueness
- [ ] No text table is read for readings except through `src/lore`
- [ ] build, test, lint pass; committed

## Out of scope
Scheduling (T04, T27). Drawing (T21). The words.

## Contracts touched
Reads `src/sim/types.ts`, `src/astro`, `src/lore`, `src/content`.

## Contract changes
*(Filled in by the implementer.)*

## Notes
*(Filled in by the implementer.)*
