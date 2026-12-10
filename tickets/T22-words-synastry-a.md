# T22 — Words: synastry, Sun and Moon pairs
Status: todo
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
- [ ] 30 complete entries (15 keys × 2 tones)
- [ ] Every entry reads correctly with the bodies assigned either way round: you checked each
- [ ] No string in your file starts with `STUB`
- [ ] You re-read every entry against Vesper's rules after writing it, and list in Notes any you were unsure of
- [ ] build, test, lint pass; committed

## Out of scope
The other 21 pairs (T23). Composition (T03).

## Contracts touched
Reads `src/content/types.ts`. No code contracts.

## Contract changes
*(Filled in by the implementer.)*

## Notes
*(Filled in by the implementer.)*
