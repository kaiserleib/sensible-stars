# Tech Stack & Architecture — Sensible Stars

Unlike `art-direction.md`, this document describes what **exists**. Keep it true: when a contract changes, change it here in the same commit.

## Decision summary

| Concern | Choice |
|---|---|
| Language | **TypeScript** (strict, `noUncheckedIndexedAccess`) |
| Build / dev server | **Vite**, Node ≥ 22.12 |
| Rendering | **Canvas 2D** at a fixed low logical resolution, nearest-neighbor upscaled. No game framework. All drawing goes through the `Renderer` interface, so it can be swapped for WebGL if profiling ever calls for it. |
| Art | **Procedural pixel art in code**: string-grid sprites → cached offscreen canvases. No image files. |
| Audio | **Web Audio**: sfxr-style layered presets and a 4-channel step sequencer (two pulses, triangle, noise drums). No audio files. |
| Simulation | Fixed 60 Hz timestep, seeded PRNG (mulberry32). Deterministic, and it runs headless in Vitest. |
| Astronomy | **astronomy-engine** (MIT), the one runtime dependency: planet positions and sidereal time. Bundled, works offline. Only `src/astro` imports it. |
| Tests | **Vitest** (unit and headless simulation), **Playwright** (browser smoke test) |
| Web | **PWA** on GitHub Pages: generated icons, hand-written service worker |
| Mobile | **Capacitor 8** wrapping the same `dist/` (see `docs/mobile.md`) |

**Why no framework:** the art pipeline is procedural, so an asset pipeline is dead weight; the sim must be deterministic and headless so subagents can verify their work with bot tests; and small plain modules behind written contracts are what parallel agents work best on.

## Commands

```
npm run dev        # vite --host (reachable from phones on the LAN)
npm run build      # tsc --noEmit && vite build
npm run test       # vitest run
npm run lint       # eslint + prettier --check
npm run format     # prettier --write
npm run e2e        # playwright smoke (starts its own dev server; E2E_PORT overrides the port)
```

In a fresh git worktree there is no `node_modules`: run `npm ci` there (or symlink the main checkout's). `npm ci`, not `npm install`: older npm versions fail to resolve this dependency set from scratch but install from the lockfile fine.

## Mobile-port requirements (built in from day one)

- **Input:** Pointer Events only (no separate mouse and touch paths). `touch-action: none` on the canvas. No hover-dependent UI. Tap targets ≥ 44 CSS px.
- **Viewport:** `viewport-fit=cover`, honor `env(safe-area-inset-*)`, no pinch-zoom, double-tap zoom or pull-to-refresh. Portrait.
- **Lifecycle:** auto-pause on `visibilitychange` / `pagehide` (and Capacitor `App.pause`). Never simulate a catch-up burst after resume.
- **Audio:** create or resume the `AudioContext` inside the first user gesture. Respect the mute and volume settings.
- **Frame rate:** fixed 60 Hz sim, decoupled from display refresh (60/90/120 Hz). Render with interpolation alpha. Catch-up capped at 5 steps.
- **Performance:** no allocations in per-tick hot paths (pools, scratch objects, no closures or arrays per entity per frame). Target: 60 fps on a 2021 mid-range Android phone.
- **Persistence:** only through `platform.storage` (localStorage on the web, Preferences in the native shell).
- **Platform services** (`src/platform/`): storage, haptics, lifecycle, orientation and the store sit behind small interfaces with web and Capacitor implementations.

## Display & resolution

- **Playfield:** fixed **240 × 400 logical px** (`WORLD_W`, `WORLD_H`). All gameplay happens in this space, so every device sees the same field.
- **HUD bands:** the logical buffer is 240 wide and **400..520** tall (`engine/display.ts`). Extra height on tall phones becomes bands above and below the playfield; with no room, the HUD overlays the playfield's top and bottom edges (`game/hud/layout.ts` decides).
- **Scaling:** the frame is drawn to an offscreen canvas at logical resolution, then blitted with smoothing off: an integer scale if it fills ≥ 85% of the width, otherwise fractional nearest-neighbor, letterboxed.
- **Coordinates:** origin at the playfield's top-left, +y down. `Renderer` primitives take playfield coordinates and add `offsetY` (the top band) and the shake; menus and the HUD zero both and draw in buffer coordinates.

## Layout

```
game.config.json          the game's identity: slug, name, bundle id, publisher, site
index.html                game entry (mobile meta tags)
src/
  main.ts                 boot: display, loop, scenes, platform, dev hooks
  config.ts               GAME_NAME, GAME_VERSION, PRIVACY_URL (from game.config.json, package.json)
  engine/                 loop, display, scene stack, rng, pool, math, events (EventBus + GameEvents)
  sim/
    types.ts              CONTRACT: constants, Intent, Body, entity types
    world.ts              CONTRACT: World, RunState, System, DrawLayer, createWorld
  content/                all tunables and data tables
  game/
    module.ts             CONTRACT: GameModule
    modules.ts            the ordered module list (SIM_MODULES, MODULES)
    game.ts               createGame / createHeadlessGame: wires modules, owns the tick
    srs/ quiz/ card/ lesson/   the sim: scheduler, question maker, the card, the director
    cardview/ wheelview/ vesper/ juice/ hud/   the reading as drawn
  gfx/                    renderer (CONTRACT: renderer.ts), sprites, sprite cache, fonts, palette, ui widgets
    fx/                   a particle pool, toasts, haptics: reacts to events only
  art/                    *.sprites.ts (sprite definitions), grid helpers
  audio/                  mixer, sfx presets, sequencer, songs/
  input/                  keyboard and pointer: menu keys, and every pointer forwarded to the scenes
  astro/ places/ lore/    the chart calculator, the city table, charts into words
  meta/                   save schema, SaveStore, the app-wide save API, the journal store
  ui/                     menu model, MenuScene base, drawing helpers, widgets, the wheel, dev saves
  scenes/                 every screen, a pure `*Model.ts` beside most, flow.ts (routing)
  platform/               storage, haptics, lifecycle, orientation, store: web/ and capacitor/
  debug/                  URL flags, perf overlay
tools/                    gallery and audio dev pages, the read-through, PWA plugin, release and ad tooling
tests/                    cross-module specs; sim/ = headless harness, bots, the course, balance. Unit tests sit beside source.
e2e/                      Playwright
docs/, tickets/           design, contracts, the work
```

## Contracts

The contracts are `src/astro/types.ts`, `src/sim/types.ts`, `src/sim/world.ts`, `src/engine/events.ts` (`GameEvents`), `src/content/types.ts`, `src/gfx/renderer.ts`, `src/game/module.ts`, and the exported functions of each folder listed under "Feature folders". **Read them; they are short and commented.** Parallel tickets depend on these shapes.

- Change contracts only additively: new optional fields, new events at the end, new functions. Never change an existing payload or constant. Record every change in your ticket's "Contract changes" section.
- Wave 0's stubs are all gone (T34). The table under "Feature folders" is what each folder exports today.

### The chart (`astro/types.ts`)
Longitudes are tropical ecliptic degrees, 0 ≤ lon < 360. `SIGNS`, `PLANETS`, `POINTS`, `BODIES`, `ASPECTS`, `ELEMENTS`, `MODES` are the id lists, in canonical order. A `Birth` is a local date, `minute` after midnight (null = unknown) and a `Place`. A `Chart` has a `Placement` for every body (check `known` before using one), `aspects` tightest first, element and mode counts, `dominant` and `ruler`. `SynAspect` (between two charts; `a` belongs to the first) and `Transit` (a sky planet to a natal body) carry a `weight`. `Sky` is the ten planets at an instant plus the Moon's `phase`.

### `Intent` (`sim/types.ts`)
This game has one input: `world.input.choice`, a `Choice` (`opt0`..`opt3`, `next`) or null. `GameScene` writes it before each tick from taps (`choiceAt` in `game/cardview`) and keys (`choiceForKey`); bots and tests write it directly; `game.step` clears it after the systems have run. A system that is not waiting for a choice treats it as nothing. The scaffold's movement fields are still on the type and unused, and there is no virtual stick: a touch is forwarded to the scenes as a pointer event.

### `World` (`sim/world.ts`)
`tick`, `time`, `rng` (the only randomness in the sim), `events`, `input`, `phase` (`play` / `over`), `god` (misses don't count), `run` (`seed`, `score` = XP this reading, `lives` = misses left, `time`), `nextId()`, `today` (the day number, injected so the sim never reads a clock), `people` (everyone's `PersonChart`, the player first; read-only), `sky` (read-only), and three pieces of state, each with one writer:

| State | Type (`sim/types.ts`) | Writer |
|---|---|---|
| `world.card` | `CardState`: phase, the `Card`, the option picked, right or not, seconds in the phase | `game/card` |
| `world.lesson` | `Lesson`: the spec, asked / right / misses, the run of right answers, teach groups pending, silent help, `closed`, `cleared`, `moved` | `game/lesson` |
| `world.memory` | `Memory`: item id → `{ s, due, seen, wrong }`; a missing id is a new item | `game/lesson` (through `game/srs` functions) |
| `world.run`, `world.phase` | | `game/lesson` |
| `world.input` | | `GameScene`, or the bot / test |

Everyone may read everything. `WorldOptions`: `seed`, `god`, `spec` (a `LessonSpec`; default `fixtureSpec()`), `memory` (copied), `today`, `people`, `sky` (defaults from `src/sim/fixtures.ts`: two fictional people with hand-made charts, and a fixed sky).

### Items, groups and cards
An **item** is one askable fact, named by a string id (`z.element.leo`, `c.0.sign.moon`, `s.3.do.mars-moon`); a **group** (`g.…`) is a teach card and the items it introduces. The full scheme is in `docs/design.md` → "Items". A `Card` is either `teach` (title, `body`, `affirmation`, `smallThing`) or `ask` (`ask`, `options`, `correct`, `why`), with a `focus` saying what the mini wheel should show. Only `game/quiz` makes cards; only `game/card` puts one on screen.

### Modules (`game/module.ts`, `game/modules.ts`)
Every feature is a `GameModule` exported from its folder's `index.ts`: an optional `init(world)` to subscribe to events, `systems` that run each tick, and `layers` that draw. `SIM_MODULES` is the simulation in system order; headless runs use exactly these. `MODULES` adds presentation behind. `createGame()` (`game/game.ts`) is the only place the order is applied. Adding a module means adding it to `modules.ts`.

**System order** (= module order): `lesson` (the director: which card comes next, memory, XP, misses) → `card` (the card on screen: locks, the answer, feedback). Presentation after: `wheelview` (its one system only times the `star` sound), `vesper`, `cardview`, `fx`, `juice`, `hud`.

**Draw z:** night sky 0, mini wheel 20, Vesper and her bubble 50, the card 60, options 65, fx 70, juice 75, the book-closed dim 90, fx overlay (toasts) 95, HUD 100.

### Feature folders

| Folder | Owns | Exports (everything else goes through events) |
|---|---|---|
| `src/astro` | the chart calculator; pure, no DOM | `castChart(birth) → Chart`, `utcOf(birth) → ms`, `chartFromLongitudes(lons, opts?) → Chart` (a chart from bare longitudes: fixtures, tests), `skyAt(utcMs) → Sky`, `skyOf(chart) → Sky`, `synastry(a, b) → SynAspect[]` (the pair's aspects, heaviest first, at most `ORBS.synastryTop`, with the widening rule; fill-ins have weight 0), `transits(sky, chart) → Transit[]` (heaviest first), `signOf(lon)`, `signIndex(sign)`, `toneOf(kind, a, b, natal)`, `aspectBetween(lonA, lonB, orbs) → { kind, orb } \| null` |
| `src/places` | the city table and search. About 170 KB gzipped: load it with a dynamic `import()` when the place field is first focused, never statically from a scene | `searchCities(query, limit = 6) → City[]`, `placeOf(city) → Place`, `manualPlace(lat, lon, offsetMin) → Place`, `normalize(s)`, `CITY_COUNT` |
| `src/lore` | turning a chart into words; pure | `readPlacement(p, body, viewer)`, `readHouse(p, house)`, `readAspect(p, aspect)`, `readElement(p, viewer?)`, `readRuler(p)`, `readSynastry(you, other, aspect, plain?)` (each → `Reading`: `title`, `tradition`, `affirmation`, `smallThing`; `plain` ignores a partner's variant of the small thing, as lessons do), `tonightReading(sky, you, day) → TonightReading`, `journalPrompt(sky, you, day)`, `nextJournalPrompt(id)`, `journalPromptText(id)`, `smallThingText(id)`, `placementLine(pl)`, `aspectLine(a, names?)`, `themeProse(theme)`, `fitSentences(lead, body, limit)`, `unhelpful(kind, rng, n)` (`self`, `other` or `pair`). Text about someone else exists only for Sun, Moon, rising, Mercury, Venus, Mars and the element: don't show another person's slow planets, Midheaven or node as cards |
| `game/srs` | pure scheduler | `memOf(m, item)`, `isNew`, `applyTeach(m, item, today)`, `applyGrade(m, item, right, today) → ItemMove`, `isDue`, `dueItems(m, items, today)`, `weightOf`, `drawItem(m, pool, asked, today, rng, opts?)` (one rng value for a non-empty pool), `createAsked` / `noteAsked`, the requeue queue (`createQueue`, `requeue`, `dueRequeue`, `clearQueue`), `histogram(m, items)`, `averageStrength(m, items)` |
| `game/quiz` | pure question maker: which items and groups exist for these people, and the cards for them | `zodiacItems()`, `personItems(p)`, `pairItems(you, other)`, `allItems(people)`, `itemExists(item, people)`, `groupOf(item, people?)`, `groupItems(group, people)`, `itemBody(item)`, `makeTeach(group, people) → Card \| null`, `makeAsk(item, people, rng) → Card \| null`, `lessonSpec(id, people) → LessonSpec \| null`, `unitLessons(people, person?)` (the lesson ids that exist for this chart, each unit ending in its `.cp`), `tonightSpec(people, memory, today)` (null when nothing is due), `stargazingSpec(people, memory)`, `itemLabel(item, people)` (a short name for an item: "Your Moon: sign") |
| `game/card` | `world.card` and the card's state machine | `showCard(w, card)`, `clearCard(w)` |
| `game/lesson` | the director: `world.lesson`, `world.memory`, `world.run`, `world.phase` | `startRun(w, skip?)`, `summarize(w, completed) → LessonSummary` |
| `game/cardview` | the card and its options: drawing and hit-testing | `choiceAt(w, x, y)`, `choiceForKey(w, code)`, `viewLayout(w)` (the rects on screen now, buffer px), `optionY(i)`, layout constants |
| `game/wheelview` | the mini wheel in a reading, and the `star` sound as a glyph steps up a tint | `wheelviewSpec(w)` |
| `game/vesper` | Vesper and her bubble in a reading | `vesperView(w)` |
| `game/juice` | sparkles, candles going out, the book-closed dim, XP by the bar | `juiceFor(w)` |
| `game/hud` | top row: progress, candles, pause | `hudLayout()`, `hudLayoutFor(r)`, `hudPauseHit(x, y)`, `hudTap(w, x, y)` (emits `pauseRequested`), `setHudViewport(l)` |
| `src/ui` | widgets shared by scenes. From the index: `MenuScene`, `Menu`, the drawing helpers, `drawNight`, `drawReading` / `layoutReading` / `drawPaper`, `drawOption` / `optionRects`, `ScrollList`, the results model, `debugSave` / `debugJournal`. From their own files: `wheel.ts` (`drawWheel`, `wheelHit`), `bubble.ts` (`drawBubble`, `layoutBubble`, `typedChars`), `textField.ts` (the DOM text field, single- or multi-line: open it straight from a tap handler), `stepper.ts`, `toggle.ts`, `breath.ts` (the journal's breathing Moon) | functions and small classes |
| `src/audio` | the mixer, presets, the sequencer | `playSfx(id, opts?)`, `stopSfx(id, fade?)` (fades a long one-voice preset: `cast`, the breaths), `playSong`, `fadeTo`, `stopMusic`, `attachAudio(events)`, `SFX_IDS`, `SONG_IDS` |
| `src/meta` | the save, and the people's charts (`peopleCharts()`, cast once and cached; `castPeople(people)` for a save that is not the app's) | see `src/meta/index.ts`: people, `getMemory` / `recordLesson`, the streak, Tonight's Sky and the small thing, one-time flags, both resets, `today()` / `setDayOverride`, and the first run: `firstRun()`, `inFirstRun()`, `beginFirstRun(today)`, `setFirstRunStep(step)`, `leavePageForLater(today)`, `learnOffer(today)`, `learnDot(today)`, `journalDot(today, hasPage)` (pure versions in `progress.ts`: `withFirstRunBegun`, `withFirstRunStep`, `firstRunShown`, `learnOfferDue`…). The save is version 2; `normalize` migrates a version 1 save (no `firstRun`) |
| `src/meta/journal.ts`, `journalStore.ts` | the journal: one page a night, stored apart from the save under a key per month; nothing here or anywhere reads a page's text except to draw, save and export it | `loadJournal` (idempotent: boot and any screen may call it), `useMemoryJournal(pages?)`, `pageFor(day)`, `loadPage`, `savePage`, `deletePage`, `listPages`, `recentPages`, `clearJournal`, `flushJournal`, `lastJournalError`, `exportText` (import from `src/meta/journal` and `src/meta/journalStore`, not the index) |
| `src/scenes` | every screen; `flow.ts` routes between them | `flow.*`: `title`, `course` (the Learn screen; the route kept its name), `launch`, `chart`, `people`, `pair`, `tonight` (`tonight({ firstRun: true })` is the first run's reading), `firstRun` (the first run at its saved step), `stats`, `about`, `onboarding`, `birthForm`, `cast`, `journal`, `page`, and the overlays `pause`, `settings`, `results`. `TitleScene` and `BootScene` route through `titleRoute()` (`titleModel.ts`): not onboarded → `onboarding`; onboarded with `firstRun.step !== 'done'` → `firstRun`; else the title |

How a card flows between them: the director picks what comes next (a teach group, a requeued miss, a drawn item) with `game/srs`, makes the `Card` with `game/quiz` and calls `showCard` → the card module emits `cardShown`; a teach card waits for `next`, a question waits for an option and emits `cardGraded`, then shows feedback and waits for `next` → `cardOver`. The director hears `cardShown` (a teach card: its items go 0 → 1, `itemGraded`) and `cardGraded` (memory, XP, misses: `itemGraded`, `scoreChanged`, `lifeLost`, `lessonProgress`, `vesperSays`, and `bookClosed` on the last miss), and on `cardOver` shows the next card or ends the reading with `runOver`.

### `GameEvents` (`engine/events.ts`)
Modules talk through `world.events`. Dispatch is **synchronous**. Read the file: every event has a comment. Run flow: `runStarted`, `scoreChanged`, `lifeLost`, `runOver`. Cards: `cardShown`, `cardGraded`, `cardOver`. Lesson: `itemGraded`, `lessonProgress`, `vesperSays`, `bookClosed`. Presentation: `songRequested`, `sfx`, `haptic`, `toast`, `pauseRequested`, and `shake` and `hitstop`, which this app never emits and nothing hears (no shake, no hitstop: they stay because contracts are never taken away).

`tests/ids.test.ts` audits ids across the source and `tests/sim/harness.ts` lists every event (`EVENT_TYPES`): add new events to both. Every event must have an emitter and a listener or be in the audit's exception lists, which give the reason for each (`shake`, `hitstop`; `toast` is heard and not yet emitted; `itemGraded` is emitted for tools and tests). Every sfx preset must be played somewhere, and every sprite id named must exist.

### `Renderer` (`gfx/renderer.ts`)
`sprite(id, x, y, opts?)`, `rect`, `text(str, x, y, { color, align, shadow, font })`, `circle`, plus `offsetY`, `shakeX/Y`, `width`, `height` and the raw `ctx`. Sprite positions are centers, rounded to whole pixels at draw time. A missing sprite id draws nothing. Wrap text with `wrapText(str, width, font)` from `gfx/wrap.ts` and fill `{name}` with `fill()`.

### Content as data
All tunables and all words live in `src/content/` as typed `const` tables, never inside system code: `zodiac.ts` (the facts, orbs and weights), `course.ts`, `srs.ts`, `xp.ts`, `timing.ts`, `limits.ts` (length limits and banned words), and the text tables shaped by `types.ts` (`readings/inner.ts`, `readings/outer.ts`, `readings/houses.ts`, `readings/aspects.ts`, `scenarios.ts`, `synastry.ts`, `daily.ts`, `affirmations.ts`, `smallThings.ts`, `skyfacts.ts`, `teach.ts`, `vesper.ts`), plus `journal.ts` (the prompts; its own shape and its own test, `tests/content-journal.test.ts`). `tests/content-rules.test.ts` walks every text table: ASCII only, within its limit, no banned words, no wave-0 placeholder left. `tests/content-cross.test.ts` checks what no single table can: no advice written twice anywhere, and no wrong-option pool that gives the right answer away by its shape. `tests/screen-text.test.ts` holds the words that live in code (labels, headings, composed sentences) to the same ASCII and banned-word rules. The first run's words (the tour cards, "add someone", tonight's page) are in `src/scenes/firstRunModel.ts`, the Learn offer's in `tonightModel.ts` and START OVER's in `aboutModel.ts`; `src/scenes/firstRunModel.test.ts` holds them to Vesper's line limit and the cards' widths as well.

## Rules of the road

- Import only from `engine/`, `sim/`, `gfx/`, `content/`, `platform/`, and another folder's `index.ts`. Never another feature's internals.
- All sim randomness comes from `world.rng`. `Math.random()` is banned in `src/sim`, `src/game`, `src/content` by lint (`tests/lint-rules.test.ts` proves the rule fires). Presentation code uses its own rng (`createRng(seed + '#fx')`), so drawing can never change the sim.
- The sim runs without a DOM: nothing under `src/sim`, `src/content` or a module's systems may touch `window`, `document` or a canvas at import time or in `update`. Drawing code only runs from `layers`.
- Set `prevX/prevY` at the start of your system's tick for anything you move; draw with `lerp(prev, cur, alpha)`.
- Per-world module state goes in a `WeakMap<World, State>` (or on the world, as a contract change), never in module-level variables: tests build many worlds.
- Sounds: `world.events.emit('sfx', { id, x })`. Ids are the keys of `SFX` in `src/audio/presets.ts`; an unknown id warns once and is silent, so an id can be emitted before its preset lands.
- Songs: `world.events.emit('songRequested', { id })` (ids: `src/audio/songs/index.ts`). Song format: one step string per channel (`p1`, `p2`, `tri`, `noise`), notes like `C4`, `.` rest, `-` hold; see `src/audio/songs/theme.ts`.
- Saves: read and write through `src/meta` (`getSave`, `updateSettings`, `recordLesson`…), never storage directly. Every field is normalized on load, so add fields with defaults.
- Menus extend `MenuScene` (`src/ui/menuScene.ts`); scene changes go through `flow` (`src/scenes/flow.ts`) and `later()`.

## Dev URL flags

Parsed in `src/debug/flags.ts`. Dev builds only, except `?seed`.

| Flag | Effect |
|---|---|
| `?debug` | Hitboxes and the perf readout (FPS, ticks/s, sim / render / frame ms, particle counts) |
| `?perf` | `window.__perf` without drawing anything extra (`?debug` implies it) |
| `?god` | Misses don't count (`world.god`) |
| `?seed=XXXX` | Seed for the reading's RNG (works in production builds too) |
| `?lesson=<id>` | Boot straight into that reading: `u1.1`, `u3.cp`, `p1.1.2`, `tonight`, `stargazing`. Uses the `?save=all` save unless `?save=` says otherwise |
| `?t=N` | **Jump to moment:** start the reading `N` questions in, answered right (`flow.launch({ startT })` → `startRun(world, N)`); at least one question is always left. Alone it boots into `u1.1`. Store screenshots and ad capture depend on it |
| `?sandbox` | Boot straight into `u1.1` |
| `?scene=<name>` | Boot to a screen: `chart`, `people`, `pair` (the first person added), `tonight`, `course`, `stats`, `about`, `onboarding`, `form`, `journal`, `page`, `cast` (`&notime` casts a chart with no birth time), `firstrun` (the first run after the chart; `&step=reading\|tour.journal\|tour.people\|tour.learn\|add\|page` picks the card, default `reading`). `onboarding`, `cast` and `firstrun` use a throwaway save of their own unless `?save=` is given; the rest read whatever save is loaded |
| `?day=N` | Today's day number, instead of the clock's (streaks, due dates, the daily sky, and the dates in a dev save) |
| `?save=fresh` / `mid` / `all` | A throwaway in-memory save and journal (`src/ui/debugSaves.ts`); the stored ones are untouched. `fresh`: nobody, so onboarding and then the whole first run. `mid` and `all` are past the first run (`firstRun.step = 'done'`). `mid`: a player in unit 3 with one person, a mixed memory, a streak of 4, yesterday's small thing open, three journal pages. `all`: a player and two people (one with no birth time), everything passed, mostly strong with about a tenth due today, six pages. The people are made up; their cities are rows of the table |
| `?mute` | Start with audio muted |
| `?h=480` | Force the logical buffer height (400..520), for layout checks |

## Dev hooks

On `window` in dev builds (`src/main.ts`). **This is a contract**: `e2e/helpers.ts`, `tools/release/screenshots.mjs`, `tools/ads/capture.mjs` and `tools/autopilot.mjs` rely on these names and shapes.

| Hook | Shape |
|---|---|
| `__scene.name()` | Class name of the top scene: `BootScene`, `OnboardingScene`, `BirthFormScene`, `CastScene`, `TitleScene`, `CourseScene`, `GameScene`, `PauseOverlay`, `SettingsOverlay`, `ResultsOverlay`, `ChartScene`, `PeopleScene`, `PairScene`, `TonightScene`, `JournalScene`, `PageScene`, `StatsScene`, `AboutScene`, `FirstRunScene` |
| `__scene.depth()` | Scenes on the stack |
| `__scene.items()` | The top menu's items: `{ id, x, y, w, h, cssX, cssY }[]` (buffer px, plus the CSS-px centre to tap); `[]` outside menus. Only what is on screen: a scrolling screen lists the rows in view |
| `__scene.point(x, y)` | Buffer px (what `items()` and a scene's own rects are in) → `{ cssX, cssY }` to tap: for things that are not menu items, like a glyph on a wheel |
| `__scene.flow` | The scene router (`flow.launch({ lessonId, seed, startT })`, `flow.title()`…); `flow.top()` is the scene on top, for state no hook carries |
| `__game.world` | The running `World`, also under a pause or results overlay; `null` outside a reading |
| `__game.point(x, y)` | Playfield px → `{ cssX, cssY }` to tap (cards and options are laid out in playfield px) |
| `__game.pause()` | `{ cssX, cssY }`: centre of the HUD pause button |
| `__game.card()` | The card on screen as the card view lays it out: `{ phase, card, options[], cont }`, each a `{ cssX, cssY }` to tap (`cont` is null on a question); `null` with no card up |
| `__save()` | The save as it stands (read-only): XP, people, progress, settings |
| `__perf()` | With `?perf` or `?debug`: the last one-second window (`fps`, `tps`, `sim`, `render`, `frame` ms and maxima), `entities`, `particles`, and `run` (totals since `__perf.reset()`, with the median and 95th percentile of a tick, a render pass and a frame: `simP50`, `simP95`, `renderP50`, `renderP95`, `frameP50`, `frameP95`) |

**Menu item ids** (what `__scene.items()` lists, by screen):

| Screen | Ids |
|---|---|
| Title | `tonight`, `course` (labelled LEARN), `journal`, `chart`, `people`, `stats`, `settings`, `about` |
| Onboarding, the cast | `next` (the whole screen); the cast ends on `begin` (the player; labelled TODAY'S READING) or `continue` (anyone else) |
| The first run | the way into the reading `read`; a tour card `try`, `next`, `skip`; add someone `add`, `notnow`; tonight's page `write`, `later`. `flow.top().shown()` is the step showing |
| Birth form | `name`, `kind.0`..`kind.3`, `day.plus` / `day.minus` and the same for `month`, `year`, `hour`, `minute`, `ampm.0` / `ampm.1`, `unknown`, `place`, `result.0`..`result.5`, `change`, `manual`, `save`, `cancel`; manual entry and the confirmations are in T29's Notes. Text fields are DOM inputs: `field-name`, `field-place` (test ids) |
| Course | lesson ids (`u1.1`, `u1.cp`, `p1.1.1`, `stargazing`: tapping one selects it), `start`, `back` |
| Reading | none (it is not a menu): keys `1`–`4` and `Enter`, or tap through `__game.point`. Pause: `resume`, `settings`, `leave`, then `stay` / `go`. Results: `continue` and, after a closed Checkpoint or Stargazing, `again` |
| Settings | `music`, `sfx`, `haptics`, `clock24`, `done`, and from the title `reset`, `delete`, each asking twice with `keep` / `go` |
| My Chart | `back`, `tab.placements`, `tab.aspects`, `addTime`, `close`, rows `row.body.<body>`, `row.element`, `row.ruler`, `row.house.<n>`, `row.aspect.<a>-<b>` |
| People | `person.<id>`, `add`, `back`; a person's menu `chart`, `pair`, `edit`, `delete`, `close`; then `keep` / `remove` |
| The two of you | `back`, `close`, `row.aspect.<a>-<b>` |
| Tonight's Sky | `back`, `next`; the check-in `did` / `not`; the Learn offer `lesson` / `notnow`; the page offer `write` / `nottonight`; the end `review` / `done`. As the first run's reading its last page has `back` and `tour` |
| Journal | `tonight`, `night.<day>` (a night of the strip that has a page), `back`. The list's rows and EXPORT are not menu items: tap them by position |
| A page | `skip` (the breathing), `weather.0`..`weather.4` and `write`, `prompt` (NEW PROMPT) and `done`, then `leave`; reading one: `edit`, `ask` (DELETE, then `keep` / `delete`), `back` |
| Stats, About | `back` (About also `privacy`, and `startover` once the end of the text is scrolled into view, then `keep` / `go`) |

**Bot contract** (`tests/sim/bots.ts`, also loaded in the browser by `tools/autopilot.mjs` via `import('/tests/sim/bots.ts')`, so it must not import Node or Vitest): `Bot { name, god, start(w), decide(w) }`, `idleBot()`, `quizBot(skill?, reactTicks?)`, `godBot(reactTicks?)`, `SKILLS { novice 0.6, typical 0.85, expert 0.97 }`, `chanceRight(base, strength)`. A named skill answers right with its chance on an item at strength 0 or 1, plus 0.05 for each strength above that, capped at 0.99; a bare number is that chance flat (`quizBot(0)` is always wrong). A bot writes `world.input.choice` in `decide` and draws randomness only from its own rng. The autopilot replaces `input.writeIntent` with a function that calls `bot.decide(world)`.

## Testing

- Pure logic gets Vitest unit tests beside the source.
- `createHeadlessGame()` (`src/game/game.ts`) builds a DOM-free game: write `game.world.input`, call `game.step(1/60)`, assert on state and events (`src/game/lesson/lesson.test.ts` is the pattern).
- `tests/sim/harness.ts`: `runSim(seed, bot, seconds, opts?)` plays one reading and returns the event log, a determinism hash, the outcome, stats and the world; `createSimWorld(seed)` builds the world as GameScene does.
- `tests/sim/course.ts`: a headless player who keeps a save across readings and days (`createStudent`, `playReading`, `nextLesson`, `takeCourse`), with the real `applyLesson`. `tests/sim/charts.ts` has the charts the long runs use: the fixture pair with birth times, and the same two without.
- `tests/sim/playthrough.test.ts`: three skills take the main path and a branch on both charts, with tonight's review every evening and Stargazing at the end; every lesson id is also played cold; the dev saves are played.
- `tests/sim/balance.test.ts`: the table in `docs/design.md` → "Balance". The default suite runs 30 seeds (about 15 s) inside looser bands; `BALANCE_SEEDS=200 npx vitest run tests/sim/balance.test.ts` is the full run (about two minutes), and `BALANCE_TABLE=<file>` writes the table.
- `tests/ids.test.ts` audits event, sfx, song and sprite ids across the source.
- `e2e/`: Playwright, by touch at 390×844 (`E2E_PORT=5186 npm run e2e -- --trace off`, about a minute and a half). One spec a flow: `onboarding`, `firstrun` (the first run by touch, a reload in the middle of it, ADD SOMEONE, START OVER), `lesson`, `checkpoint`, `chart`, `people`, `tonight`, `settings`, `keyboard` (a desktop viewport), `journal`, `pause`; `smoke` is the short way round and also runs at 412×915. Each asserts no console or page errors. `settings`, `journal` and two of the `firstrun` tests use the real store (the context's own `localStorage`) and reload; the rest play on `?save=` or a `?scene=` throwaway save. `e2e/helpers.ts` has `storedPlayer` (a stored player past the first run), `storedFirstRun` (one who has just finished the chart), `tapItem(page, id, scene?)`, `answer`, `playReading`, `fillBirthForm`, `waitForScene`, `scene(page, expr)`, `save(page)`, `glyphPoint`.
- `e2e/perf.spec.ts` (its own project, after the others): a reading, the large wheel, the bi-wheel and the course scrolling for five seconds each on a CPU throttled 4×, then the first city search and the boot. It prints `PERF <name> {...}`.
- Vite refuses a second dev server for the same checkout: stop `npm run dev` before `npm run e2e`.

## Tools

- `tools/gallery.html`: every palette, font and sprite, plus sections dropped into `tools/sections/` (each calls `registerGallerySection`). Sprites in any `src/**/*.sprites.ts` appear automatically. Any `tools/*.html` page is built and served without config.
- `tools/audio.html`: mixer, every sfx preset with a pitch slider, songs, a voice-limiter stress test.
- `node tools/readthrough.mjs [file]`: writes every teach card, every question with its options, every reading on the chart and pair screens and a fortnight of Tonight's Sky for the two fixture people to one text file (default `tools/readthrough.txt`, gitignored), to be read through after any change to the words or to a composer.
- `tools/pwa/`: icons rendered from sprites, the service worker and the Vite plugin that emits both.
- `tools/release/`: store screenshots, feature graphic, App Store Connect scripts, `ios.sh`, `android.sh`. All read the game's identity from `game.config.json` (`config.mjs`).
- `tools/ads/`: `capture.mjs <clip>` films a clip from the dev server on a virtual clock (every frame exactly one 60 Hz frame; audio rendered through an `OfflineAudioContext` on the same clock), with the bot playing; clips are in `clips.mjs`. `edit.mjs` cuts clips to the beat of a music bed and exports 9:16, 1:1 and 16:9 (needs `ffmpeg`); `stills.mjs` composes image ads. Run against `npx vite --port 5141` (or set `SHOT_URL`).

## Deploy

Push to `main` → `.github/workflows/pages.yml` runs lint, test and build and publishes `dist/` to GitHub Pages. Vite's `base` is `'./'` and every URL in the manifest, service worker and HTML is relative, so the same build works at `https://<user>.github.io/sensible-stars/`, on the LAN and inside the Capacitor shell.
