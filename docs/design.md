# Game Design — Sensible Stars

`docs/brief.md` says what this is. This document says exactly how much of everything. Where the two differ, this one wins (the differences are listed at the end).

Sensible Stars is a birth-chart calculator with a course on top. The chart is real astronomy. The readings use astrology's language and always land on advice that is good for anyone. A spaced-repetition scheduler teaches the player their own chart, the charts of people they add, and the zodiac.

## Vesper's rules (binding on every line of text)

Every string a player can read obeys these. `tests/content-rules.test.ts` enforces what a machine can check; reviewers check the rest.

1. **No predictions.** Nothing says what will happen. The sky is described as weather or mood: "a good day for", "you may notice", never "you will".
2. **No big moves.** Nothing suggests quitting, moving, breaking up, getting together, marrying, spending, investing, or any decision that is hard to undo. A small thing can be done today, alone or with one person, in under twenty minutes, for free.
3. **No verdicts on a pair.** No two people are "incompatible", "doomed", "toxic", "soulmates", "twin flames" or "meant to be". A hard aspect is a skill to practise. An easy one is something not to take for granted.
4. **A chart explains a style. It never excuses a behaviour**, the player's or anyone else's. Nothing tells the player to put up with being treated badly, and nothing tells them that someone "can't help it".
5. **No medical claims, no diagnoses.** No "cures", "heals", "treats", "anxiety disorder", "depression", "trauma", "narcissist", "ADHD". Feelings are named in plain words: worried, low, tired, angry, lonely.
6. **The famous scares get the sensible answer.** Mercury retrograde means "re-read it before you send it". A Saturn return means "check which commitments still fit".
7. **Kind, plain, short.** Second person. No scolding, including when the player skipped something. No "should". No exclamation marks. ASCII only (the font has no curly quotes or long dashes).

Words the test bans outright, in any case: `will happen`, `destined`, `destiny`, `fate`, `fated`, `doomed`, `incompatible`, `soulmate`, `twin flame`, `meant to be`, `toxic`, `narcissist`, `cure`, `heal` (and `heals`, `healing`), `diagnos`, `disorder`, `trauma`, `manifest`, `quit your`, `break up`, `leave them`, `leave him`, `leave her`, `move to`, `invest`, `should`, `!`. The unhelpful-moves pools (wrong answers) are exempt from the big-move phrases, because naming the bad idea is their job; they are still never the right answer.

What the small things draw on (the writer's palette, not shown to the player): regular sleep and a fixed wind-down time; a walk, stretching, daylight in the morning; eating a real meal; drinking water; ten minutes of tidying; calling or messaging a friend; saying thank you specifically; naming a feeling out loud or on paper; writing a worry down and asking what the evidence is; talking to yourself as you would to a friend; asking for what you need in one plain sentence; saying no without a speech; asking instead of guessing; listening without fixing; a pause word for arguments and a twenty-minute break when flooded; repairing after a row ("that came out wrong, can I try again"); time apart that is announced, not taken; putting the phone in another room.

## Controls

One thumb, taps only.

| Where | Touch / mouse | Keys |
|---|---|---|
| A question | tap an option | `1`–`4`, or `↑`/`↓` then `Enter` |
| A teach card or feedback | tap CONTINUE (or anywhere on the card) | `Space` / `Enter` |
| Pause | the HUD's pause button | `Esc` / `P` |
| Menus | tap; drag lists to scroll | arrows, `Enter`, `Esc` back |
| The wheel | tap a glyph for its card | `←`/`→` to step through bodies, `Enter` |
| Names and city search | the device keyboard, through a text field laid over the canvas | typing |
| Date and time | `−` / `+` steppers per field; hold to repeat | arrows |

In the sim the only input is `world.input.choice`: `opt0`..`opt3` or `next`.

## The chart calculator (`src/astro`)

Tropical zodiac, geocentric, apparent ecliptic longitude of date. Positions from the bundled `astronomy-engine` library.

- **Bodies:** Sun, Moon, Mercury, Venus, Mars, Jupiter, Saturn, Uranus, Neptune, Pluto; points: Ascendant (`asc`), Midheaven (`mc`), mean north node (`node`).
- **Signs:** 30° each from 0° Aries. `degree` is 0 ≤ d < 30 within the sign.
- **Houses:** whole sign. The rising sign is house 1; `house = ((sign − ascSign + 12) mod 12) + 1`.
- **Retrograde:** a planet whose longitude an hour later is smaller (allowing for the 360° wrap). Never the Sun or Moon; the node is not marked.
- **Natal aspects** between the ten planets, plus `asc` and `mc` when the time is known (never between `asc` and `mc`, never the node). Orbs: conjunction 8°, opposition 8°, trine 7°, square 7°, sextile 5°; add 2° when the Sun or Moon is one of the pair. Sorted tightest first.
- **Chart ruler:** the ruler of the rising sign (table below); null without a birth time.
- **Balance:** the count of the ten planets in each element and each mode. The dominant element is the largest count, ties broken by the Sun's element, then the Moon's.
- **Time:** a birth is a local calendar date, minutes after local midnight (or unknown), and a place. A place has a latitude, a longitude and either an IANA time zone or a fixed UTC offset in minutes. Local time becomes UTC through the device's `Intl` time-zone data (so historical daylight saving is honoured); a local time that falls in a skipped hour is moved forward an hour, and an ambiguous one takes the earlier instant.
- **Unknown birth time:** the chart is cast for 12:00 local. `asc`, `mc` and every house are unknown (`known = false`, house 0). Any body whose sign at 00:00 local differs from its sign at 24:00 local is unknown too (in practice the Moon about two days in five, and now and then another body on the day it changes sign).
- **Years:** 1900 to 2100 for births.

**Synastry** between two charts: every pair (one body from each) among Sun, Moon, Mercury, Venus, Mars, Jupiter, Saturn and `asc` (when known). Orbs: conjunction 6°, opposition 6°, trine 5°, square 5°, sextile 3°. Weight = `(1 − orb / maxOrb) × w(a) × w(b)` with `w` = Sun 1.0, Moon 1.0, Venus 0.9, Mars 0.9, Mercury 0.8, `asc` 0.8, Saturn 0.7, Jupiter 0.6. Sorted by weight. The **top five** are "the aspects between you".

**Tone** of an aspect: trine and sextile are `easy`; square and opposition are `hard`; a conjunction is `hard` if either body is Mars or Saturn (or Uranus or Pluto, in a natal chart), otherwise `easy`.

**The sky today** (`skyAt`): the ten planets at the given instant (the app passes 12:00 local on the day), the Moon's phase (0 new, 1 waxing crescent, 2 first quarter, 3 waxing gibbous, 4 full, 5 waning gibbous, 6 last quarter, 7 waning crescent; each 45° of Sun–Moon elongation, centred on the named point), and which planets are retrograde.

**Transits** to a chart: sky Sun, Mercury, Venus, Mars, Jupiter, Saturn against natal Sun, Moon, Mercury, Venus, Mars and `asc`; all five aspects; orb 3°. Weight = `(1 − orb / 3) × t(planet)` with `t` = Sun 1.0, Mars 0.9, Venus 0.8, Mercury 0.7, Jupiter 0.6, Saturn 0.6. The heaviest is "tonight's transit". None within orb is a "quiet sky".

### Zodiac facts (`src/content/zodiac.ts`)

| Sign | Element | Mode | Ruler (modern) | Sun there about | Opposite |
|---|---|---|---|---|---|
| Aries | fire | cardinal | Mars | Mar 21 – Apr 19 | Libra |
| Taurus | earth | fixed | Venus | Apr 20 – May 20 | Scorpio |
| Gemini | air | mutable | Mercury | May 21 – Jun 20 | Sagittarius |
| Cancer | water | cardinal | Moon | Jun 21 – Jul 22 | Capricorn |
| Leo | fire | fixed | Sun | Jul 23 – Aug 22 | Aquarius |
| Virgo | earth | mutable | Mercury | Aug 23 – Sep 22 | Pisces |
| Libra | air | cardinal | Venus | Sep 23 – Oct 22 | Aries |
| Scorpio | water | fixed | Pluto | Oct 23 – Nov 21 | Taurus |
| Sagittarius | fire | mutable | Jupiter | Nov 22 – Dec 21 | Gemini |
| Capricorn | earth | cardinal | Saturn | Dec 22 – Jan 19 | Cancer |
| Aquarius | air | fixed | Uranus | Jan 20 – Feb 18 | Leo |
| Pisces | water | mutable | Neptune | Feb 19 – Mar 20 | Virgo |

Planets stand for: Sun "who you are at the centre", Moon "what you need to feel safe", Mercury "how you think and talk", Venus "how you love and what you enjoy", Mars "how you act and argue", Jupiter "where you grow", Saturn "where you build discipline", Uranus "where you break the mould", Neptune "where you dream", Pluto "where you change deeply". The rising sign is "how you meet the world".

Houses: 1 self and first impressions; 2 money and what you value; 3 talk, siblings, short trips; 4 home and family; 5 play, romance, making things; 6 work, health, daily routine; 7 partners and close one-to-ones; 8 shared resources and trust; 9 travel, study, beliefs; 10 career and reputation; 11 friends and groups; 12 rest, solitude, the unseen.

Aspects: conjunction 0° "merged"; sextile 60° "helpful"; square 90° "friction"; trine 120° "flowing"; opposition 180° "a tug of war".

## Places (`src/places`)

A generated table of about 10,000 cities (10,224 as built): every city of 100,000 people or more, every national capital, and every city of 15,000 or more in the United States, Canada, the United Kingdom, Ireland, Australia and New Zealand (city districts under 100,000 left out). Names are shown without accents, and a few cities answer to a second name (Cologne, Bombay, Kiev). Each row is name, region (the state or province code in the US and Canada, the country code elsewhere), latitude and longitude to two decimals, and an IANA zone. Source: GeoNames `cities15000` (CC BY 4.0, credited on the About screen), built by `tools/places/build.mjs` into `src/places/cities.ts` as one packed string that is parsed on the first search. The form says, under the field: "Pick the nearest city. A few miles won't change a chart."

Search is by prefix, case- and accent-insensitive, on the name; results are ordered by population and capped at 6. Typing fewer than 2 letters shows nothing. "My town isn't here" opens manual entry: latitude (−90..90, + north), longitude (−180..180, + east), and UTC offset (−12:00..+14:00 in 15-minute steps).

## People

The player (person id 0) plus up to **5** others. A person is a name (1 to 12 characters: letters, digits, spaces, `'` and `-`), a kind (`partner`, `friend`, `family`, `colleague`), and a birth. Ids are never reused. Editing a person's birth clears their chart items and the pair's synastry items from memory; editing only the name or kind does not. Deleting a person deletes their items and their branch progress, after a confirmation. The player can't be deleted.

## Readings: the three-part card

Every reading is: **tradition** (what astrology says, as a style or strength), **affirmation** (first person), **small thing** (one action). Length limits, in wrapped lines of the `ui` font (`src/content/limits.ts`, checked by measuring pixels, not counting characters):

| Field | Max lines | Width | Roughly |
|---|---|---|---|
| `short` (an option, a tooltip) | 1 | 196 px | 38 characters |
| `tradition`, `traditionOther` | 4 | 204 px | 160 characters |
| `affirmation` | 2 | 204 px | 80 characters |
| `smallThing`, `care` | 3 | 204 px | 120 characters |
| a question's `ask` | 3 | 204 px | 120 characters |
| an option (`right`, a wrong move, `move`) | 2 | 196 px | 75 characters |
| `why` (feedback) | 3 | 204 px | 120 characters |
| a teach card's `body` | 6 | 204 px | 240 characters |
| a Vesper line | 3 | 150 px | 85 characters |
| a journal prompt | 3 | 204 px | 120 characters |

Limits are checked with `{name}` replaced by twelve `M`s. Text for someone else's chart avoids pronouns: it says `{name}` or "they".

### The tables

| Table | File | Rows | Fields |
|---|---|---|---|
| Inner readings | `content/readings/inner.ts` | 6 bodies (Sun, Moon, `asc`, Mercury, Venus, Mars) × 12 signs = 72 | `short`, `tradition`, `traditionOther` (about `{name}`), `affirmation`, `smallThing`, `care` (something kind the player can do for `{name}`) |
| Outer readings | `content/readings/outer.ts` | Jupiter, Saturn, Uranus, Neptune, Pluto × 12 = 60 | `short`, `tradition`, `affirmation`, `smallThing` |
| Houses | `content/readings/houses.ts` | 12 houses; 10 planet phrases | house: `affirmation`, `smallThing`; planet: `inHouse` ("Your drive goes into"), so planet + house theme composes one sentence |
| Natal aspects | `content/readings/aspects.ts` | 12 body nouns, 5 kinds × 2 sentence patterns, 5 kinds × 4 affirmations, 12 bodies × 2 tones small things | composed: "Your {a noun} and your {b noun} {kind phrase}." |
| Scenarios | `content/scenarios.ts` | Moon, Mercury, Venus, Mars × 12 signs × 2 (`self`, `care`) = 96 | `ask`, `right`, `why`; plus the unhelpful pools, the wrong options: 30 moves for oneself, 30 toward someone else, and 30 toward `{name}` for the synastry questions. Each pool quotes speech, names the person and runs about as long as the right answers it sits beside, so an option's shape gives nothing away (tests count) |
| Synastry | `content/synastry.ts` | 36 unordered pairs of the 8 synastry bodies × 2 tones = 72 | `tradition`, `affirmation`, `smallThing`, `move` (the small thing as an option), optional `smallThingPartner` |
| The daily sky | `content/daily.ts` | 12 Moon signs, 8 phases, 6 transit planets × 2 tones, 6 quiet-sky lines, 3 retrograde notes | Moon: `mood`; phase: `name`, `note`; transit: `tradition` with `{natal}` (the natal body's noun) |
| Affirmations | `content/affirmations.ts` | 4 elements × 24 = 96 | text |
| Small things | `content/smallThings.ts` | 8 kinds × 15 = 120 | text; the id is `<kind>.<n>` |
| Sky facts | `content/skyfacts.ts` | 10 | `title`, `body`, `ask`, `right`, 3 `wrong`, `why` |
| Zodiac teach cards | `content/teach.ts` | 12 signs, 4 elements, 3 modes, 10 planets + rising, 4 house groups, 5 aspects | `body`, optional `smallThing` |
| Journal | `content/journal.ts` | 4 phase groups × 12 prompts, 12 Moon signs × 3, 5 weather names, Vesper's journal lines | text; a prompt's id is `phase.<group>.<n>` or `moon.<sign>.<n>` |
| Vesper | `content/vesper.ts` | about 120 lines in 18 sets | see "Vesper" |

Small-thing kinds: `sleep`, `move`, `outside`, `tidy`, `connect`, `say` (ask, thank, say no), `notice` (name a feeling, check a thought), `rest`.

## Items: what the scheduler tracks

An item is one fact the player can be asked. Its id is a string.

**Zodiac items (125, the same for everyone):**

| Id | Count | Question | Options |
|---|---|---|---|
| `z.element.<sign>` | 12 | "What element is Leo?" | the 4 elements |
| `z.mode.<sign>` | 12 | "Leo is which mode?" | the 3 modes |
| `z.ruler.<sign>` | 12 | "Which planet rules Leo?" | the ruler + 3 other planets |
| `z.glyph.<sign>` | 12 | (the glyph, large) "Whose glyph is this?" | the sign + 3 others |
| `z.season.<sign>` | 12 | "When is the Sun in Leo?" | its dates + 3 other signs' dates |
| `z.opposite.<sign>` | 12 | "Which sign sits opposite Leo?" | the sign + 3 others |
| `z.planet.<body>` | 11 | "Venus stands for…" (10 planets and `asc`) | its meaning + 3 others |
| `z.pglyph.<planet>` | 10 | (the glyph) "Which planet is this?" | the planet + 3 others |
| `z.house.<n>` | 12 | "The 4th house is about…" | its theme + 3 others |
| `z.angle.<kind>` | 5 | "How far apart are two planets in a square?" | four of 0°, 60°, 90°, 120°, 180°, the right one among them |
| `z.feel.<kind>` | 5 | "A square feels like…" | its word + 3 others |
| `z.sky.<n>` | 10 | from `skyfacts.ts` | its `right` + its 3 `wrong` |

**Chart items for person `P`** (ids `c.<P>.…`; only for bodies whose placement is known):

| Id | For | Question | Right answer / options |
|---|---|---|---|
| `c.<P>.sign.<body>` | Sun, Moon, `asc`, Mercury, Venus, Mars, Jupiter, Saturn, Uranus, Neptune, Pluto | "Your Moon is in…" / "{name}'s Moon is in…" | the sign + 3 others (one its opposite, one a neighbour, one at random) |
| `c.<P>.means.<body>` | the same eleven | "Your Moon in Capricorn. Tradition says…" | that reading's `short` + the `short` of 3 other signs for the same body |
| `c.<P>.do.<body>` | Moon, Mercury, Venus, Mars | the scenario's `ask` (`self` for person 0, `care` for anyone else) | its `right` + 3 from the matching unhelpful pool |
| `c.<P>.house.<planet>` | the ten planets, person 0 only, time known | "Which house holds your Mars?" | the house ("6th: work, health, daily routine") + 3 others |
| `c.<P>.aspect.<a>-<b>` | the 4 tightest natal aspects among the ten planets, person 0 only | "Your Sun and Saturn make a…" | the kind + 3 other kinds |
| `c.<P>.element` | everyone | "Your strongest element is…" | the dominant element; the other 3 ("Water", not "Water signs") |
| `c.<P>.ruler` | time known, person 0 only | "Your chart ruler is…" | the planet + 3 others |

Person 0 with a known time: 11 + 11 + 4 + 10 + 4 + 1 + 1 = 42. Another person gets `sign` and `means` for Sun, Moon, `asc`, Mercury, Venus and Mars, `do` for the four, and `element`: up to 17.

**Synastry items for the pair (0, P)** (ids `s.<P>.…`), for the top five aspects between them:

| Id | Question | Right answer / options |
|---|---|---|
| `s.<P>.is.<a>-<b>` | "Your Mars and {name}'s Moon make a…" | the kind + 3 other kinds |
| `s.<P>.do.<a>-<b>` | "Your Mars squares {name}'s Moon. Vesper suggests…" | the reading's `move` + 3 from the pair pool (`unhelpfulPair`, which names `{name}` as the moves do) |

`<a>` is always the player's body and `<b>` the other person's. Up to 10 items a pair.

**Teach groups.** A teach card introduces one or more items (its `covers`). A chart body's `sign`, `means` and `do` items share one teach card, which is that body's reading. A synastry aspect's card always carries the small thing every pair has, never a partner's variant, because the `do` question offers that small thing's `move`. `house` items are taught one composed card per occupied house; `aspect`, `element` and `ruler` items one composed card each. Zodiac teach cards come from `content/teach.ts`: one per sign (covers that sign's `glyph`, `season`, `ruler`, `opposite`), one per element (covers `element` for its three signs), one per mode (covers `mode` for its four signs), one per planet and one for the rising sign (covers `planet` and `pglyph`), four house cards (three houses each), one per aspect (covers `angle` and `feel`), one per sky fact. Group ids: `g.sign.<sign>`, `g.element.<el>`, `g.mode.<mode>`, `g.planet.<body>`, `g.houses.<1|4|7|10>`, `g.aspect.<kind>`, `g.sky.<n>`, `g.c.<P>.<body>`, `g.c.<P>.house.<n>`, `g.c.<P>.aspect.<a>-<b>`, `g.c.<P>.element`, `g.c.<P>.ruler`, `g.s.<P>.<a>-<b>`.

## Spaced repetition (`src/content/srs.ts`, `src/game/srs`)

Each item has `s` (strength 0..5: NEW, SEEN, LEARNING, FAMILIAR, KNOWN, MASTERED), `due` (a day number), and `seen` and `wrong` counts.

- Shown on a teach card: 0 → 1, due today.
- Right: `s` → min(5, `s` + 1); due in `[0, 0, 1, 3, 7, 21][s]` days from today (indexed by the new strength).
- Wrong: `s` → 1; due today; comes back 3 to 6 cards later in the same reading.
- Draw weights: new 8, seen and not yet right in this reading 10, due 6, not due 1; × 0.15 if already asked in this reading.
- From unit 2 on, each question of a lesson has a 0.25 chance of coming from the review pool instead: due items from earlier units.
- **Silent help:** in a Checkpoint, after 2 misses, for the next 4 questions the weight of items at strength 3 or more is multiplied by 6.

## The run: a reading

A reading is a sequence of cards. One card is on screen at a time; nothing is timed.

**Card phases** (`world.card.phase`): `teach` (waits for `next`, ignored for the first 0.4 s) → gone. `ask` (waits for an option; ignored for the first 0.25 s) → `feedback` (the right option lit, the picked one dimmed if wrong, the `why`; waits for `next`, ignored for the first 0.5 s) → gone. Between cards there is a 0.2 s gap (`idle`).

**Kinds of reading:**

| Kind | Questions | Teach cards | Misses allowed | Ends |
|---|---|---|---|---|
| Lesson | 10 | one for each new group in its list, each shown before its items are asked | no limit | after the 10th question |
| Checkpoint | 12 | none | on the **3rd** miss Vesper closes the book | after the 12th question, or on the 3rd miss |
| Tonight's review | the due items, at most 15 | none | no limit | when each has been answered right once, or after 15 questions |
| Stargazing | endless | none | 3 | on the 3rd miss |

**How a lesson orders its cards.** The lesson has a list of teach groups. The director keeps at most 2 taught-but-not-yet-asked groups pending: if fewer than 2 are pending and a group is left, the next card is that teach card (a group whose items are all at strength ≥ 1 already is skipped). Otherwise it asks: a requeued miss that has come due, else an item from the oldest pending group, else a weighted draw from the lesson's pool. A group stops being pending once one of its items has been asked.

**Scoring** (`content/xp.ts`): a right answer is 10 XP, plus 2 for each answer beyond the first in the current run of right answers, capped at +10. Finishing a lesson +20. Passing a Checkpoint +50, and +25 more with no misses. Finishing Tonight's Sky +30 (with or without a review). Checking in a kept small thing +15. The first journal page saved on a day +20. Stargazing: XP per answer only.

**Ranks** by total XP: Stargazer 0, Sky Reader 300, Chart Keeper 1000, Night Scholar 2500, Old Soul 6000.

### Losing

Only a Checkpoint and Stargazing can end early. Checkpoint, third miss: `bookClosed` → Vesper: "Enough for tonight. Sleep on it. It will be there tomorrow." → results with what was learned; XP earned is kept; the Checkpoint can be retried at once. A miss never makes a sound louder than a soft "hm".

## The course

`src/content/course.ts`. A unit has 2 to 4 lessons and a Checkpoint. Lesson ids: `u<unit>.<n>` and `u<unit>.cp`; a person's branch: `p<P>.<1|2>.<n>` and `p<P>.<1|2>.cp`; `tonight`; `stargazing`.

| Unit | Title | Lessons | Teach groups, in order | Pool |
|---|---|---|---|---|
| 1 | Your big three | 2 | L1: the Sun's planet card, the player's Sun, the Moon's planet card, the player's Moon. L2: the rising planet card, the player's rising, the player's element | all of those items |
| 2 | Fire, earth, air, water | 2 | L1: the four elements. L2: the three modes | `z.element.*`, `z.mode.*` |
| 3 | Rulers and seasons | 4 | three sign cards each, in zodiac order (a season a lesson): a sign card teaches four facts, and four signs a lesson left 42% of the unit never asked before its Checkpoint | `z.glyph.*`, `z.season.*`, `z.ruler.*`, `z.opposite.*` |
| 4 | How you talk, love and push | 2 | L1: Mercury and Venus (planet card, then the player's). L2: Mars (planet card, then the player's) | `z.planet.*`, `z.pglyph.*` for the three; `c.0.sign/means/do` for the three |
| 5 | Your houses | 3 | L1: houses 1–3 and 4–6. L2: houses 7–9 and 10–12. L3: one card per house the player has planets in (at most 6, fullest first), and the chart ruler | `z.house.*`, `c.0.house.*`, `c.0.ruler` |
| 6 | Your aspects | 2 | L1: conjunction, opposition, square. L2: trine, sextile, then the player's 4 tightest aspects | `z.angle.*`, `z.feel.*`, `c.0.aspect.*` |
| 7 | The slow planets | 2 | L1: Jupiter and Saturn (planet card, then the player's). L2: Uranus, Neptune, Pluto (the same) | `z.planet.*`, `z.pglyph.*` for the five; `c.0.sign/means` for the five |
| 8 | The sky today | 2 | L1: sky facts 0–4. L2: sky facts 5–9 | `z.sky.*` |
| P·1 | {name}'s chart | 2 | L1: their Sun and Moon. L2: their rising, Mercury, Venus, Mars, element | `c.<P>.*` |
| P·2 | The two of you | 2 | L1: synastry aspects 1–3. L2: aspects 4–5 | `s.<P>.*`, with review from `c.<P>.*` and `c.0.*` |

Without a birth time, `asc`, house and ruler items don't exist: unit 1's lesson 2 teaches the element only, and unit 5 has 2 lessons. A lesson whose pool has fewer than 4 items fills its questions from the review pool. A pair with fewer than 3 synastry aspects in orb widens every orb by 2° once; if there are still fewer than 2, "The two of you" uses the closest aspects regardless of orb so that it always has at least 2.

**Unlocking.** Unit *n* + 1 opens when unit *n*'s Checkpoint is passed. A unit's lessons open in order and its Checkpoint opens when they are finished. A person's branch opens once unit 1 is passed; its second unit when its first is passed. Tonight's Sky is open from the first day. Stargazing opens after unit 8.

**Constellations.** Passing a Checkpoint awards one: units 1–8 are the Lamp, the Hearth, the Calendar, the Letter, the House, the Bridge, the Mountain, the Weathervane. A person's two units award the Knot and the Two Lanterns.

## Tonight's Sky

A scene, not a reading, followed by an optional review reading. Rewards once per calendar day; it can be re-read later the same day.

1. **Check-in**, if a small thing from an earlier day is open: its text, and two buttons, DID IT and NOT THIS TIME. Did it: +15 XP, `kept` + 1, Vesper from the `kept` set. Not this time: Vesper from the `skipped` set (never a scolding). A small thing more than 3 days old is closed without asking.
2. **The Moon:** tonight's Moon sign and phase, the sign's `mood` and the phase's `note`.
3. **The transit:** the heaviest transit to the player's chart, as "{Planet} {kind phrase} your {natal noun}", then the transit's `tradition`. Or a quiet-sky line.
4. **A retrograde note** if Mercury, Venus or Mars is retrograde (the first of those).
5. **The affirmation:** from the set for the Moon's element tonight, index `(day × 7 + sunSignIndex) mod 24`.
6. **The small thing:** its kind from the transit planet (Sun `outside`, Mercury `say`, Venus `connect`, Mars `move`, Jupiter `notice`, Saturn `sleep` on even days and `tidy` on odd) or, on a quiet sky, from the Moon's element (fire `move`, earth `tidy`, air `connect`, water `rest`); index `(day × 4 + sunSignIndex) mod 15`. It becomes the open small thing.
7. **The Learn offer**, once, from the third day after the chart was finished, if no lesson has ever been finished (see "The first run"): START A LESSON or NOT NOW.
8. **The page:** "Tonight's page is ready when you are." WRITE opens the journal's page for tonight (see "The journal"); NOT TONIGHT moves on. Shown only if tonight has no page yet.
9. **The review:** if anything is due, REVIEW (n) starts a Tonight's review reading; otherwise DONE. Either way the day counts for the streak and the +30 once step 6 is reached. CONTINUE on the review's results comes back to this last page (as WRITE does from the journal), not to the Moon again.

**Streak:** days in a row on which Tonight's Sky was read, a journal page was saved or any reading was finished. Missing a day resets it. No freezes, no nagging.

## The journal

Mindful journaling, one page a night, kept on the device and read by no one else. The sky supplies the prompt; the practice is the ordinary, well-tested kind: naming feelings, three good things, checking a worry against the evidence, writing to yourself as you would to a friend.

**A page** belongs to a calendar day: `{ day, weather, promptId, text, updated }`. One page per day; it can be opened again and edited or deleted at any time. Text is at most **2,000** characters (`JOURNAL.maxChars`), typed with the device keyboard in a multi-line field over the canvas.

**Writing tonight's page**, in order, each step skippable:

1. **Three breaths with the Moon** (really six): a Moon disc that waxes for a 4 s in-breath and wanes for a 6 s out-breath, six times, one minute. "Breathe in as she fills. Out as she empties." SKIP is always on screen.
2. **The weather inside:** one tap on five icons: clear, breezy, cloudy, rain, storm. It is a label for the player, never a score, and nothing reacts differently to "storm" than to "clear" except Vesper's one line.
3. **The prompt**, chosen by `journalPrompt(sky, you, day)`: on even days from the Moon's phase tonight (new: beginnings and intentions; waxing: effort and what is growing; full: noticing and gratitude; waning: letting go and rest), on odd days from the player's natal Moon sign ("Your Moon is in Capricorn. What did you carry today that wasn't yours to carry?"); index `(floor(day / 2) × 5 + sunSignIndex) mod (set size)`, so that every prompt of a set comes round. NEW PROMPT steps to the next one in the same set, as often as wanted.
4. **The page:** the prompt at the top, the text field under it, DONE. An empty page is not saved. There is no minimum length and no word count on show.

**Prompts** (`content/journal.ts`): 4 phase groups × 12 and 12 natal Moon signs × 3, 84 in all, each at most three lines. Each is one question in the second person that can be answered in two sentences or twenty. They draw on: three good things; naming the feeling and where it sits in the body; the worry, the evidence for it, and a kinder reading; what you would say to a friend in your place; something you did well; something you can put down; one thing tomorrow-you will thank you for; a boundary you kept or wish you had. Vesper's rules apply; in addition no prompt asks the player to relive the worst thing that happened to them, and none asks about another person's faults.

**Rewards:** the first page saved on a day is +20 XP (`XP.journal`) and counts for the streak. Nothing else: no streak of its own, no badges for length, no nagging on nights without a page.

**The Journal screen** (title menu: JOURNAL): TONIGHT'S PAGE at the top (WRITE, or the page's first line and EDIT once written); under it "the last four weeks", a strip of 28 nights with each night's Moon phase and, where a page exists, its weather icon; then every page, newest first (date, phase icon, weather icon, first line), in a scrolling list. Opening a page shows it on paper with its prompt, EDIT and DELETE (asks once). At the bottom of the list: EXPORT (every page as one plain-text file, oldest first, `sensible-stars-journal.txt`: a download in a browser, the system share sheet in the apps) and one dim line: "If tonight is heavy, About has places to turn."

**Privacy and safety.** Pages are stored on the device, separately from the rest of the save (one storage key per month, so writing a page never rewrites the others), and never leave it except through EXPORT. Nothing reads, scores or analyses what is written: no keyword matching, no summaries, no "insights". DELETE EVERYTHING deletes the journal; RESET PROGRESS does not.

**Tonight's Sky** offers the page after the small thing: "Tonight's page is ready when you are." WRITE opens it at step 1; NOT TONIGHT moves on, without comment.

## Vesper

A luna moth in a cardigan with reading glasses and a mug. Warm, a little wry, unhurried. She never uses exclamation marks and never scolds. Line sets in `content/vesper.ts` (the counts are minimums):

| Set | When | Lines |
|---|---|---|
| `greet` | title, first visit of the day | 8 |
| `back1`, `back3`, `back7` | title after 1–2, 3–6, 7+ days away | 4 each |
| `lessonStart` | a lesson begins | 8 |
| `checkpointStart` | a Checkpoint begins | 6 |
| `right` | a right answer | 14 |
| `rightStreak` | the 4th and later right answer in a row | 8 |
| `wrong` | a miss (shown before the `why`) | 10 |
| `closeBook` | the 3rd miss in a Checkpoint | 4 |
| `lessonEnd`, `checkpointPass`, `flawless` | results | 6, 6, 4 |
| `kept`, `skipped` | the check-in | 6 each |
| `quiet` | a quiet sky | 6 |
| `cast` | while a chart is cast, and when the big three are named | 6 |
| `unknownTime` | a chart with no birth time | 3 |
| `aboutPerson` | the first time a person's chart opens | 6, with `{name}` |
| `stargazing` | Stargazing begins | 4 |

Moods (which pose is drawn): `calm`, `pleased`, `thinking`, `sleepy`.

## Screens and flow

Buffer coordinates, 240 wide, 400 to 520 tall. Every screen has the night sky behind it.

- **Boot → Title.** The logo, Vesper with a line, and the menu: TONIGHT'S SKY (with a dot when unread today), LEARN (with a dot while it is on offer, see "The first run"), JOURNAL (with a dot on the evening tonight's page was left for later), MY CHART, PEOPLE, STATS, SETTINGS, ABOUT. The streak and rank sit under the logo. First launch goes to Onboarding instead, and until the first run is finished the title sends the player back to it.
- **Onboarding** (the chart; step 1 of "The first run"). Vesper, two pages. Then the birth form for the player: name, date, time (with I DON'T KNOW), place. Then the cast: the wheel spins up over 2.4 s, the planets drop in one every 0.15 s, and the big three are named one per tap. Its last button is TODAY'S READING, which goes on to the rest of the first run. It never goes to the lessons.
- **Birth form** (a scene of its own, used for the player and for people): one field per row; date as three steppers (day, month, year); time as two steppers and an AM/PM toggle (24-hour is a setting); place as a search field with up to 6 results, or manual entry.
- **Learn** (the course; the screen's heading is LEARN). A vertical path of unit nodes, each with its lessons as dots and its constellation once earned; person branches are listed after unit 8 under "The people in your sky", one row per person. Tapping an open lesson shows its title and START.
- **Reading** (`GameScene`), top to bottom: the HUD row (progress, candles for misses in a Checkpoint or Stargazing, pause), the mini wheel (88 px) with Vesper and her bubble beside it, the card, the options.
- **Results:** right out of asked, XP with the bonuses listed, items that moved up (up to 6, with their new strength name), a constellation if one was earned, Vesper's line; AGAIN (a Checkpoint that was failed), CONTINUE.
- **My Chart:** the wheel, large (200 px). Tap a glyph for its three-part card; under the wheel a scrolling list of every placement ("Moon · Capricorn 14° · 6th house"). A second page lists the natal aspects. Glyphs are tinted by how well their items are known (the average strength of that body's items: pale to gold).
- **People:** the list (name, kind, Sun · Moon · rising glyphs), ADD (opens the birth form), and per person: CHART, THE TWO OF YOU, EDIT, DELETE.
- **The two of you** (synastry): the two wheels, the player's inside and the other's outside, with lines for the top five aspects; a list of them; tap one for its three-part card.
- **Stats:** rank and XP, streak and best streak, small things kept, nights with a journal page, items by strength (a six-bar histogram), constellations, Stargazing best.
- **Settings:** music volume, sound volume, haptics, 24-hour time, reset progress (keeps people), delete everything. Both resets ask twice.
- **About:** what the app is (the positions are astronomy; the meanings are tradition; the advice is the kind that helps anyone), that it is not medical advice or therapy, where to turn ("If you are in danger or thinking of harming yourself, call your local emergency number. In the US, call or text 988."), the privacy line (nothing leaves this device), credits (astronomy-engine, GeoNames), version, and the privacy policy link. At the very end of the text, under its own heading, START OVER (see "The first run").
- **Pause:** RESUME, SETTINGS, LEAVE (asks once; XP so far is kept, the lesson is not counted).

## The first run

What a new player meets, in order. The lessons are not part of it: the app is a chart, a daily reading and a journal first, and the course is there for whoever wants it.

1. **Your chart.** Onboarding, as above: Vesper's two pages, the birth form, the cast, the big three. TODAY'S READING ends it.
2. **Today's reading.** Tonight's Sky under the heading TODAY'S READING: the Moon, the transit (or a quiet sky), any retrograde note, the affirmation, the small thing. No check-in, no journal offer, no review, no Learn offer. It counts the day exactly as Tonight's Sky does (the +30, the streak, the open small thing), so tomorrow's check-in works. Its last button is A QUICK TOUR.
3. **A quick tour.** Three cards, one at a time, each with Vesper, a heading, two or three short lines, TRY IT, NEXT and a quiet SKIP THE TOUR, counted "1 OF 3". The Journal (one page a night, a prompt from the sky, private to this device), People (add a partner, a friend, family; see the two charts together), Learn (short lessons on your own chart and the zodiac, a few minutes at a time, whenever you want them). TRY IT opens that screen; BACK from it continues with the next card.
4. **Add someone.** "Who would you like to see beside you?" ADD SOMEONE opens the birth form for a new person, then their short cast, then step 5; CANCEL in the form asks again; NOT NOW goes on. Left out if someone was already added during the tour.
5. **Tonight's page.** Tonight's actual journal prompt, with WRITE NOW (the page, then the title) and LATER TONIGHT (the title). Either ends the first run. Left out if tonight already has a page. After LATER TONIGHT the title's JOURNAL wears the unread dot for the rest of that day, until tonight's page exists; Tonight's Sky keeps offering the page as it does on any night.

**It is a saved sequence** (`firstRun` in the save: the step, and the day the chart was finished). Each button saves the step it leads to before anything else happens, and the reading saves the tour as next the moment the small thing is reached. So a reload resumes at the same card, and BACK from any detour, which lands on the title, returns to the first run at its current step. BACK in the reading before the small thing returns to a card that offers the reading again (READ IT). Nobody who used the app before the first run existed is sent through it.

**Learn is offered, never pushed.** From the third day after the chart was finished (`today - firstRun.day >= 3`), to someone who has never finished a lesson, Tonight's Sky has one extra page after the small thing: Vesper says there are short lessons on the player's own chart whenever they want them, with START A LESSON (the next lesson on the path, which returns to Learn) and NOT NOW. It is shown once, whichever is tapped. From the same day the title's LEARN wears the dot, until a lesson is finished or the Learn screen is opened (from the tour's TRY IT as much as from the menu). Opening Learn works from the first minute. RESET PROGRESS does not replay the first run, though it does allow the offer to be made once more.

**START OVER** (About, at the end of the text) asks once, naming what goes: "This removes your chart, your people, your progress and your journal from this device. It can't be undone." START OVER or KEEP. It does what Settings' DELETE EVERYTHING does, with one question instead of two, and goes to Onboarding; it is there so that the first run can be met again.

## Save data (`src/meta`)

Version 2 (version 1 had no `firstRun`). Everything is normalized on load, and an older save is migrated there.

- `settings`: `music` 0..1 (default 0.5), `sfx` 0..1 (default 0.8), `haptics` (true), `clock24` (false).
- `people`: an array of `{ id, name, kind, birth }`, the player first; `nextPersonId`.
- `memory`: a map from item id to `{ s, due, seen, wrong }`.
- `progress`: finished lesson ids, passed Checkpoint ids, best right-count per lesson.
- `xp`; `streak`: `{ day, length, best }`.
- `tonight`: `{ day }` (the last day read); `small`: `{ day, id, state: 'open' | 'kept' | 'skipped' | 'expired' } | null`; `kept` total.
- `stargazingBest`.
- `seen`: flags for one-time moments (`onboarded`, `aboutPerson.<P>`, `learnOffer` once Tonight's Sky has made its Learn offer, `learnOpened` once the Learn screen has been opened).
- `firstRun`: `{ step, day, later }`. `step` is `reading`, `tour.journal`, `tour.people`, `tour.learn`, `add`, `page` or `done`; `day` is the day the chart intro was finished (-1: never); `later` is the day tonight's page was left for LATER TONIGHT (-1: never). **Migration:** a save with no `firstRun` that is already onboarded gets `step: done` and `day` = its `streak.day` when that is a real day, else today; any other gets `reading` and -1. RESET PROGRESS keeps it.
- `stats`: readings finished, questions answered, right answers, nights with a journal page.
- `journalDay`: the last day a page earned its XP.
- The journal itself is not in this object: `src/meta/journal.ts` keeps it under its own keys, `journal.<YYYY-MM>` → that month's pages.

## Audio

Music: three slow chiptune loops, quiet. `theme` (menus; 68 bpm, a music-box lead in a major key over a soft pulse pad), `reading` (during readings; 64 bpm, sparser, no drums), `nightcap` (results and Tonight's Sky; 60 bpm). No drums louder than a soft tick.

Sound effects (ids are a contract): `ui_move`, `ui_confirm`, `ui_back` (the scaffold's, retuned softer), `page` (a card arrives), `chime` (right), `chime_hi` (right, 4th in a row and later), `hm` (wrong: a low soft wooden note), `candle` (a Checkpoint miss: a small puff), `close_book` (the 3rd miss), `shimmer` (a constellation), `star` (a glyph on the mini wheel steps up a tint, 0.2 s after a right answer about that body), `cast` (the wheel spinning up; a skip fades it out), `drop` (a planet lands), `kept` (the check-in), `tick` (a stepper), `breath_in` and `breath_out` (the journal's breathing: two soft swells, 4 s and 6 s).

## Dev moments

`?lesson=<id>` boots into that reading with the `?save=all` save; `?t=N` skips N questions in (answered right). `?scene=chart|people|pair|tonight|course|stats|about|onboarding|form|journal|page|cast|firstrun` boots to that screen. `?scene=firstrun` is the first run on a throwaway save (the sample player, onboarded today) at step `reading`; `&step=tour.journal|tour.people|tour.learn|add|page` picks the card. `?day=N` overrides today's day number. `?save=fresh|mid|all` (`src/ui/debugSaves.ts`): `fresh` has nobody in it, so it is a first launch and the whole first run; `mid` and `all` are past the first run (`firstRun.step` is `done`). `mid` is a player in unit 3 with one person, a mixed memory, a streak of 4, yesterday's small thing still open and three journal pages; `all` is a player and two people, everything passed, memory mostly strong with about a tenth due today, and six journal pages. The sample people are fictional (Juniper, Sol, and Wren, whose birth time is not known), born in real cities from the table. A dev save and its journal live in memory and never touch what is stored.

## Balance

Measured by `tests/sim/balance.test.ts`: bots take the whole course (the main path, then one person's branch) three readings a day, on the fixture charts, with no nightly review, and a Checkpoint the book closed on is tried again the next day. A bot answers right with a chance of 0.6 (novice), 0.85 (typical) or 0.97 (expert) on an item at strength 0 or 1, plus 0.05 for each strength above that, capped at 0.99. Targets for a first try at a Checkpoint after doing its unit's lessons once: expert at least 95%, typical 60 to 90%, novice 10 to 40%.

| Checkpoint (first try: passed, mean misses; 200 seeds) | novice | typical | expert |
|---|---|---|---|
| 1 | 16%, 2.8 | 91%, 1.0 | 100%, 0.1 |
| 2 | 14%, 2.8 | 80%, 1.4 | 100%, 0.2 |
| 3 | 13%, 2.8 | 85%, 1.4 | 100%, 0.1 |
| 4 | 12%, 2.9 | 85%, 1.3 | 100%, 0.1 |
| 5 | 13%, 2.8 | 85%, 1.3 | 100%, 0.2 |
| 6 | 18%, 2.8 | 91%, 1.1 | 100%, 0.1 |
| 7 | 16%, 2.8 | 78%, 1.5 | 100%, 0.2 |
| 8 | 14%, 2.8 | 89%, 1.1 | 100%, 0.1 |
| P.1 | 13%, 2.8 | 84%, 1.3 | 100%, 0.2 |
| P.2 | 11%, 2.9 | 93%, 1.0 | 100%, 0.1 |
| all | 14%, 2.8 | 86%, 1.2 | 100%, 0.2 |

| Tries to pass a Checkpoint, mean (most) | novice | typical | expert |
|---|---|---|---|
| all | 6.91 (41) | 1.15 (3) | 1.00 (2) |

| Lesson, first pass (typical): teach cards + questions, minutes | cards | minutes |
|---|---|---|
| u1.1 | 4.0 + 10 | 2.1 |
| u1.2 | 3.0 + 10 | 1.9 |
| u2.1 | 4.0 + 10 | 2.1 |
| u2.2 | 3.0 + 10 | 1.9 |
| u3.1 | 3.0 + 10 | 1.9 |
| u3.2 | 3.0 + 10 | 1.9 |
| u3.3 | 3.0 + 10 | 1.9 |
| u3.4 | 3.0 + 10 | 1.9 |
| u4.1 | 4.0 + 10 | 2.1 |
| u4.2 | 2.0 + 10 | 1.7 |
| u5.1 | 2.0 + 10 | 1.7 |
| u5.2 | 2.0 + 10 | 1.7 |
| u5.3 | 7.0 + 10 | 2.7 |
| u6.1 | 3.0 + 10 | 1.9 |
| u6.2 | 6.0 + 10 | 2.5 |
| u7.1 | 4.0 + 10 | 2.1 |
| u7.2 | 6.0 + 10 | 2.5 |
| u8.1 | 5.0 + 10 | 2.3 |
| u8.2 | 5.0 + 10 | 2.3 |
| p1.1.1 | 2.0 + 10 | 1.7 |
| p1.1.2 | 5.0 + 10 | 2.3 |
| p1.2.1 | 3.0 + 10 | 1.9 |
| p1.2.2 | 2.0 + 10 | 1.7 |

**What the table says, and does not.** The targets are met overall, and unit by unit for experts and novices. A typical player comes out a few points over 90% in the units with small pools (1, 6, P.2), where ten questions a lesson get round every item more than once and the strength bonus adds up; nothing was tuned for that. `LESSON` and `SRS` are unchanged from the design's numbers.

The bot's model has two blind spots, both worth a person's judgment. It treats a fact that was on a teach card and never asked the same as one asked once, so it cannot see the difference a fourth lesson makes to unit 3; that change was made on a count of never-asked facts (42% of the pool before, 23% after), not on a pass rate. And a novice bot never learns from a `why`: it passes a Checkpoint on about one try in seven and takes a week of evenings a unit, where a person who reads the feedback would not. If real players stall there, the lever is `LESSON.checkpointStrikes`.

## Out of scope for the first release

Other house systems; Chiron, Lilith, asteroids; composite charts, progressions, returns; a transit calendar; notifications; searching the journal, photos or drawings in it, a passcode on it, importing a journal; sharing a chart as an image; more than five people; accounts or sync; languages other than English; the sidereal zodiac.

## Where this differs from the brief

- A lesson is ten **questions**, plus a teach card for anything new, so a first pass is 12 to 17 cards and a repeat is 10.
- A unit has two **to four** lessons (unit 3 has four).
- 125 zodiac items, about 42 chart items for the player and 17 for each other person.
- Synastry and transits use the classical seven bodies (Sun to Saturn) and the rising sign; the three outer planets appear in a person's own chart only.
- Mindful journaling was added after the brief was written (see the brief's addendum and "The journal").
- Person branches are listed after unit 8 on the course screen, though they open after unit 1.
