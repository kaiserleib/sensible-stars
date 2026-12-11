# T35 — PWA, icon, README, privacy page, deploy check
Status: done
Wave: 5 · Depends on: T34 · Blocks: —

## Goal
Everything the public web build needs: the icon, the manifest, an honest privacy page, a README that describes this app, and a production build checked under a sub-path.

## Owns
- `tools/pwa/**`, `public/**`, `README.md`, `store/listing.md`, `.github/workflows/pages.yml`, `index.html` (meta only), `tests/pwa.test.ts`

Everything else is read-only.

## Read first
- `docs/art-direction.md` → "App icon"
- `docs/design.md` → "Screens and flow" (About), the brief's "Business"
- `docs/mobile.md`, `tools/pwa/icons.ts`, `public/privacy.html`
- `../spotter-school` (its T25 ticket, `README.md`, `public/privacy.html`) for the finished equivalents

## Requirements
1. The icon per the art direction (night sky, a gold ring with four sign ticks, Vesper's face with her glasses), 64×64 art pixels composed in code, with the maskable variant; the splash and theme colors agree with `game.config.json`.
2. The manifest: name, short name, description ("A birth-chart calculator with a level-headed astrologer in it."), categories `lifestyle` and `entertainment`, portrait.
3. `public/privacy.html`: what the app stores (names and birth details you enter, your progress and settings), where (on this device only, in the browser's or app's local storage), what it sends (nothing: no accounts, no analytics, no ads, no network requests after the app has loaded), how to delete it (Settings → DELETE EVERYTHING, or clear the site's data), that other people's birth details you enter are your responsibility to have, the contact address already in the scaffolded file, and the date. Plain and true.
4. README: what Sensible Stars is, the live URL, how to run, test and build it, where the words live and the rules they follow (link `docs/design.md` → "Vesper's rules"), the data credits (astronomy-engine, MIT; GeoNames, CC BY 4.0), and the line that it is entertainment and reflection, not medical advice.
5. `store/listing.md`: a first draft for stage 7: name, subtitle, descriptions, keywords, category (Lifestyle), and the notes that it makes no health claims.
6. The service worker precaches everything the app needs offline, including the city table chunk. `npm run build` then serve `dist/` under `/sensible-stars/` (any static server on your port) and check: it loads, works offline after one visit (Playwright `context.setOffline(true)`), `privacy.html` is served, no request leaves the origin, no console errors.
7. The Pages workflow builds the whole app (no demo flag) and runs lint, test and build.
8. The privacy page and the store listing draft name the journal explicitly: pages are stored only on the device, are never read, analysed or sent anywhere by the app, leave it only when the player uses EXPORT, and are removed by DELETE EVERYTHING. Verify each of those four statements against the code before writing it.

## Tests
`tests/pwa.test.ts` updated: manifest fields, icon sizes, theme color agreement, the precache list covering the built assets.

## Acceptance criteria
- [x] The production build works under a sub-path and offline: you checked both
- [x] No network request to any other origin at any point (list the requests you saw)
- [x] The privacy page is accurate against the code: you searched the source for `fetch(`, `XMLHttpRequest`, `sendBeacon` and `WebSocket` and found none outside tooling
- [x] build, test, lint pass; committed

## Out of scope
Creating the GitHub repo and pushing (the coordinator does that).

## Contracts touched
None.

## Contract changes
No contract in `src/` changed. Outside this ticket's Owns paths, two small additions:
- **`tools/sections/appicon.ts`** (new): the gallery's "App icon" section, so the icon is in the gallery as the definition of done asks. Nothing else imports it.
- **`docs/mobile.md`**: the icon line, the precache list and the navigation rule brought up to what the plugin and the worker now do, and an "Offline check" bullet.

Inside the Owns paths, things other code or tools can see:
- `tools/pwa/plugin.ts`: `entryFiles(bundle, entry, skipLazy?)` now also follows dynamic imports, except chunks `isNativeOnly(moduleIds)` says are the native shell's (new export). `STATIC_PRECACHE` gained `privacy.html` and `licenses.txt`.
- `tools/pwa/icons.ts`: new exports `ICON_ART_AT`, `ICON_BACKDROP_AT` (pixels the tests sample).
- `tools/pwa/sw.js`: a navigation to a precached page other than the app is served that page from the cache (before, an offline visit to `privacy.html` got the app).
- `public/licenses.txt` (new) and `tools/pwa/offline-check.mjs` (new).
- `.github/workflows/pages.yml`: `node-version: 24` (was 22).

## Notes

### What was built
- **The icon** (`tools/pwa/icons.ts` → `renderScene`): on the theme colour, the wheel's rim as a band (a two-pixel `GOLD.light` outer ring, `NIGHT.base` between, a `GOLD.base` inner ring) with a `GOLD.light` tick across the band at each quarter, and inside it a round window of `NIGHT.dark` sky with Vesper: the `vesper_calm` sprite itself at two art pixels a pixel, placed so her glasses sit on the centre and cut to the window, so the rim frames her face, antennae, wings and collar. A few stars in the corners and behind her. The maskable variant is the same scene inset 8 art pixels a side (the wheel is 62 of 80 pixels across, inside the 80% zone) with stars in the margin and bare corners.
- **Manifest and page meta:** description "A birth-chart calculator with a level-headed astrologer in it." (the manifest and a new `<meta name="description">`), categories `lifestyle`, `entertainment`, short name `Sensible`, portrait, colours from `themeColor` (unchanged).
- **Precache:** the entry and its static imports, plus the chunks it loads on demand. That adds the city table (`assets/places-*.js`, 356 KB, 172 KB gzipped), which was missing: the birth form's city search did not work offline before. The native shell's lazy chunks are still left out. `privacy.html` and `licenses.txt` are precached too.
- **`public/privacy.html`**, rewritten in the app's colours: what is stored, where, the journal's four promises, what is sent (nothing), deleting, other people's birth details, purchases (none), the web host, what the app is, credits, children, changes, contact (the scaffold's address, untouched), dated 10 December 2026.
- **`public/licenses.txt`:** the MIT notice of astronomy-engine, whole, and the GeoNames attribution. The minifier strips the notice from the bundle, and the MIT licence asks for it in every copy.
- **`README.md`**, **`store/listing.md`** (DRAFT, with a "No health claims" section), **`tools/pwa/offline-check.mjs`**.
- **`tests/pwa.test.ts`** (26 tests, 15 of them new): manifest fields and the page's matching meta; short name length; the icon's colours, ticks, corners, variety at 64 and 48 px, the maskable inset pixel for pixel and nothing of the wheel outside the safe circle; `entryFiles` on a made-up bundle (the entry, a static import, the lazy city table in; the Capacitor chunk, its imports, and a tool page out); what the privacy page, README and listing must say; the listing's fields within the stores' limits; no `fetch(`, `XMLHttpRequest`, `sendBeacon`, `WebSocket`, `EventSource` or `importScripts` in any non-test file under `src`; no address or team id in any tracked file (the privacy page's one address and the licence's copyright line excepted).

### The privacy page against the code
- **Network.** `fetch(`, `XMLHttpRequest`, `sendBeacon`, `WebSocket`, `EventSource`: none in `src/`. Outside it they are in tooling only: `tools/places/build.mjs` (downloads GeoNames, by hand), `tools/release/asc*.mjs` (App Store Connect), `tools/pwa/sw.js` (the worker passing a same-origin request on) and the offline check. In the built app chunks the only `fetch(` is Vite's module-preload polyfill, which asks for the page's own `<link rel="modulepreload">` files. The only URL in the app chunks is the site's own (`PRIVACY_URL`). So the page says the app downloads its own files and makes no other request, which is more exact than "no requests after it has loaded": on a first visit the city table can be fetched when the place field is first used.
- **Stored only on the device:** pages go through `platform.storage` under `journal.<YYYY-MM>` and `journal.index` (`src/meta/journalStore.ts`): local storage on the web, Preferences in the shell.
- **Never read, analysed or sent:** `src/meta/journal.ts` and `journalStore.ts` cut the text to its length limit and check it for being blank; `pageModel.ts` does the same; nothing else reads `text` but the drawing and the export.
- **Leaves only by EXPORT:** `JournalScene.ts` → `download()` builds a Blob and clicks a link with `download`; nothing is uploaded. (On the native shell EXPORT says it arrives with the app version.)
- **Removed by DELETE EVERYTHING:** `SettingsOverlay.wipe('everything')` calls `resetSave()` and `clearJournal()`; RESET PROGRESS keeps the journal, and the page does not say otherwise.
- **Nothing can be bought:** the platform has a store interface and nothing in `src/scenes`, `src/ui` or `src/game` calls it.

### The deploy check (headless Chromium, `dist/` served under `/sensible-stars/` on port 5135)
`npm run build && node tools/pwa/offline-check.mjs --shots <dir>`: every check passes, and I read the screenshots.
- Online from the sub-path: the app draws; the worker's scope is the sub-path; one cache; all 15 precached files are in `dist/` and in the cache; `privacy.html` is served.
- Network off (`context.setOffline(true)`): a reload and a `?seed=` navigation draw; the manifest, an icon and `licenses.txt` are served; `privacy.html` opens as itself; then a new player goes through Vesper's two pages by Enter, the birth form opens, the name is typed, the place field is tapped, "Lisb" finds Lisbon and Lisburn, Lisbon is picked, SAVE, and the cast begins. The save then holds a player born in "Lisbon, PT", and is still there after another offline reload.
- **Every request the browser made** (page, worker and cache fill together; 47 requests, 16 paths, all under `http://localhost:5135/sensible-stars/`): `./`, `index.html`, `sw.js`, `manifest.webmanifest`, `privacy.html`, `licenses.txt`, `icons/apple-touch-icon.png`, `icons/favicon-32.png`, `icons/icon-192.png`, `icons/icon-512.png`, `icons/maskable-512.png`, `assets/main-*.js`, `assets/flow-*.js`, `assets/audio-*.js`, `assets/preload-helper-*.js`, `assets/places-*.js`. Nothing to any other origin; no console error or warning, no failed request, no 4xx.

### The workflow, and whether the tests depend on this machine
- `pages.yml` runs `npm ci`, lint, test and build, and uploads `dist/`: the whole app, no demo flag. **Node is now 24**, the version every test run on this machine used; `engines` asks for `>=22.12`, so 22 satisfied it too, but nothing here has run on 22 (this machine has only 20 and 24). The README says "22.12 or newer (built and tested on 24)".
- **Time zone and locale:** the full suite passes with `TZ=UTC`, with `TZ=Pacific/Auckland`, with `TZ=Pacific/Auckland LC_ALL=de_DE.UTF-8`, and in this machine's own zone: 100 files, 1,303 tests each time, nothing to fix.
- **Speed:** three tests read a clock. `src/astro/chart.test.ts` allows 5 ms a chart (0.4 measured); `src/places/speed.test.ts` allows 400 ms for the first search and 50 ms for any later one (about 10 and 0.1 measured). The slowest test is the novice balance run, 14 s here, under its own 900 s limit; the course playthroughs have 300 s. Nothing else is near the 30 s default.
- `src/places/places.test.ts` asks `Intl` to accept every time zone in the city table, so it depends on the Node build's time-zone data: official Node builds carry full ICU, which is what `setup-node` installs.
- `tests/pwa.test.ts` runs `git ls-files`, which needs a checkout (Actions has one).

### Decisions made with the user away
- **Vesper is her own sprite, not redrawn.** `vesper_calm` at 2x inside the ring is recognisably her, and the icon changes with the sprite. She is in three-quarter view, as everywhere in the app.
- **The rim is a band with the ticks across it**, like the wheel's sign band, rather than a bare ring with ticks poking into the window, where her wings would hide two of them.
- **Short name `Sensible`.** "Sensible Stars" is 14 characters and home screens cut at about 12; the test keeps the sibling's rule that the name starts with the short name. `Stars` is the other candidate: a person should pick.
- **Node 24 in the workflow**, above.
- **`licenses.txt`** was not asked for; the MIT licence asks for it.
- **The privacy page's network sentence** is more exact than the ticket's wording, above.
- **No `e2e.yml` workflow.** The sibling has one beside `pages.yml`; here only `pages.yml` is this ticket's, and the suite is T36's.
- **The offline check taps the form at fixed points** for a 390x700 viewport (`FORM` in the script) because a production build has no dev hooks. If the birth form's layout changes, those three points need updating; the check fails loudly ("the place field opens") rather than passing wrongly.

### Verified
- `npm run build`, `npm run test` (100 files, 1,303 tests), `npm run lint`; `E2E_PORT=5185 npm run e2e -- --trace off` (the 10 smoke tests on `main`; T36's suite is not on this branch).
- The offline check, above.
- **The icon, looked at:** the gallery's "App icon" section on port 5135 with `?mute`, and a sheet of the 192 and 48 px icons, the maskable one whole and under a circular mask, and the 192 scaled to 60 px with rounded corners. At 48 px it is a gold ring with a pale green face and dark-framed glasses in it; the antennae are texture. Under a circular mask the whole wheel is kept.
- The privacy page, read in the browser at 390 px wide.

### Not verified
- **Nothing was installed as a PWA, and nothing ran on a phone or in Safari.** Offline was checked in headless Chromium against a local static server, not GitHub Pages.
- **The workflow was read, not run:** this branch is not pushed. Node 22 was not tried.
- The native launcher icons and splashes (`CAP_ASSETS=1`): there is no `ios/` or `android/` folder.
- The store rules in the listing (categories, what counts as a health claim, the age questionnaires) are from general knowledge, not checked against the stores' current pages.
- Whether `Sensible` reads well under the icon on a real home screen.

### Follow-ups
- **Coordinator, before the repository is public:** `CLAUDE.md` and `tickets/README.md` rule 11 hold this machine's home-directory path, which names the local user (the private-values test looks for addresses and team ids, not paths). There is no `LICENSE` file for the app's own code. Commit metadata carries the author's name and address, as any public repository's does.
- **Coordinator:** after the first deploy, open `https://kaiserleib.github.io/sensible-stars/` and `privacy.html` once, and run the workflow's log past "test" to see Node 24 on Linux agree with this machine.
- **T36 / coordinator:** if the browser tests are to run on GitHub, port the sibling's `.github/workflows/e2e.yml` (a separate workflow, so a slow runner never holds back the deploy).
- **Stage 7:** `tools/release/asc-listing.mjs` still sets Games → Action / Casual; `tools/release/screenshots.mjs` still has the scaffold's shot list; `package.json` is still `0.1.0`. *(All three done at stage 7, 2026-12-11: see `docs/mobile.md`.)*
- `docs/mobile.md` → "Device QA checklist" still has the scaffold's "HUD and stick" line; this app has no stick. Left for stage 6 or 7.
- The About screen could link `licenses.txt` beside PRIVACY POLICY; it credits both sources already.
