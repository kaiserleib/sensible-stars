# T02 — Places: the city table and search
Status: done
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
- [x] `node tools/places/build.mjs` regenerates `src/places/cities.ts` from scratch (run with the cache deleted: the file came out byte for byte the same)
- [x] The count of cities and the size of `cities.ts` are in Notes
- [x] The search tests above pass
- [x] Helena MT, Palo Alto CA, Townsend MT is absent (under 15,000) and manual entry covers it: say in Notes what a user in a small town does
- [x] build, test, lint pass; committed

## Out of scope
The form that uses the search (T29). Time-zone arithmetic (T01).

## Contracts touched
None beyond `Place`.

## Contract changes
- `tests/wave0.test.ts`, the places block: the stub's exact answers (`CITY_COUNT` 8, `LO` finding exactly London and Los Angeles, `hel` finding Helena first) are not true of the real table, so the three lines now ask for more than 1,000 cities, `searchCities('LO', 2)`, and `searchCities('helena')[0]`. No signature changed.
- `src/places` exports one more name, `normalize(s)`, the form names are searched in. Additive.
- The row format has an optional seventh field (aliases) beyond the six the ticket lists. Only `src/places` reads it.

## Notes
**The table.** 10,224 cities in 343 zones, from the GeoNames dump downloaded 2026-12-10. `src/places/cities.ts` is 346.6 KB (169 KB gzipped on its own). Nothing imports `src/places` into the app yet, so today's bundle doesn't show it; T29 will add about that much.

**The count is 10,224, not "near 8,000".** The rule as written gives 10,998 on today's data: 6,290 rows of 100,000 or more, 84 smaller capitals, 4,640 rows of 15,000 or more in the six countries (US 3,057, GB 759, CA 445, AU 291, NZ 49, IE 39). I kept the rule and made one cut, below. To get to 8,000 the rule itself would have to change (a floor of about 25,000 in the six countries would do it); that is the coordinator's call, and it is one constant, `POP_HOME`, in the build script. The build throws if the file would pass 400 KB.

**Decisions**
- *Names: neither `name` nor `asciiname` as they come.* The `ui` font is ASCII, so UTF-8 names can't be shown. But `asciiname` spells umlauts the German way for every language ("Zuerich", "UEruemqi", "Malmoe", "Koeln"). So the shown name is `name` with accents stripped and apostrophes made plain ("Zurich", "Urumqi", "Malmo", "Koln"), falling back to `asciiname` only where that still leaves a letter the font lacks (8 rows). A test checks every character of every name against the font.
- *City districts (GeoNames `PPLX`) under 100,000 are left out* of the six-country rule: 774 rows. With them, "hel" listed Hell's Kitchen above Helena and "york" listed York University Heights. Districts of 100,000 or more stay under the anywhere rule (Brooklyn, Manhattan, Queens).
- *Capitals* are `PPLC` plus `PPLG` (a seat of government that is not the capital: The Hague). The build prints countries whose capital is missing: four, none a gap (EH's is in as Laayoune; IO has no city; CS and AN no longer exist).
- *Aliases.* Prefix search on GeoNames' one name misses cities people know by another, so a row may carry extra search keys that are never shown: a hand list of 19 in the build script (Cologne, Seville, Mecca, Bangalore, Bombay, Calcutta, Madras, Peking, Saigon, Rangoon, Kiev, Odessa, Leningrad, "Washington DC", NYC and a few more), plus "saint x" for every "St. X" and the reverse. 77 rows have one. The build throws if a hand alias no longer matches a city.
- *Normalizing.* Lower case, accents stripped, punctuation dropped as the ticket says, except that a hyphen or slash becomes a space, so "winston salem" and "winston-salem" both find Winston-Salem. Letters NFD doesn't split (ø, ł, ß, æ, đ, ı) are mapped by hand. A trailing space is ignored.
- *Duplicates.* Two rows with the same name and region within 100 km are one place (15 dropped, the larger kept).
- One junk row is dropped for its name ("Redford DUPLICATE OF https://..."). No row lacked a zone.
- `limit` below 1 returns `[]`.
- The row order in the file is by population, so a row's position is its rank and the search needs no population lookups. Cities are built from rows only when returned, and cached: the same city is the same object across searches.
- Prettier formats `cities.ts` as written; it is not in `.prettierignore`.

**Speed** (this machine, Node 24): the first search, which parses and sorts, 9 to 12 ms; later ones under 0.1 ms. The test allows 50 ms and 2 ms. Not measured on a phone.

**A small town.** Townsend MT (about 2,000 people) is not in the table: "townsend" finds nothing. Helena MT and Palo Alto CA are. Someone from Townsend types "helena", 30 miles off, and picks it: the form's line "Pick the nearest city. A few miles won't change a chart." is the instruction, and 30 miles moves the rising degree by roughly half a degree. If no city is near, "My town isn't here" opens manual entry, which is `manualPlace(lat, lon, offsetMin)`: it gives a `Place` named "46.32, -111.52" with `tz: null`, so the offset the player types is used as is and daylight time is theirs to account for. T29 may want to say that beside the offset field.

**Follow-ups**
- T29: 42 groups of namesakes share a name and a region and are far apart (Aurangabad, IN twice; three Kyivskyi, UA districts), so a search can show two identical lines. `City` has `lat`, `lon` and `tz` to tell them apart; the form could add the coordinates when two results read the same. I left `region` as the contract says rather than inventing a third field.
- T29: outside the US and Canada the region is the country code, so "Washington, GB" and "York, GB" are correct and may look odd beside "Washington, DC".
- T30 (About): the GeoNames credit (CC BY 4.0) is in the header of `cities.ts` and still has to appear on the About screen, as the design says.
- `docs/tech-stack.md` and the old stub said "about 1,500 cities" and the design "about 8,000": both want the real number once the coordinator settles the rule.
- The `normalize` in `tools/places/build.mjs` is a copy of the one in `src/places/index.ts` (the script is plain Node and can't import TypeScript). Change both together.

**Not verified:** anything on a device or in a browser (there is no UI in this ticket); `npm run e2e` was not run. The zone check ran against Node 24's ICU only, not a phone's WebView.
