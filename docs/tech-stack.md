# Tech Stack & Architecture — Sensible Stars

Unlike `design.md` and `art-direction.md`, this document describes what **already exists** in the scaffold. Keep it true: when a contract changes, change it here in the same commit.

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
    hud/                  HUD layout and drawing
    placeholder/          PLACEHOLDER GAME (deleted by the first build wave)
  gfx/                    renderer (CONTRACT: renderer.ts), sprites, sprite cache, fonts, palette, ui widgets
    fx/                   particles, popups, toasts, shake, hitstop: reacts to events only
  art/                    *.sprites.ts (sprite definitions), grid helpers
  audio/                  mixer, sfx presets, sequencer, songs/
  input/                  keyboard, pointer, floating stick → Intent
  meta/                   save schema, SaveStore, the app-wide save API
  ui/                     menu model, MenuScene base, drawing helpers, logo, settings model
  scenes/                 Boot, Title, Game, Pause, Settings, Results, flow.ts (routing)
  platform/               storage, haptics, lifecycle, orientation, store: web/ and capacitor/
  debug/                  URL flags, perf overlay
tools/                    gallery and audio dev pages, PWA plugin, release and ad tooling
tests/                    cross-module specs; sim/ = headless harness and bots. Unit tests sit beside source.
e2e/                      Playwright
docs/, tickets/           design, contracts, the work
```

## Contracts

The contracts are `src/astro/types.ts`, `src/sim/types.ts`, `src/sim/world.ts`, `src/engine/events.ts` (`GameEvents`), `src/content/types.ts`, `src/gfx/renderer.ts`, `src/game/module.ts`, and the exported functions of each folder listed under "Feature folders". **Read them; they are short and commented.** Parallel tickets depend on these shapes.

- Change contracts only additively: new optional fields, new events at the end, new functions. Never change an existing payload or constant. Record every change in your ticket's "Contract changes" section.
- A stub (`STUB` in a comment) names the ticket that fills it. Code against its exported signatures, not its behavior. Where the table under "Feature folders" and a stub's signature differ, the stub is right (`tickets/WAVE1-NOTES.md`).

### The chart (`astro/types.ts`)
Longitudes are tropical ecliptic degrees, 0 ≤ lon < 360. `SIGNS`, `PLANETS`, `POINTS`, `BODIES`, `ASPECTS`, `ELEMENTS`, `MODES` are the id lists, in canonical order. A `Birth` is a local date, `minute` after midnight (null = unknown) and a `Place`. A `Chart` has a `Placement` for every body (check `known` before using one), `aspects` tightest first, element and mode counts, `dominant` and `ruler`. `SynAspect` (between two charts; `a` belongs to the first) and `Transit` (a sky planet to a natal body) carry a `weight`. `Sky` is the ten planets at an instant plus the Moon's `phase`.

### `Intent` (`sim/types.ts`)
This game has one input: `world.input.choice`, a `Choice` (`opt0`..`opt3`, `next`) or null. `GameScene` writes it before each tick from taps (`choiceAt` in `game/cardview`) and keys (`choiceForKey`); bots and tests write it directly; `game.step` clears it after the systems have run. A system that is not waiting for a choice treats it as nothing. The scaffold's movement fields are still on the type and unused, and the virtual stick is gone: a touch is forwarded to the scenes as a pointer event.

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
Every feature is a `GameModule` exported from its folder's `index.ts`: an optional `init(world)` to subscribe to events, `systems` that run each tick, and `layers` that draw. `SIM_MODULES` is the simulation in system order; headless runs use exactly these. `MODULES` adds presentation behind. `createGame()` (`game/game.ts`) is the only place the order is applied. Every module is already listed (wave 0 put a stub in each folder), so a ticket fills its folder and never edits `modules.ts`.

**System order** (= module order): `lesson` (the director: which card comes next, memory, XP, misses) → `card` (the card on screen: locks, the answer, feedback). Presentation after: `wheelview`, `vesper`, `cardview`, `fx`, `juice`, `hud`.

**Draw z:** night sky 0, mini wheel 20, Vesper and her bubble 50, the card 60, options 65, fx 70, juice 75, the book-closed dim 90, fx overlay (toasts) 95, HUD 100.

### Feature folders

| Folder | Owns | Exports (everything else goes through events) |
|---|---|---|
| `src/astro` | the chart calculator; pure, no DOM | `castChart(birth) → Chart`, `utcOf(birth) → ms`, `chartFromLongitudes(lons, opts?) → Chart` (a chart from bare longitudes: fixtures, tests), `skyAt(utcMs) → Sky`, `synastry(a, b) → SynAspect[]` (the pair's aspects, heaviest first, at most `ORBS.synastryTop`, with the widening rule), `transits(sky, chart) → Transit[]` (heaviest first), `signOf(lon)`, `signIndex(sign)`, `toneOf(kind, a, b, natal)`, `aspectBetween(lonA, lonB, orbs) → { kind, orb } \| null` |
| `src/places` | the city table and search | `searchCities(query, limit?) → City[]`, `placeOf(city) → Place`, `manualPlace(lat, lon, offsetMin) → Place`, `CITY_COUNT` |
| `src/lore` | turning a chart into words; pure | `readPlacement(p, body, viewer)`, `readHouse(p, house)`, `readAspect(p, aspect)`, `readElement(p)`, `readRuler(p)`, `readSynastry(you, other, aspect)` (each → `Reading`: `title`, `tradition`, `affirmation`, `smallThing`), `tonightReading(sky, you, day) → TonightReading`, `journalPrompt(sky, you, day)`, `nextJournalPrompt(id)`, `journalPromptText(id)`, `smallThingText(id)`, `placementLine(pl)`, `aspectLine(a, names)`, `unhelpful(kind, rng, n)` |
| `game/srs` | pure scheduler | `memOf(m, item)`, `applyTeach(m, item, today)`, `applyGrade(m, item, right, today) → ItemMove`, `isDue`, `dueItems(m, items, today)`, `drawItem(m, pool, asked, today, rng, help?)`, the requeue queue (`createQueue`, `requeue`, `dueRequeue`), `histogram(m, items)`, `averageStrength(m, items)` |
| `game/quiz` | pure question maker: which items and groups exist for these people, and the cards for them | `allItems(people)`, `personItems(p)`, `pairItems(you, other)`, `groupOf(item)`, `groupItems(group, people)`, `itemBody(item)`, `makeTeach(group, people) → Card \| null`, `makeAsk(item, people, rng) → Card \| null`, `lessonSpec(id, people) → LessonSpec \| null`, `tonightSpec(people, memory, today)`, `stargazingSpec(people, memory)`, `unitLessons(people, person?)` (the lesson ids that exist for this chart), `itemLabel(item, people)` (a short name for an item: "Your Moon: sign") |
| `game/card` | `world.card` and the card's state machine | `showCard(w, card)`, `clearCard(w)` |
| `game/lesson` | the director: `world.lesson`, `world.memory`, `world.run`, `world.phase` | `startRun(w, skip)`, `summarize(w, completed) → LessonSummary` |
| `game/cardview` | the card and its options: drawing and hit-testing | `choiceAt(w, x, y)`, `choiceForKey(w, code)` |
| `game/wheelview` | the mini wheel in a reading | — |
| `game/vesper` | Vesper and her bubble in a reading | — |
| `game/juice` | sparkles, candles going out, the book-closed dim | — |
| `game/hud` | top row: progress, candles, pause | `hudLayout()`, `hudPauseHit(x, y)` |
| `src/ui` | widgets shared by scenes: `wheel.ts` (`drawWheel`, `wheelHit`), `night.ts` (`drawNight`), `reading.ts` (`layoutReading`, `drawReading`: the three-part card), `textField.ts` (the DOM text field, single- or multi-line), `stepper.ts`, `scroll.ts`, `breath.ts` (the journal's breathing Moon) | functions and small classes |
| `src/meta` | the save, and the people's charts (`peopleCharts()`, cast once and cached) | see `src/meta/index.ts` |
| `src/meta/journal.ts`, `journalStore.ts` | the journal: one page a night, stored apart from the save under a key per month; nothing here or anywhere reads a page's text except to draw, save and export it | `loadJournal`, `pageFor(day)`, `savePage`, `deletePage`, `listPages`, `recentPages`, `clearJournal`, `flushJournal`, `exportText` (import from `src/meta/journal` and `src/meta/journalStore`, not the index) |
| `src/scenes` | every screen; `flow.ts` routes between them | `flow.*` |

How a card flows between them: the director picks what comes next (a teach group, a requeued miss, a drawn item) with `game/srs`, makes the `Card` with `game/quiz` and calls `showCard` → the card module emits `cardShown`; a teach card waits for `next`, a question waits for an option and emits `cardGraded`, then shows feedback and waits for `next` → `cardOver`. The director hears `cardShown` (a teach card: its items go 0 → 1, `itemGraded`) and `cardGraded` (memory, XP, misses: `itemGraded`, `scoreChanged`, `lifeLost`, `lessonProgress`, `vesperSays`, and `bookClosed` on the last miss), and on `cardOver` shows the next card or ends the reading with `runOver`.

### `GameEvents` (`engine/events.ts`)
Modules talk through `world.events`. Dispatch is **synchronous**. Read the file: every event has a comment. Run flow: `runStarted`, `scoreChanged`, `lifeLost`, `runOver`. Cards: `cardShown`, `cardGraded`, `cardOver`. Lesson: `itemGraded`, `lessonProgress`, `vesperSays`, `bookClosed`. Presentation: `songRequested`, `sfx`, `shake` and `hitstop` (never emitted in this game), `haptic`, `toast`, `pauseRequested`.

`tests/ids.test.ts` audits ids across the source and `tests/sim/harness.ts` lists every event (`EVENT_TYPES`): add new events to both. While the build is in progress the audit's `BUILDING` flag is on and it only checks that ids named in the source exist; the integration ticket turns it off.

### `Renderer` (`gfx/renderer.ts`)
`sprite(id, x, y, opts?)`, `rect`, `text(str, x, y, { color, align, shadow, font })`, `circle`, plus `offsetY`, `shakeX/Y`, `width`, `height` and the raw `ctx`. Sprite positions are centers, rounded to whole pixels at draw time. A missing sprite id draws nothing. Wrap text with `wrapText(str, width, font)` from `gfx/wrap.ts` and fill `{name}` with `fill()`.

### Content as data
All tunables and all words live in `src/content/` as typed `const` tables, never inside system code: `zodiac.ts` (the facts, orbs and weights), `course.ts`, `srs.ts`, `xp.ts`, `timing.ts`, `limits.ts` (length limits and banned words), and the text tables shaped by `types.ts` (`readings/inner.ts`, `readings/outer.ts`, `readings/houses.ts`, `readings/aspects.ts`, `scenarios.ts`, `synastry.ts`, `daily.ts`, `affirmations.ts`, `smallThings.ts`, `skyfacts.ts`, `teach.ts`, `vesper.ts`), plus `journal.ts` (the prompts; its own shape and its own test, `tests/content-journal.test.ts`). `tests/content-rules.test.ts` walks every text table: ASCII only, within its limit, no banned words, no `STUB` left once `BUILDING` is off.

## Rules of the road

- Import only from `engine/`, `sim/`, `gfx/`, `content/`, `platform/`, and another folder's `index.ts`. Never another feature's internals.
- All sim randomness comes from `world.rng`. `Math.random()` is banned in `src/sim`, `src/game`, `src/content` by lint (`tests/lint-rules.test.ts` proves the rule fires). Presentation code uses its own rng (`createRng(seed + '#fx')`), so drawing can never change the sim.
- The sim runs without a DOM: nothing under `src/sim`, `src/content` or a module's systems may touch `window`, `document` or a canvas at import time or in `update`. Drawing code only runs from `layers`.
- Set `prevX/prevY` at the start of your system's tick for anything you move; draw with `lerp(prev, cur, alpha)`.
- Per-world module state goes in a `WeakMap<World, State>` (or on the world, as a contract change), never in module-level variables: tests build many worlds.
- Sounds: `world.events.emit('sfx', { id, x })`. Ids are the keys of `SFX` in `src/audio/presets.ts`; an unknown id warns once and is silent, so an id can be emitted before its preset lands.
- Songs: `world.events.emit('songRequested', { id })` (ids: `src/audio/songs/index.ts`). Song format: one step string per channel (`p1`, `p2`, `tri`, `noise`), notes like `C4`, `.` rest, `-` hold; see `src/audio/songs/theme.ts`.
- Saves: read and write through `src/meta` (`getSave`, `updateSettings`, `recordRun`…), never storage directly. Every field is normalized on load, so add fields with defaults.
- Menus extend `MenuScene` (`src/ui/menuScene.ts`); scene changes go through `flow` (`src/scenes/flow.ts`) and `later()`.

## Dev URL flags

Parsed in `src/debug/flags.ts`. Dev builds only, except `?seed`.

| Flag | Effect |
|---|---|
| `?debug` | Hitboxes and the perf readout (FPS, ticks/s, sim / render / frame ms, entity and particle counts) |
| `?perf` | `window.__perf` without drawing anything extra (`?debug` implies it) |
| `?god` | The player can't be hurt (`world.god`) |
| `?seed=XXXX` | Seed for the run's RNG (works in production builds too) |
| `?t=N` | **Jump to moment:** boot straight into a run, `N` seconds in (`flow.launch({ startT })` → `startRun(world, startT)`). Store screenshots and ad capture depend on it; a game with levels adds `?level=` beside it and makes the skip restore whatever a level script would have done by then |
| `?sandbox` | Boot straight into a run with the feature tickets' test keys live (placeholder: `1` / `2` drop a faller on the player) |
| `?save=fresh` / `?save=all` | A throwaway in-memory save: a new player, or one who has everything (`src/ui/debugSaves.ts`). The stored save is untouched |
| `?mute` | Start with audio muted |
| `?h=480` | Force the logical buffer height (400..520), for HUD layout checks |

## Dev hooks

On `window` in dev builds (`src/main.ts`). **This is a contract**: `e2e/helpers.ts`, `tools/release/screenshots.mjs`, `tools/ads/capture.mjs` and `tools/autopilot.mjs` rely on these names and shapes.

| Hook | Shape |
|---|---|
| `__scene.name()` | Class name of the top scene: `'BootScene'`, `'TitleScene'`, `'GameScene'`, `'PauseOverlay'`, `'SettingsOverlay'`, `'ResultsOverlay'` |
| | Menu item ids the tools tap: the title's `tonight`, `course`, `journal`, `chart`, `people`, `stats`, `settings`, `about`; the course's lesson ids (`u1.1`, `u1.cp`, `p1.1.1`, `stargazing`: tapping one selects it) with `start` and `back`; pause `resume`, `settings`, `leave`, then `stay` / `go`; results `continue` and, after a closed Checkpoint or Stargazing, `again`; settings `music`, `sfx`, `haptics`, `clock24`, `reset`, `delete`, `done`, and `keep` / `go` in a question |
| `__scene.depth()` | Scenes on the stack |
| `__scene.items()` | The top menu's items: `{ id, x, y, w, h, cssX, cssY }[]` (buffer px, plus the CSS-px centre to click); `[]` outside menus |
| `__scene.flow` | The scene router (`flow.launch({ seed, startT })`, `flow.title()`…) |
| `__game.world` | The running `World`, also under a pause or results overlay; `null` in menus |
| `__game.pause()` | `{ cssX, cssY }`: centre of the HUD pause button |
| `__perf()` | With `?perf` or `?debug`: the last one-second window (`fps`, `tps`, `sim`, `render`, `frame` ms and maxima), `entities`, `particles`, and `run` (totals since `__perf.reset()`) |

**Bot contract** (`tests/sim/bots.ts`, also loaded in the browser by `tools/autopilot.mjs` via `import('/tests/sim/bots.ts')`, so it must not import Node or Vitest): `Bot { name, god, start(w), decide(w) }`, `idleBot()`, `dodgerBot(skill?)`, `godBot(skill?)`, `SKILLS { novice, typical, expert }`. A bot writes `world.input` in `decide` and draws randomness only from its own rng. The autopilot replaces `input.writeIntent` with a function that calls `bot.decide(world)`.

## Testing

- Pure logic gets Vitest unit tests beside the source.
- `createHeadlessGame()` (`src/game/game.ts`) builds a DOM-free game: write `game.world.input`, call `game.step(1/60)`, assert on state and events (`src/game/placeholder/placeholder.test.ts` is the pattern).
- `tests/sim/harness.ts`: `runSim(seed, bot, seconds, opts?)` plays a run and returns the event log, a determinism hash, the outcome and stats; `createSimWorld(seed)` builds the world as GameScene does. Balance and playthrough tests build on these.
- `tests/ids.test.ts` audits event, sfx, song and sprite ids across the source.
- `e2e/smoke.spec.ts`: boots, reaches the title, starts a run by touch, pauses and resumes, reaches results, with no console errors.

## Tools

- `tools/gallery.html`: every palette, font and sprite, plus sections dropped into `tools/sections/` (each calls `registerGallerySection`). Sprites in any `src/**/*.sprites.ts` appear automatically. Any `tools/*.html` page is built and served without config.
- `tools/audio.html`: mixer, every sfx preset with a pitch slider, songs, a voice-limiter stress test.
- `tools/pwa/`: icons rendered from sprites, the service worker and the Vite plugin that emits both.
- `tools/release/`: store screenshots, feature graphic, App Store Connect scripts, `ios.sh`, `android.sh`. All read the game's identity from `game.config.json` (`config.mjs`).
- `tools/ads/`: `capture.mjs <clip>` films a clip from the dev server on a virtual clock (every frame exactly one 60 Hz frame; audio rendered through an `OfflineAudioContext` on the same clock), with the bot playing; clips are in `clips.mjs`. `edit.mjs` cuts clips to the beat of a music bed and exports 9:16, 1:1 and 16:9 (needs `ffmpeg`); `stills.mjs` composes image ads. Run against `npx vite --port 5141` (or set `SHOT_URL`).

## Deploy

Push to `main` → `.github/workflows/pages.yml` runs lint, test and build and publishes `dist/` to GitHub Pages. Vite's `base` is `'./'` and every URL in the manifest, service worker and HTML is relative, so the same build works at `https://<user>.github.io/sensible-stars/`, on the LAN and inside the Capacitor shell.
