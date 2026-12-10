# T15 — Words: the slow planets in every sign
Status: done
Wave: 1 · Depends on: T00 · Blocks: T18

## Goal
The 60 readings for Jupiter, Saturn, Uranus, Neptune and Pluto in each sign. Saturn is the app's patron of habits, so its twelve matter most.

## Owns
- `src/content/readings/outer.ts` (`OUTER`)

Everything else is read-only.

## Read first
- `docs/design.md` → "Vesper's rules", "Readings: the three-part card", "The tables", "Zodiac facts"
- `tickets/README.md` → "Rules for the words tickets" (binding, with a worked example)
- `src/content/types.ts`, `src/content/limits.ts`, `src/content/zodiac.ts`, `tests/content-rules.test.ts`

## Requirements
1. Write `short`, `tradition`, `affirmation` and `smallThing` for the five planets × 12 signs.
2. Jupiter: where growth and luck seem to come easily, and where they overdo it; small things about learning one new thing, gratitude named specifically, generosity that costs nothing. Saturn: where they are hard on themselves and where discipline pays off slowly; small things are routines: a fixed bedtime, the same ten minutes every day, one commitment written down, one dropped.
3. Uranus, Neptune and Pluto move so slowly that everyone born within several years shares the sign. Say so in the tradition line ("You share this with everyone born within a few years of you") and keep the reading about the generation's style, with a small thing anyone can do: Uranus about trying one small change of routine, Neptune about imagination and winding down (music, a bath, a page of a novel, less screen before bed), Pluto about letting one small thing go (a grudge note written and binned, one drawer cleared).
4. No affirmation and no small thing appears twice across the 60. With 60 small things, vary the kind: sleep, movement, outdoors, tidying, connection, saying, noticing, rest.

## Tests
`npx vitest run tests/content-rules.test.ts` passes for your table with no `STUB` strings left in your file. Add the duplicate check your requirements ask for beside your file.

## Acceptance criteria
- [x] 60 complete entries
- [x] Every Saturn small thing is a routine that could start today
- [x] No string in your file starts with `STUB`
- [x] You re-read every entry against Vesper's rules after writing it, and list in Notes any you were unsure of
- [x] build, test, lint pass; committed

## Out of scope
Saturn returns and retrogrades (T16's sky facts).

## Contracts touched
Reads `src/content/types.ts`. No code contracts.

## Contract changes
None. `OUTER` keeps its name, type and shape. `src/content/readings/outer.ts` no longer imports `stub.ts`.

## Notes
**What landed.** 60 readings in `src/content/readings/outer.ts`, and `src/content/readings/outer.test.ts` beside it: no repeated affirmation, small thing, short or tradition across the 60; every Uranus, Neptune and Pluto tradition opens with the generation line; every Saturn small thing names a repeat ("each", "every", "weekly") and a start ("today", "tonight"); none of "you will", "universe", "energy", "journey", "remember to", "must".

**Calls made while the user was away.**
- The generation line is one constant, `SHARED` ("You share this with everyone born within a few years of you."), used by all 36 slow-planet traditions, so it cannot drift. It takes about a line and a half of the four, so those traditions are one or two sentences about the generation's style.
- `short` is a quiz option beside three other signs' shorts for the same body, so each body has one pattern: Jupiter "Grows by ...", Saturn "Builds ...", Uranus "A generation ...", Neptune "A generation dreaming of ...", Pluto "A generation transforming ...". The sign is told apart by the theme, not by the grammar.
- Jupiter always names where it is overdone, as the ticket asks, in one clause and as a habit ("Comfort is where you overdo it"), never as a flaw of character.
- Saturn opens on where the player is hard on themselves, then says what the discipline builds. Three of the twelve vary the wording so it does not read as a form letter.
- Dignities are stated as tradition, in plain words: Jupiter in Cancer "at its best", Saturn in Libra "strong", Saturn in Aries "slows Aries down", and the home signs "rules this sign".
- About 28 of the 60 affirmations open with "I can". I reworded a dozen others to vary the rhythm; the rest read best that way.

**Entries I was unsure of (all pass the test; these are for a reader's eye).**
- *"Old ruler"*: Jupiter in Pisces and Saturn in Aquarius say "the old ruler of this sign". True, but `zodiac.ts` teaches the modern rulers (Neptune, Uranus) and `z.ruler.*` asks them, so a learner could mix the two up. If T16's teach cards do not mention traditional rulers, drop those two clauses.
- *"Within a few years"* understates Neptune (about 14 years a sign) and Pluto (12 to 30). It is the ticket's wording and is true as far as it goes.
- *Uranus in Scorpio*: "money, death, desire" names the taboos plainly. Fine for adults; soften if the store rating wants it.
- *Saturn in Libra*: "pick one small promise to hand back" is the ticket's "one commitment dropped". "Small" is doing the work of keeping it from being a big move.
- *Pluto in Capricorn*: "one small rule you made for yourself, like answering at once, and let it slide today". The example is there so nobody reads it as leave to drop a rule that protects them.
- *Pluto in Libra*: "one small score you are keeping" is about letting a petty tally go, not about putting up with bad treatment; "small" again carries that.
- *Pluto in Aquarius*: muting a chat takes a minute but lasts a week. Reversible.
- *Pluto in Taurus*: "put it by the door to give away" gives away one unused thing; not a purchase.
- *Times*: Saturn in Capricorn (alarm thirty minutes before bed) and Neptune in Virgo (screens away thirty minutes before bed) take a moment to do; the thirty minutes is not effort. Uranus in Aquarius is exactly twenty minutes of notifications off.
- *Uranus in Gemini* was written to fit people born in the 1940s as well as the 2020s ("many threads going at once", not tabs).

**Not verified.**
- Nothing was looked at on a screen: words tickets need no dev server. Fit is by the content test's pixel measure only.
- Small things and affirmations are unique within `OUTER`. They were not compared with the other words tickets' tables (T13, T14, T16, T24), which are being written in parallel. T34 could run one cross-table duplicate check.

**Follow-ups.**
- T18: Uranus, Neptune and Pluto shorts all start "A generation", so the four options of a `c.<P>.means.<body>` question are of a kind and of similar length.
- T16: see "old ruler" above.
