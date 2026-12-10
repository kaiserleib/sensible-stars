import { describe, expect, it } from 'vitest';
import { check, fields, isStub } from '../../../tests/contentRules';
import { SIGNS } from '../../astro/types';
import type { InnerReading } from '../types';
import { INNER_PERSONAL } from './innerPersonal';

const BODIES = ['mercury', 'venus', 'mars'] as const;
const FIELDS = [
  'short',
  'tradition',
  'traditionOther',
  'affirmation',
  'smallThing',
  'care',
] as const satisfies readonly (keyof InnerReading)[];

const all = BODIES.flatMap((body) =>
  SIGNS.map((sign) => ({ path: `${body}.${sign}`, reading: INNER_PERSONAL[body][sign] })),
);

describe('INNER_PERSONAL', () => {
  it('has 36 complete entries and no stubs', () => {
    expect(all).toHaveLength(36);
    for (const { path, reading } of all) {
      for (const f of FIELDS) {
        expect(reading[f].trim().length, `${path}.${f}`).toBeGreaterThan(0);
        expect(isStub(reading[f]), `${path}.${f}`).toBe(false);
      }
    }
  });

  // Not through BUILDING: this table is finished, so a STUB here is a failure today.
  it('passes the content rules with stubs counted as failures', () => {
    const entries = all.flatMap(({ path, reading }) =>
      fields(`INNER_PERSONAL.${path}`, reading, {
        short: 'short',
        tradition: 'tradition',
        traditionOther: 'tradition',
        affirmation: 'affirmation',
        smallThing: 'smallThing',
        care: 'smallThing',
      }),
    );
    expect(entries).toHaveLength(36 * FIELDS.length);
    expect(check(entries, false)).toEqual([]);
  });

  it.each(FIELDS)('never repeats a %s', (f) => {
    const seen = new Map<string, string>();
    for (const { path, reading } of all) {
      const key = reading[f].toLowerCase().replace(/[^a-z0-9]+/g, ' ');
      expect(seen.get(key), `${path}.${f} repeats ${seen.get(key)}`).toBeUndefined();
      seen.set(key, path);
    }
  });

  it('names {name} only where the text is about someone else, and without he or she', () => {
    for (const { path, reading } of all) {
      expect(reading.traditionOther, path).toContain('{name}');
      expect(reading.care, path).toContain('{name}');
      for (const f of ['short', 'tradition', 'affirmation', 'smallThing'] as const) {
        expect(reading[f], `${path}.${f}`).not.toContain('{name}');
      }
      for (const f of ['traditionOther', 'care'] as const) {
        expect(reading[f], `${path}.${f}`).not.toMatch(/\b(he|she|him|her|his|hers)\b/i);
      }
    }
  });

  it('writes an affirmation in the first person and nothing with a banned voice word', () => {
    for (const { path, reading } of all) {
      expect(reading.affirmation, path).toMatch(/\b(I|my)\b/i);
      for (const f of FIELDS) {
        expect(reading[f], `${path}.${f}`).not.toMatch(
          /\b(energy|universe|journey)\b|remember to/i,
        );
      }
    }
  });
});
