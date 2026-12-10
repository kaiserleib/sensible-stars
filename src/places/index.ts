// STUB (T02): the city table and its search. TODO(T02): replace the eight rows below with
// the generated table of about 1,500 cities (`tools/places/build.mjs` → `cities.ts`).
import type { Place } from '../astro/types';

export interface City {
  name: string;
  /** Region or country code: "MT", "GB". */
  region: string;
  /** Degrees, + north, two decimals. */
  lat: number;
  /** Degrees, + east, two decimals. */
  lon: number;
  /** IANA zone. */
  tz: string;
  pop: number;
}

const CITIES: readonly City[] = [
  { name: 'Tokyo', region: 'JP', lat: 35.69, lon: 139.69, tz: 'Asia/Tokyo', pop: 37_400_000 },
  {
    name: 'Sao Paulo',
    region: 'BR',
    lat: -23.55,
    lon: -46.64,
    tz: 'America/Sao_Paulo',
    pop: 22_000_000,
  },
  { name: 'Lagos', region: 'NG', lat: 6.45, lon: 3.39, tz: 'Africa/Lagos', pop: 15_400_000 },
  { name: 'London', region: 'GB', lat: 51.51, lon: -0.13, tz: 'Europe/London', pop: 8_960_000 },
  {
    name: 'New York',
    region: 'NY',
    lat: 40.71,
    lon: -74.01,
    tz: 'America/New_York',
    pop: 8_340_000,
  },
  {
    name: 'Sydney',
    region: 'AU',
    lat: -33.87,
    lon: 151.21,
    tz: 'Australia/Sydney',
    pop: 5_310_000,
  },
  {
    name: 'Los Angeles',
    region: 'CA',
    lat: 34.05,
    lon: -118.24,
    tz: 'America/Los_Angeles',
    pop: 3_900_000,
  },
  { name: 'Helena', region: 'MT', lat: 46.59, lon: -112.04, tz: 'America/Denver', pop: 32_000 },
];

export const CITY_COUNT = CITIES.length;

/** Lower case, accents stripped. */
function fold(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

/** Prefix match on the name, largest first. Fewer than 2 letters finds nothing. */
export function searchCities(query: string, limit = 6): City[] {
  const q = fold(query);
  if (q.length < 2) return [];
  return CITIES.filter((c) => fold(c.name).startsWith(q))
    .sort((a, b) => b.pop - a.pop)
    .slice(0, limit);
}

export function placeOf(city: City): Place {
  return {
    name: `${city.name}, ${city.region}`,
    lat: city.lat,
    lon: city.lon,
    tz: city.tz,
    offsetMin: 0,
  };
}

/** A place typed in by hand: no zone, a fixed UTC offset in minutes east. */
export function manualPlace(lat: number, lon: number, offsetMin: number): Place {
  return { name: `${lat.toFixed(2)}, ${lon.toFixed(2)}`, lat, lon, tz: null, offsetMin };
}
