# T24 — Words: the daily sky, affirmations, small things
Status: todo
Wave: 1 · Depends on: T00 · Blocks: T33

## Goal
What Tonight's Sky is made of: the Moon in each sign, the eight phases, the transit lines, and the two pools the daily affirmation and small thing are drawn from. A player sees a new combination every night for months.

## Owns
- `src/content/daily.ts` (`DAILY`), `src/content/affirmations.ts` (`AFFIRMATIONS`), `src/content/smallThings.ts` (`SMALL_THINGS`)

Everything else is read-only.

## Read first
- `docs/design.md` → "Vesper's rules", "Readings: the three-part card", "The tables", "Zodiac facts"
- `tickets/README.md` → "Rules for the words tickets" (binding, with a worked example)
- `src/content/types.ts`, `src/content/limits.ts`, `src/content/zodiac.ts`, `tests/content-rules.test.ts`

## Requirements
1. `DAILY.moon`: a `mood` for the Moon in each sign: the day's weather for everyone, in one or two sentences. "The Moon is in Virgo tonight: a good evening for putting one small thing right." Weather, never events.
2. `DAILY.phases`: `name` ("New Moon", "Waxing Crescent", "First Quarter", "Waxing Gibbous", "Full Moon", "Waning Gibbous", "Last Quarter", "Waning Crescent") and a `note` on what the phase is traditionally for, landing somewhere practical.
3. `DAILY.transit`: for each of Sun, Mercury, Venus, Mars, Jupiter, Saturn and each tone, a `tradition` line with `{natal}` (the natal body's noun: "feelings", "drive", "mind"): "Tradition says your {natal} gets a little extra attention today. Notice what it asks for." Hard tones name friction and a way through it, never a warning.
4. `DAILY.quiet`: six lines for a night with no transit in orb. A quiet sky is good news. `DAILY.retro`: one note each for Mercury, Venus and Mars retrograde, in the spirit of "re-read it before you send it".
5. `AFFIRMATIONS`: 24 per element (the Moon's element that night). Fire: courage, starting, warmth. Earth: steadiness, enough, the body. Air: perspective, words, connection. Water: feeling, rest, kindness to oneself. First person, present tense, believable; none over two lines; no duplicates across all 96.
6. `SMALL_THINGS`: 15 per kind (`sleep`, `move`, `outside`, `tidy`, `connect`, `say`, `notice`, `rest`). Each can be done today in under twenty minutes, for free, by nearly anyone (offer a seated or indoor alternative inside the kind's pool, not in every line), and can be honestly answered tomorrow with "did it" or "not this time". Verb first. No duplicates across all 120, and none that depends on weather, a partner, a pet, a garden or a car.
7. Add a test that the pools have exactly these sizes and no duplicate strings.

## Tests
`npx vitest run tests/content-rules.test.ts` passes for your table with no `STUB` strings left in your file. Add the duplicate check your requirements ask for beside your file.

## Acceptance criteria
- [ ] 12 moods, 8 phases, 12 transit lines, 6 quiet lines, 3 retrograde notes, 96 affirmations, 120 small things
- [ ] Every small thing passes the "could I tick this off tomorrow?" check
- [ ] No string in your file starts with `STUB`
- [ ] You re-read every entry against Vesper's rules after writing it, and list in Notes any you were unsure of
- [ ] build, test, lint pass; committed

## Out of scope
The scene (T33) and the selection rules (T03).

## Contracts touched
Reads `src/content/types.ts`. No code contracts.

## Contract changes
*(Filled in by the implementer.)*

## Notes
*(Filled in by the implementer.)*
