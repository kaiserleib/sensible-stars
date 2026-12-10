import { describe, expect, it } from 'vitest';
import { SIGNS } from '../../astro/types';
import { OUTER_BODIES, type OuterReading } from '../types';
import { OUTER } from './outer';

const all: OuterReading[] = OUTER_BODIES.flatMap((body) => SIGNS.map((sign) => OUTER[body][sign]));

function repeats(list: readonly string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of list) {
    const text = raw.trim().toLowerCase();
    if (seen.has(text)) out.push(raw);
    seen.add(text);
  }
  return out;
}

describe('OUTER', () => {
  it('has 60 written readings', () => {
    expect(all).toHaveLength(60);
    for (const r of all) {
      for (const text of [r.short, r.tradition, r.affirmation, r.smallThing]) {
        expect(text.length).toBeGreaterThan(0);
        expect(text.startsWith('STUB')).toBe(false);
      }
    }
  });

  it('never repeats an affirmation or a small thing', () => {
    expect(repeats(all.map((r) => r.affirmation))).toEqual([]);
    expect(repeats(all.map((r) => r.smallThing))).toEqual([]);
  });

  // A `short` is a quiz option beside three other signs' for the same body, and a
  // tradition that matched another would make two signs read alike.
  it('never repeats a short or a tradition', () => {
    expect(repeats(all.map((r) => r.short))).toEqual([]);
    expect(repeats(all.map((r) => r.tradition))).toEqual([]);
  });

  it('says the slow three are shared by a generation', () => {
    for (const body of ['uranus', 'neptune', 'pluto'] as const) {
      for (const sign of SIGNS) {
        expect(OUTER[body][sign].tradition).toMatch(/^You share this with everyone born within/);
      }
    }
  });

  it('starts every Saturn small thing today, as a routine', () => {
    for (const sign of SIGNS) {
      const text = OUTER.saturn[sign].smallThing.toLowerCase();
      expect(text).toMatch(/today|tonight|next one/);
      expect(text).toMatch(/each|every|a day|weekly|once a week|this week/);
    }
  });

  it('keeps to the voice: no predictions, no mystic filler', () => {
    const banned = /\byou will\b|\buniverse\b|\benergy\b|\bjourney\b|remember to|\bmust\b/i;
    for (const r of all) {
      for (const text of [r.short, r.tradition, r.affirmation, r.smallThing]) {
        expect(text).not.toMatch(banned);
      }
    }
  });
});
