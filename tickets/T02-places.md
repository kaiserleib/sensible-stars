# T02 — Places: the city table and search
Status: todo
Wave: 1 · Depends on: T00 · Blocks: T29

## Goal
About 8,000 cities with coordinates and time zones, bundled, and a fast prefix search over them, so a birth place is two taps and works offline.

## Owns
- `src/places/**`
- `tools/places/**`
- one line in `.gitignore` for the download cache

Everything else is read-only.

## Read first
- `docs/design.md` → "Places"
- `docs/tech-stack.md` → the `src/places` row of "Feature folders"
- `src/astro/types.ts` → `Place`

## Requirements
1. `tools/places/build.mjs` (run by hand with node, not part of the build): downloads `cities15000.zip`, `countryInfo.txt` and `admin1CodesASCII.txt` from `https://download.geonames.org/export/dump/` into `tools/places/.cache/` (gitignored), selects the cities the design lists, and writes `src/places/cities.ts`. Unzip with the system `unzip`; no new dependencies.
2. Selection: population ≥ 100,000 anywhere; every national capital; population ≥ 15,000 in US, CA, GB, IE, AU, NZ. Report the count in your Notes; it should be near 8,000. Drop rows without a time zone.
3. Each city: the GeoNames `name` (UTF-8 kept for display is fine only if every character is in the `ui` font; otherwise use `asciiname`: check `src/gfx/font.ts` and decide, and say which), a region (US and CA: the admin1 code such as `MT`, `ON`; elsewhere the ISO country code), lat and lon to two decimals, the IANA zone, the population.
4. Pack the table as one string (rows by `\n`, fields by `|`, zones as indexes into a zone list) so the source file stays under 400 KB. Parse lazily on the first search and build a sorted index of normalized names (lower-case, accents stripped, punctuation dropped).
5. `searchCities(query, limit = 6)`: normalize the query; fewer than 2 letters → `[]`; prefix match on the normalized name (binary search), most populous first. `placeOf(city)` → `Place` with `name` as `"Helena, MT"`. `manualPlace(lat, lon, offsetMin)` → `Place` with `tz: null` and `name` as `"46.59, -112.04"`. `CITY_COUNT`.
6. Commit the generated `cities.ts`. Add `/* eslint-disable */`-free code: the data file must pass lint and prettier (add it to `.prettierignore` only if formatting it is unworkable, and say so).

## Tests
Search: `hel` finds Helsinki before Helena; `helena` finds Helena, MT; `sao p` finds São Paulo; `new york` finds New York City; one letter finds nothing; the limit is honoured. Every zone in the table is accepted by `new Intl.DateTimeFormat('en', { timeZone })`. Every lat/lon is in range. A first search over the full table takes under 50 ms and later ones under 2 ms (measure in a test with generous bounds).

## Acceptance criteria
- [ ] `node tools/places/build.mjs` regenerates `src/places/cities.ts` from scratch
- [ ] The count of cities and the size of `cities.ts` are in Notes
- [ ] The search tests above pass
- [ ] Helena MT, Palo Alto CA, Townsend MT is absent (under 15,000) and manual entry covers it: say in Notes what a user in a small town does
- [ ] build, test, lint pass; committed

## Out of scope
The form that uses the search (T29). Time-zone arithmetic (T01).

## Contracts touched
None beyond `Place`.

## Contract changes
*(Filled in by the implementer.)*

## Notes
*(Filled in by the implementer.)*
