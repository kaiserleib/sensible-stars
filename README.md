# Sensible Stars

Sensible Stars is a birth-chart calculator with a level-headed astrologer in it. You enter when and where you were born and it works out your chart: where the Sun, the Moon and the planets really were, by astronomy. Then Vesper, a luna moth in a cardigan, reads it with you. Every reading has three parts: what astrology has traditionally said about a placement, an affirmation you could believe, and one small thing to do today, such as going to bed half an hour earlier or thanking someone specifically. The advice is the kind that is good for anyone, under any sky.

On top of the calculator is a course, built the way a language app is: short lessons, Checkpoints, and a spaced-repetition scheduler that brings back what you miss, today and on later days. It teaches you your own chart, the zodiac, and the charts of up to five people you add. Tonight's Sky is the daily visit: the Moon, the day's transit to your chart, an affirmation, a small thing, and a journal page if you want one. It is free, with no ads, no accounts and no tracking, and everything you enter stays on your device.

**Use it:** https://kaiserleib.github.io/sensible-stars/

**It is entertainment and reflection, not medical advice and not therapy.** It predicts nothing, passes no verdict on you or on anyone you love, and never suggests a decision that is hard to undo. If you are in danger or thinking of harming yourself, call your local emergency number; in the US, call or text 988.

It is a web app first (it installs as a PWA and works offline) and is wrapped for iOS and Android with Capacitor. All the art is pixel maps written in code, and the music and sound are synthesised at run time: the repository has no image or audio files.

## What is in it

- **The chart.** Tropical zodiac, whole-sign houses, the ten planets with the rising sign, the Midheaven and the north node, the five major aspects, retrogrades, and your balance of elements and modes. A birth with no known time is cast for noon and leaves out everything that depends on the hour.
- **Places.** 10,224 cities built in, searched on the device, with historical time zones from the device's own data; or type a latitude, a longitude and a UTC offset.
- **Readings.** A three-part card for every placement, house, aspect and transit: tradition, affirmation, small thing.
- **The course.** Eight units, from your big three to the sky today, each ending in a Checkpoint that awards a constellation. Then Stargazing, an endless review.
- **People.** Add a partner, a friend, a relative or a colleague: their chart, a two-unit branch of the course about them, and The Two of You, the five strongest links between your charts, each read as a skill to practise or something not to take for granted.
- **Tonight's Sky.** A few minutes a day, and a review of whatever the scheduler says is due.
- **The journal.** One page a night under a prompt from the sky, after three slow breaths if you want them. Pages are kept on the device, read by nobody, and exported as a text file when you ask.

## The words, and the rules they follow

The app exists to deliver its text, and every line a person can read obeys [Vesper's rules](docs/design.md#vespers-rules-binding-on-every-line-of-text): no predictions, no big moves, no verdicts on a pair, no excuses for behaviour, no medical claims, sensible answers to the famous scares, and kind, plain and short.

The words live in `src/content/`:

```
readings/       the Sun, Moon, rising and every planet in each sign; houses; aspects
synastry*.ts    what two charts make together
daily.ts        Moon moods, phases, transits, retrograde notes
affirmations.ts, smallThings.ts
scenarios.ts    the "what would help" questions and their unhelpful answers
teach.ts, skyfacts.ts, zodiac.ts    what the course teaches
journal.ts      the journal prompts
vesper.ts       everything Vesper says
```

`tests/content-rules.test.ts` holds every string to the banned-word list, plain ASCII and a length measured in pixels; `tests/content-cross.test.ts` checks that no advice is given twice; `tests/screen-text.test.ts` does the same for text written outside `src/content`. `node tools/readthrough.mjs` writes out every card the course can show for two example charts, for reading in one sitting. No astrologer has reviewed the text.

## Run it

Needs Node 22.12 or newer (it is built and tested on Node 24).

```
npm ci
npm run dev        # http://localhost:5173, also reachable from a phone on the same network
```

The checks:

```
npm run build      # type-check and build to dist/
npm run test       # unit and headless simulation tests (Vitest)
npm run lint       # eslint + prettier --check
npm run e2e        # Playwright suite (not while a dev server is running here)
node tools/pwa/offline-check.mjs   # after a build: serves dist/ from a sub-path, reloads it offline
```

Dev pages: `/tools/gallery.html` (palettes, fonts, sprites, the wheel, cards, forms, Vesper, menus, the app icon) and `/tools/audio.html` (sound effects and songs).

## Controls

One thumb, taps only.

| | A question | A card or feedback | Menus | Pause |
|---|---|---|---|---|
| Touch / mouse | Tap an option | Tap CONTINUE or the card | Tap; drag a list to scroll | Pause button |
| Keys | `1` to `4` | `Space` / `Enter` | Arrows, `Enter`, `Esc` back | `Esc` / `P` |

Names, city search and journal pages use the device keyboard.

## URL flags

These work on the dev server (`npm run dev`), not in the published build, except `?seed`. Combine them with `&`.

| Flag | What it does |
|---|---|
| `?save=fresh` / `mid` / `all` | A throwaway in-memory save and journal: a new player, one in unit 3, or one who has passed everything. The stored save is untouched |
| `?lesson=ID` | Boot straight into a reading: `u1.1`, `u3.cp`, `p1.1.2`, `tonight`, `stargazing` |
| `?scene=NAME` | Boot to a screen: `chart`, `people`, `pair`, `tonight`, `course`, `stats`, `about`, `onboarding`, `form`, `journal`, `page`, `cast` |
| `?t=N` | Start a reading `N` questions in |
| `?day=N` | Set today's day number, to see streaks break and reviews come due |
| `?seed=XXXX` | Seed a reading's random numbers (works in the published build too) |
| `?mute`, `?debug` | Start muted; show the perf readout |

The rest, and the `window.__game` hooks the tests and tools drive the app with, are in `docs/tech-stack.md` → "Dev hooks".

## Where things are

```
src/astro/      the chart calculator: the only place a position comes from
src/places/     the city table and its search
src/content/    the words and the tunables: readings, the course, the scheduler's numbers
src/lore/       turning a chart into the words on a card
src/sim/        the world and its types (the contracts)
src/game/       one folder per part of a reading: questions, scheduler, card, director, Vesper, HUD
src/scenes/     title, course, chart, people, the two of you, Tonight's Sky, journal, settings, about
src/gfx/        the canvas renderer, sprites, fonts
src/art/        every sprite, as string grids
src/audio/      synthesised effects and songs
src/meta/       the save and the journal store
src/platform/   web and Capacitor behind one interface
tests/          headless playthroughs, balance, content rules, PWA checks
e2e/            the Playwright suite
tools/          the gallery, the audio page, the PWA plugin, the read-through, release and ad scripts
docs/           design, tech stack and contracts, art direction, mobile and release
tickets/        the tickets that built it, each with notes on what was and was not verified
```

- `docs/design.md`: the app in numbers: the calculator, the readings, the scheduler, the course.
- `docs/tech-stack.md`: architecture, contracts, dev flags and hooks.
- `docs/art-direction.md`: the pixel art rules, the palette, every sprite.
- `docs/mobile.md`: the PWA, Capacitor and store release.
- `docs/brief.md`: the one-page brief it was built from.
- `game.config.json`: the app's name and ids.

## Privacy

Names, birth details, progress and journal pages are stored on the device and nowhere else. The app sends nothing anywhere: the only requests it makes are for its own files, and after the first visit it works offline. The policy is [`public/privacy.html`](public/privacy.html), published at https://kaiserleib.github.io/sensible-stars/privacy.html.

## Credits

- Planet positions: [astronomy-engine](https://github.com/cosinekitty/astronomy) by Don Cross, MIT licence.
- Cities: [GeoNames](https://www.geonames.org), CC BY 4.0. The table is cut down from their data by `tools/places/build.mjs`.
- Made by 302 Comedy LLC.

The notices those licences ask for ship with the app as [`public/licenses.txt`](public/licenses.txt).

Pushing to `main` deploys the web build to GitHub Pages (`.github/workflows/pages.yml`).
