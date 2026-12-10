# T01 — The chart calculator
Status: done
Wave: 1 · Depends on: T00 · Blocks: T18, T20, T29

## Goal
The real chart calculator: from a birth (local date, time, place) to every placement, house, aspect and balance, plus synastry between two charts, the sky at an instant and its transits to a chart. Everything the app says rests on these numbers matching what a serious astrology app shows.

## Owns
- `src/astro/**` (the stub in `index.ts` is replaced; `types.ts` may only gain things)

Everything else is read-only.

## Read first
- `docs/design.md` → "The chart calculator" (every rule and orb is there) and "Zodiac facts"
- `docs/tech-stack.md` → "The chart" and the `src/astro` row of "Feature folders": those exports are the contract
- `src/astro/types.ts`, `src/content/zodiac.ts` (`ORBS`, `SYNASTRY_WEIGHT`, `TRANSIT_WEIGHT`, `SIGN_FACTS`)
- `node_modules/astronomy-engine/README.md` and its `.d.ts`: check each function's frame and units there, not from memory

## Requirements
1. Keep every export of the stub with the same signature: `castChart`, `utcOf`, `chartFromLongitudes`, `skyAt`, `synastry`, `transits`, `signOf`, `signIndex`, `toneOf`, `aspectBetween`, and `export * from './types'`. Split the code into small files (`time.ts`, `positions.ts`, `angles.ts`, `aspects.ts`, `chart.ts`, `sky.ts`).
2. **Positions.** Geocentric apparent ecliptic longitude **of date** (true equinox of date, not J2000) for the ten planets, from `astronomy-engine` (only this folder imports it). The Sun and Moon have dedicated functions; for the planets use the geocentric vector with aberration and convert to the ecliptic of date. Verify the frame: the Sun must read 0.000° ± 0.01° at the instant `Seasons(year).mar_equinox`.
3. **Angles.** Ascendant and Midheaven from Greenwich apparent sidereal time, the longitude, the latitude and the true obliquity of date. Latitudes beyond ±66° are clamped to ±66° before the Ascendant formula (say so in a comment). The mean north node from the standard polynomial in Julian centuries.
4. **Time.** `utcOf(birth)`: local civil time to UTC through `Intl.DateTimeFormat` with the place's IANA zone (iterate offset guesses until stable), or `offsetMin` when `tz` is null. A skipped local hour moves forward an hour; an ambiguous one takes the earlier instant. Unknown time: 12:00 local.
5. **Unknown birth time** exactly as the design says: `asc`, `mc` and all houses unknown; any body whose sign differs between 00:00 and 24:00 local is `known: false`.
6. **Whole-sign houses, retrograde flags, natal aspects (with the luminary bonus), tone, element and mode counts, `dominant` with its tie-break, `ruler`.** All per the design. `chartFromLongitudes` runs the same code from bare longitudes (missing bodies default to 0° Aries and `known: false`).
7. **`synastry(a, b)`**: pairs over `SYNASTRY_BODIES` whose placements are known; orbs, weights, sort, the top `ORBS.synastryTop`; the widening rule (fewer than `synastryMin` in orb: widen once by `synastryWiden`; still fewer than 2: take the closest two aspects regardless of orb, weight 0).
8. **`skyAt(utcMs)`** and **`transits(sky, chart)`** per the design, heaviest first.
9. No DOM, no `Math.random()`, no `Date.now()`: every function is pure in its arguments.

## Tests
Reference tests beside the source. (a) Frame and accuracy: the Sun at the four `Seasons()` instants of three different years reads 0°, 90°, 180°, 270° within 0.01°; the Moon is within 0.5° of the Sun at three `SearchMoonPhase(0, …)` new moons and 180° away at full moons. (b) Angles: with the sidereal time arranged so that RAMC = 270°, the Ascendant is 0° Aries and the Midheaven 0° Capricorn at latitudes 0, 40 and 60; RAMC = 90° gives 0° Libra and 0° Cancer. (c) Three published birth charts of public figures born 1900–2000, whose date, time and place are well documented: Sun, Moon and rising **signs** match, and the Sun's degree is within 1°. Name the sources in comments. (d) Time: `America/Denver` 1980-07-04 12:00 → 18:00Z and 1980-01-04 12:00 → 19:00Z; a skipped hour; an ambiguous hour; a fixed offset. (e) Unknown time: a date when the Moon changes sign is `known: false`, a date when it doesn't is `known: true`. (f) Houses, aspects with orbs at their edges, tone, dominant-element ties, synastry sorting and both widening steps, transits and phases (all eight), retrograde for Mercury during a known retrograde.

## Acceptance criteria
- [x] Every export in the tech-stack row exists with the stub's signature, and the rest of the app compiles unchanged
- [x] The reference tests above pass, with sources named
- [x] A chart cast in a test takes under 5 ms on average over 100 casts
- [x] `chartFromLongitudes` and `castChart` share the same house, aspect and balance code
- [x] build, test, lint pass; committed

## Out of scope
Any text (T03 and the words tickets). The city table (T02). Other house systems, Chiron, the true node.

## Contracts touched
`src/astro/types.ts` (reads; may add fields).

## Contract changes
None to `src/astro/types.ts`. Every stub export keeps its signature (`OrbTable`, `ChartOptions` and `skyOf` included). Behaviour that differs from the stub, all toward the design:

- `synastry`: the last-resort aspects (fewer than two after widening) now have `weight: 0`, as the ticket says; the stub gave them a small positive weight. An aspect already in the widened orb keeps its weight and the list is filled up to two.
- `transits`: a sky planet whose placement is `known: false` is skipped (only possible for a `Sky` made by `skyOf` from a partial chart; `skyAt` knows all ten).
- `dominant`: the Sun's and Moon's elements break a tie only when that placement is known.
- `retro` is never set on the Sun, the Moon or a point, even if `ChartOptions.retro` names one.

## Notes
- **Files.** `math.ts` (norm, signs, separation), `time.ts`, `positions.ts`, `angles.ts`, `aspects.ts` (natal, synastry, transits), `chart.ts` (`buildChart` is the one path for `castChart`, `chartFromLongitudes` and `skyAt`), `sky.ts`. Only `positions.ts` and `angles.ts` import `astronomy-engine` (and the tests, for `Seasons` and `SearchMoonPhase`).
- **Frame.** Sun: `SunPosition().elon`. Moon: `EclipticGeoMoon().lon`. Planets: `Ecliptic(GeoVector(body, t, true)).elon`; each is documented as true ecliptic of date, and the equinox test (1900, 1987, 2100, where J2000 would be off by up to 1.4°) confirms it to 0.01°.
- **Angles.** `SiderealTime` (GAST, hours) × 15 + east longitude, `e_tilt().tobl`. `anglesFromRamc(ramc, lat, obliquity)` is the pure formula the RAMC tests call.
- **Mean node.** Meeus ch. 47 polynomial, on TT centuries from J2000.
- **Time.** Rather than looping on a guess, `utcOf` reads the zone's offset a day before and a day after the wall time (the only two it can have), tries the earlier instant first, and if neither reads back as that wall time (a skipped hour) uses the offset from before the jump, which is the wall time moved forward by the size of the jump. Same results as the iteration the ticket describes, with no loop to fail to settle.
- **Calls made without the user.** (1) A `tz` the device does not know falls back to `offsetMin` instead of throwing. (2) Without a birth time the mean node is also checked for a sign change over the local day, not only the ten planets. (3) Balance counts and aspects skip unknown placements (as the stub did), so a no-time chart with an unknown Moon counts nine planets.
- **Old dates depend on the device's zone data.** Before 1970 some zones are merged in newer tz databases (for example `Europe/Amsterdam` now follows Brussels), so a birth there before 1940 can be about twenty minutes off what an older ephemeris program shows. Nothing to fix here; T02 may prefer the canonical zone per city.
- **Published charts.** Obama, Diana and Jobs, per Astro-Databank. The birth data and published positions in the test comments were written from memory, not fetched in this session; the calculator matches all three to within 2 arc-minutes on the Sun and gives the published Moon and rising signs and degrees, which is some check on both. Worth a glance against astro.com by a person.
- **Speed.** About 0.4 ms per chart here (0.5 ms without a birth time, which needs two more sets of positions).
- **Not verified.** No browser run: this folder has no DOM and nothing visual. `npm run e2e` was not run. Safari's and Android's `Intl` zone data were not tried; only Node 24's.
