# Tickets

Each ticket is a self-contained brief for one subagent. Tickets inside a wave run **in parallel**, each in its own git worktree; the coordinator merges a wave before starting the next. Write tickets from `TEMPLATE.md`.

## Waves

```
Wave 0  T00 contracts + stubs                                         (done, by the coordinator)

Wave 1  code:  T01 astro      T02 places     T03 lore        T04 srs         T05 save
               T06 art kit    T07 Vesper art T08 sfx         T09 music       T10 menu theme
               T11 card + list widgets       T12 form widgets
        words: T13 Sun, Moon, rising         T14 Mercury, Venus, Mars        T15 slow planets
               T16 houses, aspects, teach cards, sky facts   T17 scenarios
               T22 synastry A  T23 synastry B  T24 daily sky, affirmations, small things
               T25 Vesper's lines              T38 journal prompts
        also:  T37 the journal store

Wave 2  T18 quiz maker   T19 card machine   T20 the wheel   T21 card view
        T26 Vesper in a reading   T28 HUD + juice   T29 birth form + people

Wave 3  T27 director   T30 menus + flow   T31 chart + pair screens   T32 onboarding   T33 Tonight's Sky
        T39 the journal

Wave 4  T34 integration, bots, balance, dev saves

Wave 5  T35 pwa, icon, readme, privacy, deploy check   ∥   T36 e2e + perf
```

**Wave 0 was the coordinator's:** the docs, the contracts (`src/astro/types.ts`, `src/sim/types.ts`, `src/sim/world.ts`, `src/engine/events.ts`, `src/content/types.ts`), the fact and number tables (`src/content/zodiac.ts`, `course.ts`, `srs.ts`, `xp.ts`, `timing.ts`, `limits.ts`), the palette, `wrapText`, the content-rules test, and a stub in every feature folder, already listed in `src/game/modules.ts`. A ticket replaces its own stub and never edits the module list, so parallel tickets don't conflict.

| ID | Title | Depends on | Status |
|---|---|---|---|
| T00 | Scaffold, contracts, module stubs | — | done |
| T01 | The chart calculator | T00 | todo |
| T02 | Places: the city table and search | T00 | todo |
| T03 | Lore: turning a chart into words | T00 | done |
| T04 | The scheduler | T00 | todo |
| T05 | Save data: people, memory, progress, streak, the small thing | T00 | todo |
| T06 | Art kit: glyphs, icons, constellations, stars | T00 | todo |
| T07 | Vesper: her sprites | T00 | todo |
| T08 | Sound effects | T00 | todo |
| T09 | Music: three quiet loops | T00 | todo |
| T10 | Menu theme: the night sky, panels, buttons, logo | T00 | todo |
| T11 | Widgets: the three-part card, options, scrolling lists | T00 | todo |
| T12 | Widgets: the text field, steppers, toggles | T00 | todo |
| T13 | Words: Sun, Moon and rising in every sign | T00 | todo |
| T14 | Words: Mercury, Venus and Mars in every sign | T00 | todo |
| T15 | Words: the slow planets in every sign | T00 | todo |
| T16 | Words: houses, aspects, teach cards, sky facts | T00 | todo |
| T17 | Words: the scenarios and the unhelpful moves | T00 | todo |
| T18 | The question maker | T01, T03, T04, words | todo |
| T19 | The card on screen: its state machine | T00 | todo |
| T20 | The wheel, large and small | T01, T06 | todo |
| T21 | The card view: text, options, taps | T11 | todo |
| T22 | Words: synastry, Sun and Moon pairs | T00 | todo |
| T23 | Words: synastry, the other pairs | T00 | todo |
| T24 | Words: the daily sky, affirmations, small things | T00 | todo |
| T25 | Words: everything Vesper says | T00 | todo |
| T26 | Vesper in a reading | T07, T25 | todo |
| T27 | The director: lessons, Checkpoints, review, Stargazing | T04, T18, T19 | todo |
| T28 | HUD and juice | T06, T08 | todo |
| T29 | The birth form and the People screen | T01, T02, T05, T10, T12 | todo |
| T30 | Menus and flow: title, course, results, pause, settings, about, stats | T05, T10, T18 | todo |
| T31 | My Chart and The Two of You | T03, T05, T11, T20 | todo |
| T32 | Onboarding and the cast | T20, T26, T29 | todo |
| T33 | Tonight's Sky | T03, T05, T11, T37, T38 | todo |
| T34 | Integration, bots, balance, dev saves | all before | todo |
| T35 | PWA, icon, README, privacy page, deploy check | T34 | todo |
| T36 | End-to-end tests and performance | T34 | todo |
| T37 | The journal store | T00 | todo |
| T38 | Words: the journal prompts | T00 | todo |
| T39 | The journal: tonight's page and every page before it | T03, T05, T11, T12, T37, T38 | todo |

## Rules for every ticket

1. Read `CLAUDE.md`, `docs/design.md`, `docs/tech-stack.md` (especially Contracts and Rules of the road), `docs/art-direction.md` if you draw anything, and your ticket. If there is a `tickets/WAVE<N>-NOTES.md` for your wave, read it: it says how the earlier waves' APIs actually landed.
2. Stay inside your ticket's **Owns** paths. Everything else is read-only. If you truly need a change elsewhere, make the smallest additive change and list it under "Contract changes" in your ticket file.
3. Code against the contracts as written. If a contract is wrong, say so in your ticket's notes rather than working around it silently.
4. **Vesper's rules bind every string a player can read** (`docs/design.md` → "Vesper's rules"). No predictions, no big moves, no verdicts on a pair, no excuses, no medical claims, sensible answers to the scares, kind and plain. This applies to button labels and error messages as much as to readings.
5. **The chart calculator is the only source of astronomical truth** (`src/astro`). Never hard-code a position or a sign for a date outside its reference tests. Tests elsewhere build charts with `chartFromLongitudes` or use `fixturePeople()`.
6. A stub (`STUB` in a comment) names the ticket that fills it. Code against its exported signatures, not its behavior: its numbers and words are plausible and wrong.
7. `../spotter-school` and `../book-smart-blackjack` are finished siblings on the same scaffold, with the same lesson-and-scheduler shape. Where a ticket says "port from", copy the code and adapt it; never import from them.
8. Done means: `npm run build`, `npm run test` and `npm run lint` all pass; the acceptance boxes are ticked (and an unticked box says honestly what was not verified); the ticket's `Status:` says `done`; your work is **committed** on your branch (one or a few commits, message starting with the ticket id); and your final message lists what you built, any contract changes, and follow-ups for later tickets.
9. Run `npm run format` before committing: lint checks formatting.
10. Don't push, don't touch other branches, don't install new dependencies.
11. If `node` or `npm` is not found, run `export PATH=/Users/kaiser/actions-runner/externals/node24/bin:$PATH` first.
12. **Looking at your work.** Start `npm run dev -- --port <your port>` and open `http://localhost:<port>/tools/gallery.html?mute` (or `/?mute&…` for the app). If you have no browser tool, write a short Playwright script (Playwright is in `node_modules`; `chromium.launch()` needs no options), screenshot the page at `deviceScaleFactor: 1`, and read the PNG. Use your own port, and stop the server when you are done. Anything visual must be looked at before its box is ticked; if you could not, say so in Notes.
13. No screen shake, no red, no flashing, no exclamation marks (`docs/art-direction.md` → Rules).

## Rules for the words tickets (T13–T17, T22–T25, T38)

These tickets write the text the whole app exists to deliver. Read `docs/design.md` → "Vesper's rules" and "Readings: the three-part card" twice.

- **Shape and limits.** Fill your table exactly as `src/content/types.ts` shapes it. Every string must pass `tests/content-rules.test.ts` (ASCII, banned words, and a line limit measured in pixels: run the test, don't count characters). Replace every `STUB` string in your file.
- **Tradition** is real astrology, stated as a style or a strength, never as a fate and never as a flaw. A student of astrology should nod. Check each sign against its element, mode and ruler (`src/content/zodiac.ts`) and say something that is true of that sign and not of its neighbours.
- **Affirmation** is first person, present tense, believable. Not "I am perfect"; rather "I can ask for help before I need it." It answers the sign's usual worry.
- **The small thing** is one concrete action for today: under twenty minutes, free, alone or with one person, with a verb at the front. "Go to bed thirty minutes earlier tonight." Never a decision, never a purchase, never a diagnosis. Draw on the palette in "Vesper's rules". It fits the placement: the Moon's small things are about rest and feeling safe, Mercury's about saying and writing, Venus's about affection and pleasure, Mars's about energy, anger and boundaries, Saturn's about routines.
- **Care** lines and anything about `{name}`: something the player does, not something `{name}` must change. No pronouns for `{name}`: use `{name}` or "they". Never suggest tolerating bad treatment; "ask, don't guess" beats "be patient with them".
- **Variety.** No two entries in a table may share a small thing or an affirmation. Don't lean on a sign's cliche more than once per body.
- **Voice.** Warm, plain, a little wry, never cute. Short sentences. No "should", no "remember to", no "universe", no "energy" as a mystical noun, no "journey".
- **No tests to write** beyond what the content test already does, unless your ticket says so. Do add a test that your table has no duplicate strings where the ticket asks for variety.

A worked example, the Moon in Capricorn (`INNER.moon.capricorn`):

```ts
{
  short: 'Safe when things are in order',
  tradition:
    'You feel safe when things are in order and you are useful. Feelings get handled like tasks: quietly, competently, and often alone.',
  traditionOther:
    '{name} feels safe when things are in order. Worry tends to come out as work: when {name} is busiest, something may be weighing.',
  affirmation: 'I am allowed to rest before everything is finished.',
  smallThing: 'Pick the time you stop working tonight, and tell one person what it is.',
  care: 'Take one job off the list for {name} without being asked, then ask how the day really went.',
}
```

## Running a ticket with a subagent

See `~/git/game-factory/pipeline/4-build.md`. Each agent makes its own worktree: `git worktree add .claude/worktrees/TNN -b TNN main`, then links `node_modules` from the main checkout. Ticket TNN uses dev-server port 51NN and `E2E_PORT` 51NN+50.

After each wave, the coordinator merges, runs the full suite and `npm run e2e` on the result, updates the table above, and writes `WAVE<N>-NOTES.md` for the next wave.
