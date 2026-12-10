# T16 — Words: houses, aspects, teach cards, sky facts
Status: done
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
- [x] All four tables complete
- [x] Twenty sampled planet-in-house sentences read as natural English (list them in Notes)
- [x] Each sky fact's right answer is the grounded one and each wrong answer is recognisably the superstition
- [x] No string in your file starts with `STUB`
- [x] You re-read every entry against Vesper's rules after writing it, and list in Notes any you were unsure of
- [x] build, test, lint pass; committed

## Out of scope
Readings for planets in signs (T13–T15). Composition code (T03).

## Contracts touched
Reads `src/content/types.ts`. No code contracts.

## Contract changes
None. No shape, signature or shared file changed. `ASPECT_TEXT.noun` and `.verb` are kept exactly as wave 0 left them. One file was added beside the tables: `src/content/t16.test.ts`.

## Notes
**What was written.** `HOUSES` (12 affirmations, 12 small things, 10 planet phrases), `ASPECT_TEXT` (10 phrases, 20 affirmations, 26 small things), `TEACH` (39 cards; small things on the four element cards and the three mode cards) and the ten `SKY_FACTS`. No file imports `stub.ts` any more.

**Calls made while the user was away.**
- **House cards are prose, not one line per house.** The content checker rejects a line break inside a string (`\n` is not printable ASCII to it), so each card is three sentences, one per house, each starting with the ordinal and the theme exactly as `HOUSE_THEMES` words it.
- **Teach small things only where they help:** elements and modes. Sign cards teach facts; a planet card is followed at once by the player's own reading, which has a small thing; aspect and house cards are followed by composed cards that have one.
- **Sign cards also name the opposite sign**, because `g.sign.<sign>` covers `z.opposite.<sign>` (design.md, "Teach groups") even though requirement 3 does not list it. Dates are written "Mar 21 to Apr 19", matching `SIGN_FACTS.season` with " - " read as " to ".
- **No hemisphere seasons.** The cardinal sign cards say "from the March equinox" and so on, which is true everywhere; none says "spring".
- **Glyph shapes are described only where the traditional shape is unambiguous** (Sun, Moon, Mercury, Venus, Mars, Jupiter, Saturn, Neptune). Uranus and Pluto each have two common glyphs and T06 chooses, so those cards say "Find its glyph on your wheel". If T06's Jupiter or Saturn does not read as "a little like a 4" / "a little like an h" at 9x9, change those two sentences.
- **Conjunction phrases take no side** ("work as one", "are hard to tell apart"), since a conjunction is hard with Mars, Saturn, Uranus or Pluto and easy otherwise.
- **Sky-fact right answers vary in length** (some one line, some two) so the longest option is not a tell.
- **The eclipse card's `why` mentions the right glasses.** Not asked for; a card that calls an eclipse worth watching ought to.
- The duplicate test also checks facts: each sign card against `SIGN_FACTS`, each planet card against `BODY_FACTS.stands`, house cards against `HOUSE_THEMES`, aspect cards against `ASPECT_FACTS`, and the ten sky-fact titles in order. If a fact in `zodiac.ts` is reworded, the card must be too, and the test says which.

**Twenty sampled planet-in-house sentences** (all 120 were printed and read; these are the sample, chosen to include the awkward corners):
1. You come alive around self and first impressions.
2. You come alive around rest, solitude, the unseen.
3. Your feelings gather around home and family.
4. Your feelings gather around money and what you value.
5. Your mind keeps returning to talk, siblings, short trips.
6. Your mind keeps returning to career and reputation.
7. You find pleasure in work, health, daily routine.
8. You find pleasure in partners and close one-to-ones.
9. Your drive goes into play, romance, making things.
10. Your drive goes into friends and groups.
11. You grow through travel, study, beliefs.
12. You grow through shared resources and trust.
13. You build patience and skill around money and what you value.
14. You build patience and skill around play, romance, making things.
15. You break the mould around home and family.
16. You break the mould around career and reputation.
17. Your imagination drifts toward rest, solitude, the unseen.
18. Your imagination drifts toward work, health, daily routine.
19. You change most deeply through shared resources and trust.
20. You change most deeply through self and first impressions.

The least natural of the 120 are "You find pleasure in self and first impressions." and "You come alive around self and first impressions.": grammatical, a little stiff, because the 1st-house theme starts with "self". The asyndetic themes ("talk, siblings, short trips") read as lists, which is how `zodiac.ts` words them.

**Entries I was unsure of.**
- `SKY_FACTS[5].wrong[1]`, "Take it as a sign to get back together": names a big move. It is a wrong answer and recognisably the superstition, and the ticket asks for exactly this scare; the content test passes it. Flagged because only the scenario pools are formally exempt.
- `SKY_FACTS[3].why`, "often quieter after sleep": a generalisation about feelings, hedged with "often", not a prediction about the player.
- `SKY_FACTS[8]`: names "a doctor, a counsellor" as people who help. That is the ticket's wording and not a medical claim, but it is the one place the app points at professional help, so a reviewer may want to read it.
- `ASPECT_TEXT.smallThing.saturn.hard` ("Set a wind-down time for tonight, and keep it even if the list is not finished.") sits close to the README's worked example for the Moon in Capricorn. Different words, same family; T13 owns that entry.
- `ASPECT_TEXT.phrase.square[1]`, "push each other into action": the traditional reading of a square as dynamic. With some pairs ("Your optimism and your imagination push each other into action.") it is a touch grand.
- `TEACH.planet.jupiter`, "classmates often share one": true (about a year a sign) and deliberately loose.
- `TEACH.planet.pluto`, "twelve to thirty years in a sign": Pluto's real range is about 12 (Scorpio) to 31 (Taurus).
- Affirmations and small things are unique within these four files. Whether one collides with T13 to T15, T22 to T24 or `SMALL_THINGS` cannot be known from this branch.

**Follow-ups for later tickets.**
- **T03 (lore):** `readAspect` in the stub always uses `phrase[kind][0]` and `affirmation[kind][0]`; the second phrase and affirmations 2 to 4 exist to be picked (by a stable hash of the pair, say). With several planets in one house, `readHouse` repeats the theme once per planet ("Your drive goes into work, health, daily routine. You grow through work, health, daily routine."); two fit the tradition limit, three or more may not, and it reads better joined some other way.
- **T18 / T21:** teach bodies do not carry a title; the cards assume the screen shows the sign, planet or aspect name and its glyph above the body. Sky facts have their own `title`.
- **T34:** if line breaks are wanted on the house cards, `PRINTABLE` in `tests/contentRules.ts` would need to allow `\n`; `wrapText` already honours it.

**Not verified.** Nothing was looked at on screen: this is a words ticket with no dev server, and no scene shows these cards yet. Wrapping was checked by `wrapText` at the limit widths only (every teach body and sky-fact body is 5 or 6 lines of 6). The glyph descriptions were not compared with T06's sprites, which do not exist on this branch.
