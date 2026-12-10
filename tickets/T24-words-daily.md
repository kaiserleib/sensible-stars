# T24 — Words: the daily sky, affirmations, small things
Status: done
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
- [x] 12 moods, 8 phases, 12 transit lines, 6 quiet lines, 3 retrograde notes, 96 affirmations, 120 small things
- [x] Every small thing passes the "could I tick this off tomorrow?" check
- [x] No string in your file starts with `STUB`
- [x] You re-read every entry against Vesper's rules after writing it, and list in Notes any you were unsure of
- [x] build, test, lint pass; committed

## Out of scope
The scene (T33) and the selection rules (T03).

## Contracts touched
Reads `src/content/types.ts`. No code contracts.

## Contract changes
None. The three files keep their stubs' exports (`DAILY`, `AFFIRMATIONS`, `AFFIRMATIONS_PER_ELEMENT`, `SMALL_THINGS`, `SMALL_THINGS_PER_KIND`) and no longer import `stub.ts`.

## Notes
**Calls made**

- **`{natal}` is always the object of "your"**, never a subject. The nouns are both singular and plural ("mind", "feelings"), so the ticket's sample ("your {natal} gets ... what it asks for") would read "your feelings gets". No transit line puts a verb or an "it" on the noun. `src/content/daily.test.ts` checks each line has `your {natal}` exactly once. The six transit nouns in use are identity, feelings, mind, affection, drive, manner; every line was read with each. The weakest fits are with "manner" and "drive" ("words come easily around your drive"): grammatical, a little odd.
- **Transit lines are short** because `{natal}` is measured as twelve `m`s, which takes most of a row. About 100 characters is the real ceiling, not 120.
- **Each Moon mood names its own sign** ("A Taurus Moon tonight: ..."), as the ticket's example does, so the line stands alone. If T33 prints the sign as a heading directly above, the name repeats once; that seemed better than a line that needs its heading.
- **Moods say "tonight" and transit lines say "today"**, following the ticket's two examples.
- **Small things are written to be read at night**: many say "tonight", "tomorrow" or "your next ...", so they can still be done when the screen is read at 11pm, and can be answered the next day.
- **"Outside" never depends on the weather**: seven of the fifteen offer a window or a doorway, and one says outright that wet and cold count.
- **Seated or indoor alternatives** are in `move` (dancing in a chair, sit-to-stands, wrists and ankles, laps of a room) and `outside`, not in every line.
- **A small thing's position is its id** (`<kind>.<n>`) and goes into the save, so the file's header says to reword in place and add only at the end.
- **"shoulder" trips the banned word "should".** Three stretches were reworded around it (arms, back, fists), as WAVE1-NOTES asks. See follow-ups.
- The test is `src/content/daily.test.ts`, covering all three files: sizes, phase names in order, no duplicates (ignoring case and punctuation) within and across the pools, first person for affirmations, verb first for small things, no prediction words in the daily lines, and no partner, pet, garden, car or purchase words in the small things.

**Entries I was unsure of**

- `SMALL_THINGS.say[10]` "Say sorry for one small thing without adding 'but'": repair is on the palette, but for someone who already apologises too much it points the wrong way.
- `SMALL_THINGS.say[13]` "Pick a pause word for arguments and tell it to the person you argue with most": on the palette; it assumes there is such a person. "Not this time" covers it.
- `SMALL_THINGS.say[2]`, `[3]`, `[8]`, `[14]` need an occasion (a request to refuse, a question to ask, someone asking how you are). They can be answered honestly the next day, but some nights the answer is "not this time" through no fault of the player.
- `SMALL_THINGS.sleep[7]` (last coffee before two) and `sleep[14]` (last meal two hours before bed): ordinary sleep advice, stated as an action with no health claim. They are trivially "did it" for someone who drinks no coffee.
- `SMALL_THINGS.sleep[6]` "Get up at your usual time tomorrow, even if tonight runs late": sound, and the least gentle line in the pool.
- `SMALL_THINGS.tidy[4]` (a drawer): "set the rest aside in a bag" was chosen so nothing is thrown away, which would be a decision.
- `SMALL_THINGS.move[12]` (stairs) and `move[4]` (squats) each carry their own alternative, but are the two most physical lines.
- `SMALL_THINGS.rest[0]` assumes a hot drink is to hand, and `rest[5]` warm water: free in practice, not strictly.
- `AFFIRMATIONS.fire[9]` "My spark comes back when I rest": the nearest any line comes to a promise.
- `AFFIRMATIONS.water[6]` "I can have a low day without it meaning anything about tomorrow": the longest affirmation, and it passes two lines with little to spare.
- `DAILY.transit.venus.hard`: "If you want comfort, pick the kind you would still like tomorrow" is the way through for a Venus square (wanting more than is good for you). It is the closest any line comes to hinting at spending or eating, without naming either.
- `DAILY.phases[2]` calls the First Quarter "the first snag". Tradition's word is "crisis in action", which is too alarming for this app.
- `DAILY.moon.gemini` "with many tabs open" is a modern joke in a traditional sentence. Cut it if it reads as cute.

**Not verified**

- Nothing was looked at on screen: T33 has not been built. The line limits are the content test's pixel measure only.
- Whether a student of astrology nods is my judgement, checked against `src/content/zodiac.ts` (element, mode, ruler) and not by anyone else.

**Follow-ups**

- T34 or the coordinator: add `shoulder` to `NOT_BANNED` in `src/content/limits.ts`. Body advice needs the word, and other words tickets are likely to hit it too.
- T33: the moods carry the sign's name; pick a heading that does not say it a second time right above.
- T03: `SMALL_THINGS.outside[2]` says "Find the Moon tonight". It is always answerable (a New Moon or cloud is covered by "or the patch of sky where it would be").
