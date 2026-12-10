# T16 — Words: houses, aspects, teach cards, sky facts
Status: todo
Wave: 1 · Depends on: T00 · Blocks: T18

## Goal
The connective tissue: the twelve houses, the words natal aspects are composed from, the teach cards for the zodiac units, and the ten sky facts of unit 8, where the app says most plainly what astrology is and isn't for.

## Owns
- `src/content/readings/houses.ts`, `src/content/readings/aspects.ts`, `src/content/teach.ts`, `src/content/skyfacts.ts`

Everything else is read-only.

## Read first
- `docs/design.md` → "Vesper's rules", "Readings: the three-part card", "The tables", "Zodiac facts"
- `tickets/README.md` → "Rules for the words tickets" (binding, with a worked example)
- `src/content/types.ts`, `src/content/limits.ts`, `src/content/zodiac.ts`, `tests/content-rules.test.ts`

## Requirements
1. `HOUSES`: for each house an `affirmation` and a `smallThing` that fit its theme in `HOUSE_THEMES`; `inHouse` for each planet, a phrase that the theme completes: "Your drive goes into" + "work, health, daily routine." reads as a sentence for all 10 × 12 combinations (check a sample of 20 aloud).
2. `ASPECT_TEXT`: keep `noun` and `verb` as they are unless one reads badly in "Your {noun a} and your {noun b} {phrase}." (nouns are at most 12 characters); two `phrase`s per kind ("work as one", "help each other along", "rub against each other", "flow together", "pull in opposite directions": yours, in that spirit); four affirmations per kind; a `smallThing` for each of the 13 bodies in each tone (easy: use the gift on purpose; hard: the practice that eases the friction).
3. `TEACH`: a `body` (six lines at most) and, where it helps, a `smallThing` for each sign (its element, mode and ruler in plain words, what the sign is known for, and its season), each element (the three signs and what they share), each mode (the four signs; cardinal starts, fixed sustains, mutable adapts), each planet and the rising sign (what it stands for, and how to find it in your chart), the four house cards (three houses each, one line per house), and each aspect (the angle, the feel, and one sentence on what to do with it).
4. `SKY_FACTS`, ten, in this order: 0 what a transit is (weather, not events); 1 the Moon changes sign about every two and a half days (moods have tides; check in with yourself); 2 new Moon (a quiet start: pick one small intention); 3 full Moon (things feel loud: sleep, not decisions); 4 what retrograde means (an apparent backward loop; a time to review); 5 Venus or Mars retrograde (re-think, don't re-do: no dramatic texts to old flames); 6 the Saturn return near age 29 (check which commitments still fit, one at a time); 7 eclipses (astronomy first: a shadow; tradition says endings and beginnings; the sensible answer is to not make them happen on purpose); 8 what a chart can't do (it can't predict, diagnose or decide; it is a mirror for reflection, and if things are heavy, people help: a friend, a doctor, a counsellor); 9 Mercury retrograde (the ancient remedy: re-read it before you send it). Each has `title`, `body`, `ask`, `right`, three `wrong` and `why`. The wrong answers are the superstitious ones ("Cancel all plans", "Blame Mercury") and stay gentle and funny, never mocking the player.
5. Sky fact 8 is the app's honesty in one card. Write it with care: warm, not a disclaimer.

## Tests
`npx vitest run tests/content-rules.test.ts` passes for your table with no `STUB` strings left in your file. Add the duplicate check your requirements ask for beside your file.

## Acceptance criteria
- [ ] All four tables complete
- [ ] Twenty sampled planet-in-house sentences read as natural English (list them in Notes)
- [ ] Each sky fact's right answer is the grounded one and each wrong answer is recognisably the superstition
- [ ] No string in your file starts with `STUB`
- [ ] You re-read every entry against Vesper's rules after writing it, and list in Notes any you were unsure of
- [ ] build, test, lint pass; committed

## Out of scope
Readings for planets in signs (T13–T15). Composition code (T03).

## Contracts touched
Reads `src/content/types.ts`. No code contracts.

## Contract changes
*(Filled in by the implementer.)*

## Notes
*(Filled in by the implementer.)*
