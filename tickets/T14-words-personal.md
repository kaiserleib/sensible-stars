# T14 — Words: Mercury, Venus and Mars in every sign
Status: done
Wave: 1 · Depends on: T00 · Blocks: T18

## Goal
The 36 readings for how a person talks, loves and pushes: Mercury, Venus and Mars in each sign.

## Owns
- `src/content/readings/innerPersonal.ts` (`INNER_PERSONAL`: the `mercury`, `venus` and `mars` records)

Everything else is read-only.

## Read first
- `docs/design.md` → "Vesper's rules", "Readings: the three-part card", "The tables", "Zodiac facts"
- `tickets/README.md` → "Rules for the words tickets" (binding, with a worked example)
- `src/content/types.ts`, `src/content/limits.ts`, `src/content/zodiac.ts`, `tests/content-rules.test.ts`

## Requirements
1. Write `short`, `tradition`, `traditionOther`, `affirmation`, `smallThing` and `care` for Mercury, Venus and Mars × 12 signs.
2. Mercury: how they think, learn and talk; small things about saying, asking, writing down, listening. Venus: how they show and receive affection and what they enjoy; small things about appreciation, pleasure without spending, telling someone what you like about them. Mars: how they act, compete and argue; small things about moving the body, saying no plainly, pausing before replying when angry, finishing one thing.
3. Mars is where tradition gets blunt. Describe a temper as a tempo ("quick to flare, quick to finish"), never as a threat, and never excuse it: the small thing for a hot Mars is always the pause, the walk or the plain sentence.
4. `traditionOther` includes one observable tell; `care` is something the player can do, never a way to manage or placate `{name}`. For Mars `care` is usually about arguing well with them: "Tell {name} early and plainly when something bothers you; hints land badly."
5. `short` rules and the no-duplicates rule as in T13 (across your 36 entries).

## Tests
`npx vitest run tests/content-rules.test.ts` passes for your table with no `STUB` strings left in your file. Add the duplicate check your requirements ask for beside your file.

## Acceptance criteria
- [x] 36 complete entries
- [x] No Mars entry reads as an excuse for bad behaviour
- [x] No string in your file starts with `STUB`
- [x] You re-read every entry against Vesper's rules after writing it, and list in Notes any you were unsure of
- [x] build, test, lint pass; committed

## Out of scope
Sun, Moon, rising (T13). Scenario questions (T17).

## Contracts touched
Reads `src/content/types.ts`. No code contracts.

## Contract changes
None. `INNER_PERSONAL` keeps its name and type; the file no longer imports `stub.ts`.

## Notes
- **The test** is `src/content/readings/innerPersonal.test.ts`. It checks 36 complete entries, runs the content rules with `building = false` (so a `STUB` here fails today, whatever `BUILDING` says), and checks that no `short`, `tradition`, `traditionOther`, `affirmation`, `smallThing` or `care` repeats across the 36. It also checks that `{name}` appears in `traditionOther` and `care` and nowhere else, that neither uses he/she, that every affirmation is first person, and that "energy", "universe", "journey" and "remember to" are absent. It imports `tests/contentRules.ts` from under `src/`, which nothing else does yet.
- **Dignities.** Tradition names a planet's home only where `zodiac.ts` agrees (Mercury in Gemini and Virgo, Venus in Taurus and Libra, Mars in Aries), so a reading never contradicts a ruler question. Mars in Scorpio says "Mars is strong here", not "at home", because the table gives Scorpio to Pluto. Venus in Pisces and Mars in Capricorn say "said to be at its best here" (exaltation). Detriment and fall are never mentioned: they would read as flaws.
- **Small things start with a verb**, including the hot-Mars ones ("Say ... when your temper rises"). Hot Mars (Aries, Leo, Scorpio, Sagittarius) always gets the pause, the walk or the plain sentence.
- **Lengths are measured with a twelve-M name**, so several `traditionOther` lines use `{name}` only twice and will look short with an ordinary name. That is the limit working, not an accident.
- **Entries I was least sure of**, all re-read against Vesper's rules and kept:
  - `mars.leo.traditionOther` ("A big voice from {name} is usually hurt pride, said out loud") and `mars.pisces.traditionOther` ("it is usually overwhelm") explain a behaviour. I judged them explanations of a style and paired each with a `care` that asks for something plainly and does not tell the player to put up with it. A reviewer who reads either as an excuse can cut the second sentence.
  - `mars.scorpio.tradition` ("Your anger is slow and quiet, with a long memory") is the bluntest line in the table. Its affirmation and small thing are about putting the grudge down and writing before speaking.
  - `venus.pisces.tradition` ends "forgive easily". Its affirmation ("I can be kind and still say what I need") and `care` are there so it does not read as advice to tolerate anything.
  - `mars.taurus.care` says to give a problem a day and then ask again; the "ask again" is deliberate, so waiting is not the same as dropping it.
  - `mercury.cancer.smallThing` asks someone "what did you mean by that?", which depends on tone. It is the ask-do-not-guess move, so I kept it.
  - `venus.capricorn.care` suggests "an hour together with no purpose": a suggestion to `{name}`, longer than twenty minutes, but `care` is "this week", not the player's own small thing.
- **Shorts.** Within a body I kept the twelve apart by the main idea (Mercury in Aries is speed, in Sagittarius scope; Venus in Sagittarius is adventure, in Aquarius friendship; Mars in Taurus is stamina, in Capricorn planning, in Scorpio focus). T18 picks three other signs' shorts as wrong options: the closest pairs left are Mercury Leo / Sagittarius and Mars Libra / Aquarius, which I think are still clearly different.
- Not verified: how the text looks on the card in the running app (no dev server for words tickets). Line counts are from the content test only.
