import { describe, expect, it } from 'vitest';
import { FONT_UI } from '../gfx/font';
import { CITY_COUNT, PACKED, ZONES } from './cities';
import { manualPlace, normalize, placeOf, searchCities } from './index';

const labels = (query: string, limit?: number): string[] =>
  searchCities(query, limit).map((c) => placeOf(c).name);

describe('normalize', () => {
  it('folds case, accents and punctuation', () => {
    expect(normalize('  São  Paulo ')).toBe('sao paulo');
    expect(normalize("St. John's")).toBe('st johns');
    expect(normalize('Winston-Salem')).toBe('winston salem');
    expect(normalize('Tromsø')).toBe('tromso');
    expect(normalize('Łódź')).toBe('lodz');
  });
});

describe('searchCities', () => {
  it('finds nothing for fewer than 2 letters', () => {
    expect(searchCities('')).toEqual([]);
    expect(searchCities('h')).toEqual([]);
    expect(searchCities(' h. ')).toEqual([]);
  });

  it('orders a prefix by population', () => {
    const found = labels('hel', 50);
    expect(found).toContain('Helsinki, FI');
    expect(found).toContain('Helena, MT');
    expect(found.indexOf('Helsinki, FI')).toBeLessThan(found.indexOf('Helena, MT'));
    const pops = searchCities('hel', 50).map((c) => c.pop);
    expect(pops).toEqual([...pops].sort((a, b) => b - a));
    expect(labels('hel')[0]).toBe('Helsinki, FI');
  });

  it('finds the cities a player will type', () => {
    expect(labels('helena')).toContain('Helena, MT');
    expect(labels('sao p')[0]).toBe('Sao Paulo, BR');
    expect(labels('São P')[0]).toBe('Sao Paulo, BR');
    expect(labels('new york')[0]).toBe('New York City, NY');
    expect(labels('palo alto')).toContain('Palo Alto, CA');
    expect(labels('LONDON')[0]).toBe('London, GB');
    expect(labels('toronto')[0]).toBe('Toronto, ON');
    expect(labels('winston salem')[0]).toBe('Winston-Salem, NC');
    expect(labels('st. johns')).toContain("St. John's, NL");
    expect(labels('zürich')[0]).toBe('Zurich, CH');
    expect(labels('köln')[0]).toBe('Koln, DE');
  });

  it('answers to the other names a city goes by', () => {
    expect(labels('cologne')[0]).toBe('Koln, DE');
    expect(labels('bombay')[0]).toBe('Mumbai, IN');
    expect(labels('kiev')[0]).toBe('Kyiv, UA');
    expect(labels('saint louis')[0]).toBe('St. Louis, MO');
    expect(labels('st petersburg')[0]).toBe('Saint Petersburg, RU');
    expect(labels('washington dc')).toEqual(['Washington, DC']);
    expect(labels('sevil')).toEqual(['Sevilla, ES']);
  });

  it('gives a city its place', () => {
    const helena = searchCities('helena').find((c) => c.region === 'MT');
    expect(helena).toBeDefined();
    expect(placeOf(helena!)).toEqual({
      name: 'Helena, MT',
      lat: 46.59,
      lon: -112.04,
      tz: 'America/Denver',
      offsetMin: 0,
    });
  });

  it('leaves out towns under 15,000', () => {
    expect(labels('townsend', 50)).not.toContain('Townsend, MT');
  });

  it('honours the limit', () => {
    expect(searchCities('sa')).toHaveLength(6);
    expect(searchCities('sa', 3)).toHaveLength(3);
    expect(searchCities('sa', 1)).toEqual(searchCities('sa', 3).slice(0, 1));
    expect(searchCities('sa', 0)).toEqual([]);
    expect(searchCities('zzzz')).toEqual([]);
  });

  it('agrees with a plain scan of the table', () => {
    const all = PACKED.split('\n').map((row) => {
      const f = row.split('|');
      return { name: f[0] as string, keys: [f[0] as string, ...(f[6]?.split(';') ?? [])] };
    });
    for (const q of ['sa', 'san', 'new', 'hel', 'st', 'zu', 'aa', 'port s', 'la', 'sevil', 'ky']) {
      const want = all
        .filter((c) => c.keys.some((k) => normalize(k).startsWith(q)))
        .slice(0, 6)
        .map((c) => c.name);
      expect(searchCities(q).map((c) => c.name)).toEqual(want);
    }
  });
});

describe('manualPlace', () => {
  it('names a place by its coordinates', () => {
    expect(manualPlace(46.5884, -112.0391, -420)).toEqual({
      name: '46.59, -112.04',
      lat: 46.5884,
      lon: -112.0391,
      tz: null,
      offsetMin: -420,
    });
  });
});

describe('the table', () => {
  const rows = PACKED.split('\n').map((row) => row.split('|'));
  const zones = ZONES.split('|');

  it('has the count it says', () => {
    expect(rows).toHaveLength(CITY_COUNT);
    expect(CITY_COUNT).toBeGreaterThan(7000);
  });

  it('has only zones the platform accepts', () => {
    for (const timeZone of zones) {
      expect(() => new Intl.DateTimeFormat('en', { timeZone }), timeZone).not.toThrow();
    }
  });

  it('has whole rows, in range, most populous first', () => {
    let last = Infinity;
    for (const row of rows) {
      const label = row.join('|');
      expect(row.length === 6 || row.length === 7, label).toBe(true);
      const [name, region, lat, lon, zone, pop] = row as [
        string,
        string,
        string,
        string,
        string,
        string,
      ];
      for (const alias of row[6]?.split(';') ?? []) {
        expect(normalize(alias).length, label).toBeGreaterThanOrEqual(2);
      }
      expect(normalize(name).length, label).toBeGreaterThanOrEqual(2);
      expect(region, label).toMatch(/^[A-Z]{2}$/);
      expect(lat, label).toMatch(/^-?\d+$/);
      expect(lon, label).toMatch(/^-?\d+$/);
      expect(Math.abs(Number(lat)), label).toBeLessThanOrEqual(9000);
      expect(Math.abs(Number(lon)), label).toBeLessThanOrEqual(18000);
      expect(zones[Number(zone)], label).toBeDefined();
      expect(Number(pop), label).toBeLessThanOrEqual(last);
      last = Number(pop);
    }
  });

  it('uses only characters the ui font can draw', () => {
    const missing = new Set<string>();
    for (const row of rows) {
      for (const ch of row[0] as string) {
        const code = ch.charCodeAt(0);
        if (code !== 32 && !(code < 128 && FONT_UI.ascii[code])) missing.add(ch);
      }
    }
    expect([...missing]).toEqual([]);
  });

  it('shows no two identical lines for one search', () => {
    // Namesakes far apart may share a label; see the ticket notes. They must at least differ.
    const seen = new Set<string>();
    for (const row of rows) {
      const key = row.slice(0, 4).join('|');
      expect(seen.has(key), key).toBe(false);
      seen.add(key);
    }
  });
});
