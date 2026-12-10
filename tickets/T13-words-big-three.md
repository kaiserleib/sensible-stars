# T13 — Words: Sun, Moon and rising in every sign
Status: done
Wave: 1 · Depends on: T00 · Blocks: T18

## Goal
The 36 readings most players will read first and remember longest: the Sun, the Moon and the rising sign in each of the twelve signs.

## Owns
- `src/content/readings/inner.ts` (the `sun`, `moon` and `asc` records; it spreads `INNER_PERSONAL` from `innerPersonal.ts` for the other three, which T14 owns: leave that import alone)

Everything else is read-only.

## Read first
- `docs/design.md` → "Vesper's rules", "Readings: the three-part card", "The tables", "Zodiac facts"
- `tickets/README.md` → "Rules for the words tickets" (binding, with a worked example)
- `src/content/types.ts`, `src/content/limits.ts`, `src/content/zodiac.ts`, `tests/content-rules.test.ts`

## Requirements
1. Write `short`, `tradition`, `traditionOther`, `affirmation`, `smallThing` and `care` for Sun, Moon and `asc` × 12 signs.
2. Sun: who the person is at the centre, what they are proud of, what they give. Small things about doing the thing that makes them feel like themselves, in a small dose. Moon: what they need to feel safe, how they are when tired or upset. Small things about rest, comfort and naming feelings. Rising: how they come across on first meeting, their default manner. Small things about how they enter a room or start a conversation.
3. `traditionOther` describes `{name}` and includes one observable tell ("when {name} goes quiet, …"). `care` is something the player can do for `{name}` this week.
4. `short` works as a quiz option after "Tradition says…": it must be true of this sign and clearly not of the other eleven for the same body. Among the twelve `short`s of one body no two may be confusable.
5. No affirmation and no small thing appears twice across your 36 entries.

## Tests
`npx vitest run tests/content-rules.test.ts` passes for your table with no `STUB` strings left in your file. Add the duplicate check your requirements ask for beside your file.

## Acceptance criteria
- [x] 36 complete entries
- [x] The twelve `short` lines for each body are distinct in meaning, not just wording
- [x] No string in your file starts with `STUB`
- [x] You re-read every entry against Vesper's rules after writing it, and list in Notes any you were unsure of
- [x] build, test, lint pass; committed

## Out of scope
Mercury, Venus, Mars (T14). The slow planets (T15).

## Contracts touched
Reads `src/content/types.ts`. No code contracts.

## Contract changes
None. `INNER` keeps its name and shape, and still spreads `INNER_PERSONAL`. `inner.ts` no longer imports `stub.ts`.

## Notes
- **Test:** `src/content/readings/inner.test.ts` (beside the file, as the ticket asks; it is the one path outside "Owns"). It checks the 36 entries have no `STUB`, that no `short`, `tradition`, `traditionOther`, `affirmation`, `smallThing` or `care` repeats across the 36, that every `traditionOther` has a "when {name}" tell, and that text about `{name}` uses no he/she pronouns.
- **The Moon in Capricorn** is the worked example from `tickets/README.md`, word for word.
- **Shorts.** Every rising `short` starts "Comes across ...", and most Moon `short`s start "Safe ..." or "Feels ...". That is deliberate (it teaches what each body means), but it lets a player tell the body from an option's wording. If T18 ever mixes bodies in one question's options, the body gives itself away; within one body they are distinct.
- **Closest pair of shorts:** Moon in Virgo ("Worries in details, soothes by helping") and Moon in Capricorn ("Safe when things are in order"). Virgo's was written around worry and helping to keep it clear of Capricorn's order. Sun in Cancer ("Protective, looks after their own") and Moon in Cancer ("Safe at home with familiar people") are close in theme but are different bodies.
- **Entries I was least sure of against Vesper's rules:**
  - `asc.aries.traditionOther` says interrupting "is usually eagerness". It pairs that with '"let me finish" is fair to say' so it explains without excusing (rule 4). Same pattern in `asc.sagittarius.traditionOther` ("fair to say ouch").
  - `moon.aquarius.traditionOther` ("likely thinking, not leaving"), `asc.capricorn.traditionOther` ("likely being careful, not cold") and `moon.virgo.traditionOther` ("worried, not criticising") read someone's motive for the player. They are hedged or followed by a care line that asks; a reviewer may want them softer still.
  - `sun.pisces.traditionOther`: the tell ("loses track of time") is lighter than the others; it describes a habit more than a mood.
  - `sun.libra.smallThing` (arrange a shelf) and `sun.taurus.smallThing` (make something by hand) assume a home and some materials; both are free and under twenty minutes.
  - `moon.leo.smallThing` asks for a hug or a kind word, so it needs one other person to be around today.
  - `sun.taurus`, `sun.libra` and `moon.scorpio` `traditionOther` use contractions inside quoted speech ("we'll see", "I don't mind", "it's fine"). Plain ASCII apostrophes.
- **Not verified:** nothing was looked at on screen (no screen shows these yet). Lengths were checked only by the content test's pixel measure, with `{name}` as twelve `M`s. No astrologer has read them.
