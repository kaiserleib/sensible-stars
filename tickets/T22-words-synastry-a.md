# T22 — Words: synastry, Sun and Moon pairs
Status: done
Wave: 1 · Depends on: T00 · Blocks: T18

## Goal
The readings for two people's charts meeting, for every pair that involves a Sun or a Moon: the 15 pairs most couples and friends will see, each in an easy and a hard version.

## Owns
- `src/content/synastryA.ts` (`SYNASTRY_A`: the keys `sun-sun`, `sun-moon`, `sun-mercury`, `sun-venus`, `sun-mars`, `sun-jupiter`, `sun-saturn`, `sun-asc`, `moon-moon`, `moon-mercury`, `moon-venus`, `moon-mars`, `moon-jupiter`, `moon-saturn`, `moon-asc`)

Everything else is read-only.

## Read first
- `docs/design.md` → "Vesper's rules", "Readings: the three-part card", "The tables", "Zodiac facts"
- `tickets/README.md` → "Rules for the words tickets" (binding, with a worked example)
- `src/content/types.ts`, `src/content/limits.ts`, `src/content/zodiac.ts`, `tests/content-rules.test.ts`

## Requirements
1. For each key and each tone (`easy`, `hard`): `tradition`, `affirmation`, `smallThing`, `move`, and `smallThingPartner` only where a partner-specific version is clearly better.
2. **Write so it reads true whichever person holds which body.** The app shows "Your Mars squares {name}'s Moon" above your text, and the same text when it is the player's Moon and `{name}`'s Mars. So say "one of you … the other …", or talk about the pair: never "your Moon" or "{name}'s Mars" inside the text.
3. It must work for a partner, a friend, a parent, a child or a colleague: no romance unless in `smallThingPartner`.
4. `easy`: what comes naturally between them, and the small thing that keeps it from being taken for granted (say it, thank for it, use it on purpose). `hard`: where the two styles rub, named without blame on either side, and the skill it asks for: a pause word agreed while calm; saying the need instead of the complaint; asking "do you want help or company?"; taking turns to talk for two minutes each; a weekly ten-minute check-in. Never "this pair struggles"; always "this pair gets to practise".
5. The `smallThing` is something to do with or for the other person this week. `move` is the same thing as a quiz option, at most two lines, starting with a verb. `affirmation` is first person and about how the player shows up, not about the other person changing.
6. Nothing here tells the player to accept being treated badly. Where a hard aspect is about anger or control (Sun–Saturn, Moon–Mars, Moon–Saturn), the small thing is about saying plainly what is and isn't okay.
7. No two entries share a `smallThing` or a `move`.

## Tests
`npx vitest run tests/content-rules.test.ts` passes for your table with no `STUB` strings left in your file. Add the duplicate check your requirements ask for beside your file.

## Acceptance criteria
- [x] 30 complete entries (15 keys × 2 tones)
- [x] Every entry reads correctly with the bodies assigned either way round: you checked each
- [x] No string in your file starts with `STUB`
- [x] You re-read every entry against Vesper's rules after writing it, and list in Notes any you were unsure of
- [x] build, test, lint pass; committed

## Out of scope
The other 21 pairs (T23). Composition (T03).

## Contracts touched
Reads `src/content/types.ts`. No code contracts.

## Contract changes
None. `SYNASTRY_A` keeps its name, type and keys. `synastryA.ts` no longer imports `synastryStub.ts` (T23 still does until it lands). Added `src/content/synastryA.test.ts`, beside the file as the Tests section asks.

## Notes
Calls made with nobody to ask:

- **`{name}` is used in every `smallThing`, in both `smallThingPartner`s and in 26 of the 30 `move`s.** The content test measures it as twelve `M`s, so everything fits with the longest name. Whoever shows these (T18 for the `move` option, T31 for the card) must `fill()` `{name}`. The four moves without it (`sun-moon.hard`, `sun-mercury.hard`, `moon-mercury.hard`, `moon-venus.hard`) are things the two do together, and read fine after "Your Mars squares {name}'s Moon. Vesper suggests...".
- **Only "they/them" for `{name}`**, never he or she.
- **Each tone is written for every aspect it covers.** `easy` is a trine, a sextile, and a conjunction unless Mars or Saturn is in it; so `sun-mars`, `sun-saturn`, `moon-mars` and `moon-saturn` `easy` are trine and sextile only, and their `hard` text also has to be true of a conjunction. Nothing mentions signs, elements or the aspect by name.
- **`smallThingPartner` on two entries only** (`sun-venus.easy`, `moon-venus.easy`), the two where a partner version is plainly better. Everything else is written to suit a friend, parent, child or colleague.
- **The skills in requirement 4 are spread out**, one per entry, so no two hard entries teach the same thing: pause word (`sun-mars`), the need not the complaint (`sun-moon`), help or company (`moon-moon`), two minutes each (`sun-mercury`), listening without fixing (`moon-mercury`, `moon-jupiter`). The weekly ten-minute check-in went to `moon-saturn.easy`, as the thing that keeps steadiness from being taken for granted, because `moon-saturn.hard` had to be about saying what is and is not okay.
- **Requirement 6:** `sun-saturn.hard`, `moon-mars.hard` and `moon-saturn.hard` each have the player say plainly what is not okay and then ask for the other person's, so the text works whichever of the two holds Saturn or Mars.
- **Spelling** follows the docs (practise, recognise, analysed).
- The duplicate test also covers affirmations and traditions, checks that no string says "your Moon" or "{name}'s", and that every move and small thing opens with a capitalised word.

Entries I was least sure of, for a reviewer:

- `sun-moon.easy` tradition: "Tradition counts this among the gentlest links". It praises the aspect, not the pair's future, but it is the nearest thing here to a verdict.
- `sun-asc.easy` tradition: "First impressions were kind" is past tense about the two of them, which is a small claim about what happened.
- `moon-venus.easy` `smallThingPartner` suggests a hug. Fine for most couples; it assumes touch is welcome.
- `moon-mars.easy` move says "name one worry" where the small thing says "one thing that has been on your mind": shortened to fit two lines.
- `sun-mars.hard`: the pause word means "twenty minutes apart". That is the palette's announced break, not walking out, but the line does not say who comes back first.

Not verified: nothing was looked at on a screen (words tickets don't run the dev server). Line fit is by the content test only, at the 12-`M` name.
