# T35 — PWA, icon, README, privacy page, deploy check
Status: todo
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
- [ ] The production build works under a sub-path and offline: you checked both
- [ ] No network request to any other origin at any point (list the requests you saw)
- [ ] The privacy page is accurate against the code: you searched the source for `fetch(`, `XMLHttpRequest`, `sendBeacon` and `WebSocket` and found none outside tooling
- [ ] build, test, lint pass; committed

## Out of scope
Creating the GitHub repo and pushing (the coordinator does that).

## Contracts touched
None.

## Contract changes
*(Filled in by the implementer.)*

## Notes
*(Filled in by the implementer.)*
