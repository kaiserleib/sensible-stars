import { describe, expect, it } from 'vitest';
import { SIGNS } from '../../astro/types';
import { INNER } from './inner';

const BODIES = ['sun', 'moon', 'asc'] as const;
const FIELDS = [
  'short',
  'tradition',
  'traditionOther',
  'affirmation',
  'smallThing',
  'care',
] as const;

function all(field: (typeof FIELDS)[number]): string[] {
  return BODIES.flatMap((body) => SIGNS.map((sign) => INNER[body][sign][field]));
}

describe('the big three readings', () => {
  it('has 36 finished entries', () => {
    for (const field of FIELDS) {
      const texts = all(field);
      expect(texts).toHaveLength(36);
      for (const text of texts) {
        expect(text.length).toBeGreaterThan(0);
        expect(text.startsWith('STUB')).toBe(false);
      }
    }
  });

  it('never repeats a line', () => {
    for (const field of FIELDS) {
      const texts = all(field).map((t) => t.toLowerCase());
      expect(new Set(texts).size, field).toBe(texts.length);
    }
  });

  it('talks about {name} only where it is meant to', () => {
    for (const body of BODIES) {
      for (const sign of SIGNS) {
        const r = INNER[body][sign];
        expect(r.traditionOther, `${body}.${sign}`).toContain('{name}');
        expect(r.traditionOther, `${body}.${sign}`).toMatch(/When \{name\}|when \{name\}/);
        expect(r.care, `${body}.${sign}`).toContain('{name}');
        for (const own of [r.short, r.tradition, r.affirmation, r.smallThing]) {
          expect(own).not.toContain('{name}');
        }
        // No pronouns for {name}: `{name}` or "they".
        for (const other of [r.traditionOther, r.care]) {
          expect(other, `${body}.${sign}`).not.toMatch(/\b(he|she|him|her|his|hers)\b/i);
        }
      }
    }
  });
});
