// Builds src/places/cities.ts from GeoNames (https://www.geonames.org, CC BY 4.0).
// Run by hand: `node tools/places/build.mjs` (add `--fresh` to download again).
// Not part of the app build: the generated file is committed.
import { Buffer } from 'node:buffer';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const CACHE = join(HERE, '.cache');
const OUT = join(HERE, '..', '..', 'src', 'places', 'cities.ts');
const BASE = 'https://download.geonames.org/export/dump/';
const FRESH = process.argv.includes('--fresh');

/** Every city this large, anywhere. */
const POP_ANYWHERE = 100_000;
/** Every city this large in the countries below (the floor of `cities15000` itself). */
const POP_HOME = 15_000;
const HOME = new Set(['US', 'CA', 'GB', 'IE', 'AU', 'NZ']);
/** PPLC is a capital; PPLG a seat of government that is not the capital (The Hague, La Paz). */
const CAPITAL_CODES = new Set(['PPLC', 'PPLG']);
/** Two rows that would read the same on screen and sit this close are one place. */
const SAME_PLACE_KM = 100;
/** The source file must stay under this. */
const MAX_KB = 400;

/** GeoNames numbers Canada's provinces; the app shows the postal code. */
const CA_PROVINCES = {
  Alberta: 'AB',
  'British Columbia': 'BC',
  Manitoba: 'MB',
  'New Brunswick': 'NB',
  'Newfoundland and Labrador': 'NL',
  'Northwest Territories': 'NT',
  'Nova Scotia': 'NS',
  Nunavut: 'NU',
  Ontario: 'ON',
  'Prince Edward Island': 'PE',
  Quebec: 'QC',
  Saskatchewan: 'SK',
  Yukon: 'YT',
};

/**
 * Names people type that GeoNames files under another: the English name where GeoNames
 * keeps the local one, and the name a city had when some players were born. Keyed by the
 * line the app shows. An alias is searched, never shown.
 */
const ALIASES = {
  'Koln, DE': ['Cologne'],
  'Sevilla, ES': ['Seville'],
  'Makkah, SA': ['Mecca'],
  'Ulan Bator, MN': ['Ulaanbaatar'],
  'Bengaluru, IN': ['Bangalore'],
  'Mumbai, IN': ['Bombay'],
  'Kolkata, IN': ['Calcutta'],
  'Chennai, IN': ['Madras'],
  'Chattogram, BD': ['Chittagong'],
  'Beijing, CN': ['Peking'],
  'Ho Chi Minh City, VN': ['Saigon'],
  'Yangon, MM': ['Rangoon'],
  'Kyiv, UA': ['Kiev'],
  'Odesa, UA': ['Odessa'],
  'Kharkiv, UA': ['Kharkov'],
  'Saint Petersburg, RU': ['Leningrad'],
  'Nizhniy Novgorod, RU': ['Nizhny Novgorod'],
  'Washington, DC': ['Washington DC'],
  'New York City, NY': ['NYC'],
};

/** What the `ui` font can draw in a name (src/places/places.test.ts checks this against the font). */
const DRAWABLE = /^[A-Za-z0-9 .,'()/-]+$/;

async function fetchTo(name) {
  const path = join(CACHE, name);
  if (existsSync(path) && !FRESH) return path;
  process.stdout.write(`downloading ${name}\n`);
  const res = await fetch(BASE + name);
  if (!res.ok) throw new Error(`${name}: HTTP ${res.status}`);
  writeFileSync(path, Buffer.from(await res.arrayBuffer()));
  return path;
}

function rows(path) {
  return readFileSync(path, 'utf8')
    .split('\n')
    .filter((line) => line && !line.startsWith('#'))
    .map((line) => line.split('\t'));
}

/** Must match `normalize` in src/places/index.ts. */
function normalize(s) {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[øđðłıßæœþ]/g, (ch) => PLAIN[ch])
    .replace(/[-/]/g, ' ')
    .replace(/[^a-z0-9 ]/g, '')
    .replace(/ +/g, ' ')
    .trim();
}

const PLAIN = { ø: 'o', đ: 'd', ð: 'd', ł: 'l', ı: 'i', ß: 'ss', æ: 'ae', œ: 'oe', þ: 'th' };
const PLAIN_UPPER = { Ø: 'O', Đ: 'D', Ð: 'D', Ł: 'L', Æ: 'Ae', Œ: 'Oe', Þ: 'Th' };

/** A name in the letters the font has: accents off, every kind of apostrophe made the plain one. */
function plain(s) {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[øđðłıßæœþ]/g, (ch) => PLAIN[ch])
    .replace(/[ØĐÐŁÆŒÞ]/g, (ch) => PLAIN_UPPER[ch])
    .replace(/[`\u00b4\u2018\u2019\u02bb\u02bc]/g, "'")
    .replace(/^'+/, '')
    .replace(/ +/g, ' ')
    .trim();
}

let fellBack = 0;

/**
 * GeoNames' own `asciiname` spells umlauts the German way everywhere ("Zuerich", "UEruemqi"),
 * so the shown name is `name` with its accents taken off, and `asciiname` only when that
 * still leaves a letter the font lacks.
 */
function shownName(name, ascii) {
  const folded = plain(name);
  if (DRAWABLE.test(folded)) return folded;
  fellBack++;
  return plain(ascii);
}

function km(a, b) {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLon = (b.lon - a.lon) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

mkdirSync(CACHE, { recursive: true });
const zip = await fetchTo('cities15000.zip');
const countryPath = await fetchTo('countryInfo.txt');
const admin1Path = await fetchTo('admin1CodesASCII.txt');
execFileSync('unzip', ['-o', '-q', zip, '-d', CACHE]);

const caRegion = new Map();
for (const [code, name] of rows(admin1Path)) {
  if (!code.startsWith('CA.')) continue;
  const abbr = CA_PROVINCES[name];
  if (!abbr) throw new Error(`no postal code for Canadian admin1 "${name}"`);
  caRegion.set(code.slice(3), abbr);
}

const dropped = { noZone: 0, badName: [], duplicate: 0 };
const picked = [];
const all = rows(join(CACHE, 'cities15000.txt'));
for (const r of all) {
  const country = r[8];
  const pop = Number(r[14]);
  const capital = CAPITAL_CODES.has(r[7]);
  // PPLX is a section of a city. The big ones are places people are from (Brooklyn); the
  // small ones would put Hell's Kitchen above Helena.
  const home = HOME.has(country) && pop >= POP_HOME && r[7] !== 'PPLX';
  if (!(pop >= POP_ANYWHERE || capital || home)) continue;
  const tz = r[17];
  if (!tz) {
    dropped.noZone++;
    continue;
  }
  const name = shownName(r[1], r[2]);
  if (!DRAWABLE.test(name) || normalize(name).length < 2) {
    dropped.badName.push(`${r[0]} "${r[1]}" / "${r[2]}"`);
    continue;
  }
  let region = country;
  if (country === 'US' && /^[A-Z]{2}$/.test(r[10])) region = r[10];
  if (country === 'CA' && caRegion.has(r[10])) region = caRegion.get(r[10]);
  picked.push({
    id: Number(r[0]),
    name,
    region,
    country,
    lat: Number(r[4]),
    lon: Number(r[5]),
    tz,
    pop,
    capital,
  });
}

// Most populous first, so a row's position is its rank and search can compare positions.
picked.sort((a, b) => b.pop - a.pop || (a.name < b.name ? -1 : a.name > b.name ? 1 : a.id - b.id));

// A district and its city, or one town listed twice, would be two identical lines in the
// results. Keep the larger. Namesakes far apart are both real and both stay.
const byLabel = new Map();
const cities = [];
for (const c of picked) {
  const label = `${c.name}|${c.region}`;
  const seen = byLabel.get(label) ?? [];
  if (seen.some((s) => km(s, c) < SAME_PLACE_KM)) {
    dropped.duplicate++;
    continue;
  }
  seen.push(c);
  byLabel.set(label, seen);
  cities.push(c);
}

// Search keys beyond the name: the hand list above, and "St" for "Saint" and back.
const unusedAliases = new Set(Object.keys(ALIASES));
for (const c of cities) {
  c.aliases = [];
  const label = `${c.name}, ${c.region}`;
  if (unusedAliases.delete(label)) c.aliases.push(...ALIASES[label]);
  const key = normalize(c.name);
  if (key.startsWith('st ')) c.aliases.push('saint ' + key.slice(3));
  if (key.startsWith('saint ')) c.aliases.push('st ' + key.slice(6));
  for (const a of c.aliases) {
    if (!/^[A-Za-z0-9 ]+$/.test(a)) throw new Error(`alias "${a}" must be plain letters`);
  }
}
if (unusedAliases.size) throw new Error(`no city for alias: ${[...unusedAliases].join('; ')}`);

const zones = [...new Set(cities.map((c) => c.tz))].sort();
const zoneIndex = new Map(zones.map((z, i) => [z, i]));
for (const z of zones) new Intl.DateTimeFormat('en', { timeZone: z });

const packed = cities
  .map((c) => {
    const fields = [
      c.name,
      c.region,
      Math.round(c.lat * 100),
      Math.round(c.lon * 100),
      zoneIndex.get(c.tz),
      c.pop,
    ];
    if (c.aliases.length) fields.push(c.aliases.join(';'));
    return fields.join('|');
  })
  .join('\n');
if (/[`\\$]/.test(packed)) throw new Error('a name would break the template literal');

const source = `// GENERATED by tools/places/build.mjs: do not edit by hand.
// City data from GeoNames (https://www.geonames.org), CC BY 4.0.
// One row per line, most populous first: name|region|lat*100|lon*100|zone index|population,
// then for a few |alias;alias (other names the search answers to).

export const CITY_COUNT = ${cities.length};

export const ZONES =
  '${zones.join('|')}';

export const PACKED = \`${packed}\`;
`;
const kb = Buffer.byteLength(source) / 1024;
if (kb > MAX_KB) throw new Error(`cities.ts would be ${kb.toFixed(1)} KB; the limit is ${MAX_KB}`);
writeFileSync(OUT, source);

// Countries whose capital did not make it in, so a gap is seen rather than assumed away.
// GeoNames marks some capitals PPLA (Jerusalem), so a row with the capital's name counts too.
const haveCapital = new Set(cities.filter((c) => c.capital).map((c) => c.country));
const labels = new Set(cities.map((c) => `${c.country}|${normalize(c.name)}`));
const missing = rows(countryPath)
  .filter((r) => r[5] && !haveCapital.has(r[0]) && !labels.has(`${r[0]}|${normalize(r[5])}`))
  .map((r) => `${r[0]} ${r[5]}`);
const namesakes = [...byLabel.values()].filter((v) => v.length > 1);

const say = (s) => process.stdout.write(s + '\n');
say(`${all.length} rows in cities15000`);
say(`${cities.length} cities, ${zones.length} zones`);
say(`${kb.toFixed(1)} KB written to src/places/cities.ts`);
say(`dropped: ${dropped.noZone} without a zone, ${dropped.duplicate} duplicates of a larger row`);
say(`names taken from asciiname: ${fellBack}`);
say(`rows with aliases: ${cities.filter((c) => c.aliases.length).length}`);
say(`dropped for an undrawable name: ${dropped.badName.length}`);
for (const b of dropped.badName) say(`  ${b}`);
say(`namesakes kept (same name and region, over ${SAME_PLACE_KM} km apart): ${namesakes.length}`);
say(`countries with a capital in countryInfo but none in the table: ${missing.length}`);
for (const m of missing) say(`  ${m}`);
