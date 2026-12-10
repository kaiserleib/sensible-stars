import { describe, expect, it } from 'vitest';
import type { Tone } from '../astro/types';
import { SYNASTRY_A } from './synastryA';

const TONES: readonly Tone[] = ['easy', 'hard'];

const KEYS = [
  'sun-sun',
  'sun-moon',
  'sun-mercury',
  'sun-venus',
  'sun-mars',
  'sun-jupiter',
  'sun-saturn',
  'sun-asc',
  'moon-moon',
  'moon-mercury',
  'moon-venus',
  'moon-mars',
  'moon-jupiter',
  'moon-saturn',
  'moon-asc',
];

const readings = Object.entries(SYNASTRY_A).flatMap(([key, tones]) =>
  TONES.map((tone) => ({ path: `${key}.${tone}`, ...tones[tone] })),
);

function duplicates(texts: readonly string[]): string[] {
  const norm = texts.map((t) => t.trim().toLowerCase());
  return texts.filter((_, i) => norm.indexOf(norm[i] as string) !== i);
}

describe('SYNASTRY_A', () => {
  it('has the 15 Sun and Moon pairs in both tones, with nothing left as a stub', () => {
    expect(Object.keys(SYNASTRY_A).sort()).toEqual([...KEYS].sort());
    expect(readings).toHaveLength(30);
    for (const r of readings) {
      for (const text of [r.tradition, r.affirmation, r.smallThing, r.move, r.smallThingPartner]) {
        if (text === undefined) continue;
        expect(text.trim().length, r.path).toBeGreaterThan(0);
        expect(text.startsWith('STUB'), r.path).toBe(false);
      }
    }
  });

  it('never repeats a small thing, a move, an affirmation or a tradition', () => {
    const smallThings = readings.flatMap((r) =>
      r.smallThingPartner === undefined ? [r.smallThing] : [r.smallThing, r.smallThingPartner],
    );
    expect(duplicates(smallThings)).toEqual([]);
    expect(duplicates(readings.map((r) => r.move))).toEqual([]);
    expect(duplicates(readings.map((r) => r.affirmation))).toEqual([]);
    expect(duplicates(readings.map((r) => r.tradition))).toEqual([]);
  });

  it('reads the same whoever holds which body: no "your Moon", no "{name}\'s Mars"', () => {
    const body = /\b(sun|moon|mercury|venus|mars|jupiter|saturn|rising|ascendant)\b/i;
    for (const r of readings) {
      for (const text of [r.tradition, r.affirmation, r.smallThing, r.move, r.smallThingPartner]) {
        if (text === undefined) continue;
        expect(new RegExp(`your ${body.source}`, 'i').test(text), `${r.path}: ${text}`).toBe(false);
        expect(text.includes("{name}'s"), `${r.path}: ${text}`).toBe(false);
      }
    }
  });

  it('starts every move and small thing with a capitalised verb, not with the name', () => {
    for (const r of readings) {
      expect(r.move, r.path).toMatch(/^[A-Z][a-z]+ /);
      expect(r.smallThing, r.path).toMatch(/^[A-Z][a-z]+ /);
    }
  });
});
