# Sensible Stars

Slug: `sensible-stars` · Bundle id: `com.comedy302.sensiblestars` · Written: 2026-12-10

## The game in one paragraph

Sensible Stars is a real birth-chart calculator with a kind, level-headed astrologer living in it. You give it your date, time and place of birth and it works out where everything was: Sun, Moon, rising sign, every planet, the houses, the aspects between them. You add the people in your life the same way and it works out the synastry between you. Then Vesper, a luna moth in a cardigan, reads it all to you. She speaks fluent astrology, and every reading lands on something that is good for a person whatever their chart says: sleep, a walk, saying the thing plainly, asking before assuming, a boundary held kindly. Each night there is a short reading with one affirmation and one small thing to do. Around that is a course that teaches you your own chart, their charts and the zodiac itself, with a spaced-repetition scheduler that keeps bringing back what you forget, the way a language app does.

## The user's description

> Use the game factory to make another not-quite-a-game. This one is astrology focused. We want positive affirmations and advice which is designed to improve the user's mental health, delivered with the trappings of astrology - so they're giving us as much detail as they have about their date and time of birth, so we know they're a Gemini with a Scorpio rising and whatever other fractal level of detail the astrology apps rely on; they give us their partner's information too, or friends or whatever, and we work out "synastry," but our ultimate goal is to encourage healthy boundaries and good life habits, not arbitrarily quitting one's job and moving to Sedona to sell crystals or whatever. We can have a spaced repetition component with memorizing the details and implications of one's own chart and one's partner's chart and perhaps trivia about the zodiac

## The core mechanic

**The chart is real; the advice is sound.** Two halves, and the app is the join between them.

**The calculator.** From a birth date, time and place it computes the ecliptic longitude of the Sun, Moon, Mercury, Venus, Mars, Jupiter, Saturn, Uranus, Neptune and Pluto, the Ascendant and Midheaven, the Moon's north node, whole-sign houses (my call), which planets are retrograde, the balance of elements and modes, and the major aspects (conjunction, sextile, square, trine, opposition) with orbs. The positions come from a proper astronomy library bundled into the app (my call: `astronomy-engine`, MIT, works offline), so the signs match what any serious astrology app would say. The place is picked from a built-in list of about 1,500 cities with coordinates and time zones (my call; the device's own time-zone database handles historical daylight saving), or typed as latitude, longitude and UTC offset. If the birth time is unknown, the chart is cast for noon and everything that depends on the time (rising sign, houses, Midheaven, and the Moon when it changed sign that day) is marked "needs a birth time" and left out of the lessons.

**The reading.** Every fact in the chart has a card with three parts, always in this order:

1. **What tradition says**, as a strength or a style, never a fate. "Moon in Capricorn: you feel safe when things are in order."
2. **An affirmation** in the first person. "I am allowed to rest before everything is finished."
3. **The small thing**: one concrete, doable action. "Pick the time you stop working tonight, and say it out loud to someone."

The small things come from what is known to help people: regular sleep, movement, daylight, eating properly, time with friends, naming feelings, self-compassion, checking a worried thought against the evidence, asking for what you need plainly, saying no without a speech, repairing after an argument, taking a break when flooded. The chart decides which one you hear and in what voice. It never decides whether it is good advice.

**Synastry.** Add a partner, friend, parent, child or colleague and the app overlays the two charts and finds the aspects between them. Each one reads the same three ways, with the small thing being something to do *with or for that person*. Your Mars square their Moon: "Tradition says sparks. Agree now, while you're both calm, on the word either of you can say to pause an argument for twenty minutes."

**Vesper's rules** (they bind every line of content):

- No predictions of events. The sky describes weather, not what will happen.
- No big moves. Nothing ever suggests quitting, moving, breaking up, getting together, spending or investing.
- No pair is "incompatible" and no pair is "meant to be". A hard aspect is a skill the two of you get to practise; an easy one is something to not take for granted.
- A chart explains a style. It never excuses a behaviour, yours or theirs.
- No medical claims and no diagnoses. The About screen says the positions are astronomy, the meanings are tradition, the advice would be good for anyone, and none of it replaces a doctor or a therapist; it points to local emergency services and crisis lines (988 in the US).
- The famous scares get the sensible answer. Mercury retrograde: "The ancient remedy is to re-read it before you send it."

**The quiz.** Lessons ask multiple-choice questions, four options, one tap (my call). Three families:

- *The zodiac*: each sign's element, mode, ruling planet, glyph, season and opposite; what each planet, house and aspect stands for.
- *Your chart and theirs*: "Your Moon is in…", "Their Venus is in…", "Which house holds your Mars?", "Your Sun and Saturn make a…".
- *What to do with it*: "Their Moon is in Cancer and they've gone quiet. Vesper's first move?" → "Ask, don't guess." These are the ones that matter, and they are about half of every lesson after unit 1.

Controls: tap an option; keys `1`–`4` or arrows and `Enter`; `Space` to continue. Names and the city search use the device's own keyboard through a text field laid over the canvas (my call).

**Spaced repetition.** About 110 zodiac items, about 45 items per chart (yours and each person's), and up to 10 per pairing. Each has a strength from 0 (new) to 5 (mastered). A right answer moves it up and brings it back later in the lesson, then at 1, 3, 7 and 21 days. A miss drops it to 1 and brings it back within three to six cards. Chart items belong to a person: edit their birth details and their items start again.

## A run, minute by minute

A run is one **reading**: ten cards, about two minutes.

- **0:00** Vesper names it ("Your Moon, and what it wants. Tea first.").
- **0:05–1:50** New material arrives as a teach card (the three-part reading over the part of the chart wheel it is about), and comes back a few cards later as a question. Old material arrives as questions. Right: a chime, the star on the wheel brightens, Vesper adds a line. Wrong: no buzzer; the right answer is shown, Vesper says why, and the card returns.
- **End** Results: right out of asked, XP, items that moved up, the streak, and one small thing to take away.

Three kinds per unit: **two lessons**, which can't be failed, and a **Checkpoint**: twelve questions, no teach cards, and on the third miss Vesper closes the book ("Enough for tonight. Sleep on it, and it will be there tomorrow.") Passing awards the unit's constellation and opens the next unit.

**Tonight's Sky** is the daily loop, open from the first day: today's Moon sign and phase and the strongest transit to your chart, read the usual three ways; a check-in on yesterday's small thing (Did it / Not this time, and "not this time" is never scolded); then whatever is due for review, up to 15 questions. Finishing it extends the streak.

## What is in the world

- **Vesper**, a luna moth in a cardigan with reading glasses and a mug. Warm, a little wry, unhurried, on your side. About 120 lines. When you come back after days away: "There you are. The sky kept. So did I."
- **The wheel**: your chart, twelve houses, sign glyphs round the rim, planet glyphs inside, aspect lines across. Tap anything for its card. Each planet's glyph goes from pale to gold as you learn it.
- **The people**: you plus up to five others (my call), each with a chart, a relationship kind (partner, friend, family, colleague) that chooses the wording, and a two-wheel synastry view.
- **Cards**: 120 planet-in-sign readings (ten bodies × twelve signs), 12 rising signs, 12 house themes, about 110 synastry readings (each pair of planets, easy and hard), 12 Moon signs × 8 phases for the daily sky, and pools of about 120 affirmations and 120 small things sorted by kind.
- **Constellations**: one per unit, collected on the course path.

## Structure and progression

The main path, eight units:

1. **Your big three**: Sun, Moon and rising.
2. **Fire, earth, air, water**: elements and modes of the twelve signs.
3. **Rulers and seasons**: glyphs, dates, ruling planets, opposites.
4. **How you talk, love and push**: your Mercury, Venus and Mars.
5. **Your houses**: the twelve themes and where your planets live.
6. **Your aspects**: the five angles, and the tightest ones in your chart.
7. **The slow planets**: Jupiter to Pluto, and Saturn as the patron of habits.
8. **The sky today**: transits, Moon phases, retrogrades, and how little to panic.

For each person added, a branch of two units (my call), open once unit 1 is passed: **Their chart** (their big three, Mercury, Venus and Mars, and how to be good to someone built that way) and **The two of you** (your strongest synastry aspects and the practice each one asks for).

After unit 8, **Stargazing**: endless mixed questions from everything, ending on the third miss, with the best run kept.

Carried between sessions: the people and their birth details, every item's strength and due date, completions, constellations, XP and rank (Stargazer, Sky Reader, Chart Keeper, Night Scholar, Old Soul), the streak, small things kept, and settings. Menus: title, the course, your chart, people, synastry, Tonight's Sky, stats, settings, about, pause and results.

Silent help (my call): in a Checkpoint, after two misses the scheduler leans toward the items the player knows best for the next few questions. Nothing is shown.

## Look and sound

A clear night seen from a warm room. Chunky pixel art at 240 px wide: deep indigo and plum sky, a few slow stars, candle-gold glyphs, cream card paper, soft teal and rose accents, Vesper pale green. The wheel is pixel art too (my call), with overlapping planets fanned apart. Nothing flashes and nothing is red: a wrong answer dims, it does not alarm.

Music: a slow lullaby chiptune near 70 bpm, soft pulse waves and a music-box lead, quiet enough to leave on. Effects: a glass chime for right, a low wooden "hm" for wrong, a page turn, a shimmer when a constellation completes.

## Showpiece moments

1. **The chart being cast.** Birth details go in, the wheel spins up out of the dark, planets drop into their houses one by one, and the big three are named.
2. **The two wheels.** A second chart slides over the first, lines draw between the planets, and Vesper gives the most grounded relationship advice anyone has had from an astrology app.
3. **The anticlimax.** "Mercury is retrograde." Beat. "Re-read it before you send it."
4. **Your chart turning gold**, glyph by glyph, as it is learned.

## First release

In 1.0: the chart calculator, the wheel, you plus five people, synastry, all card content above, the eight units and the per-person branches, Checkpoints, Tonight's Sky with the small-thing check-in, Stargazing, the scheduler, streak, XP and ranks, Vesper's lines, offline use, saves in local storage. The web build is the whole thing.

Left for later: other house systems (Placidus, equal), Chiron, Lilith and the asteroids, composite charts, progressions and returns, a transit calendar, reminders and notifications, sharing a chart as an image, more than five people, accounts or sync, languages other than English.

## Business

Free, with no ads, no accounts and no tracking. Names and birth details never leave the device, and the privacy page says so. Later packs (composite charts, the year ahead, more people) are the candidates for paid content. It is filed as lifestyle or entertainment, not health, and makes no health claims in its listing.

## Calls I made

- Name "Sensible Stars", slug `sensible-stars`.
- The guide is Vesper, an original luna moth astrologer; warm rather than deadpan.
- The app is honest about itself: an About screen says the positions are astronomy, the meanings tradition, and the advice good for anyone.
- Vesper's six rules, above, bind all content: no predictions, no big moves, no "incompatible", no excuses, no medical claims, sensible answers to the famous scares.
- Every reading is three parts: tradition, affirmation, small thing.
- Positions come from the bundled `astronomy-engine` library, not hand-written tables.
- Whole-sign houses; tropical zodiac; five major aspects; mean north node; no Chiron in 1.0.
- A built-in list of about 1,500 cities, with manual coordinates as the fallback; the device's time-zone database supplies historical offsets.
- An unknown birth time casts a noon chart and leaves time-dependent facts out.
- Questions are four-option multiple choice; text entry uses the device keyboard over the canvas.
- A reading is ten cards; a Checkpoint is twelve questions and ends on the third miss; Tonight's Sky reviews at most fifteen.
- Two lessons and a Checkpoint per unit; eight units on the main path; two more per person added; Stargazing after unit 8.
- You plus up to five people; each has a relationship kind that changes the wording.
- Strengths 0 to 5 with intervals of same lesson, 1, 3, 7 and 21 days; chart items reset when birth details change.
- The daily small thing is checked off the next day, and skipping it is never scolded.
- Pixel-art wheel at 240 px; no red and no flashing; quiet lullaby music that plays during lessons.
- Silent help after two misses in a Checkpoint.
- The web build is the full app, everything in 1.0 is free, and nothing leaves the device.

## Addendum, 2026-12-10: mindful journaling

Added by the user after the brief was shown:

> Kaiser would like mindful journaling added to Sensible Stars as a feature.

One page a night, private to the device. The sky supplies the prompt (the Moon's phase one night, the player's own Moon sign the next); the practice is the evidence-based kind: naming feelings, three good things, checking a worry, writing to yourself as to a friend. A page can start with a minute of breathing with the Moon and a one-tap "weather inside". Tonight's Sky offers the page after the small thing, and the title menu has a Journal with every past page, a four-week strip of Moon phases and weather, and a plain-text export.

Calls I made: one page per day, editable and deletable; 2,000 characters; 84 prompts; the breathing and the weather are optional; +20 XP and the streak for a night's first page, and no other gamification of writing; nothing ever reads or analyses a page, and pages leave the device only through EXPORT; DELETE EVERYTHING removes them.
