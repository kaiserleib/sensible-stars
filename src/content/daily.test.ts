import { describe, expect, it } from 'vitest';
import { ELEMENTS, SIGNS, TRANSIT_PLANETS } from '../astro/types';
import { AFFIRMATIONS, AFFIRMATIONS_PER_ELEMENT } from './affirmations';
import { DAILY } from './daily';
import { SMALL_THINGS, SMALL_THINGS_PER_KIND } from './smallThings';
import { SMALL_KINDS } from './types';

// Sizes and variety for the daily pools. Length, ASCII and banned words are checked in
// tests/content-rules.test.ts.

/** Case and punctuation don't make two lines different. */
function key(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function duplicates(list: readonly string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const text of list) {
    const k = key(text);
    if (seen.has(k)) out.push(text);
    seen.add(k);
  }
  return out;
}

const allAffirmations = ELEMENTS.flatMap((el) => AFFIRMATIONS[el]);
const allSmallThings = SMALL_KINDS.flatMap((kind) => SMALL_THINGS[kind]);
const allDaily = [
  ...SIGNS.map((sign) => DAILY.moon[sign].mood),
  ...DAILY.phases.flatMap((p) => [p.name, p.note]),
  ...TRANSIT_PLANETS.flatMap((p) => [
    DAILY.transit[p].easy.tradition,
    DAILY.transit[p].hard.tradition,
  ]),
  ...DAILY.quiet,
  ...Object.values(DAILY.retro),
];

describe('the daily sky', () => {
  it('has 12 moods, 8 phases, 12 transit lines, 6 quiet lines and 3 retrograde notes', () => {
    expect(Object.keys(DAILY.moon).sort()).toEqual([...SIGNS].sort());
    expect(DAILY.phases).toHaveLength(8);
    expect(Object.keys(DAILY.transit).sort()).toEqual([...TRANSIT_PLANETS].sort());
    expect(DAILY.quiet).toHaveLength(6);
    expect(Object.keys(DAILY.retro).sort()).toEqual(['mars', 'mercury', 'venus']);
  });

  it('names the phases in order from the New Moon', () => {
    expect(DAILY.phases.map((p) => p.name)).toEqual([
      'New Moon',
      'Waxing Crescent',
      'First Quarter',
      'Waxing Gibbous',
      'Full Moon',
      'Waning Gibbous',
      'Last Quarter',
      'Waning Crescent',
    ]);
  });

  it('names its own sign in each mood, and no other', () => {
    for (const sign of SIGNS) {
      const mood = DAILY.moon[sign].mood.toLowerCase();
      for (const other of SIGNS)
        expect(mood.includes(other), `${sign}: ${other}`).toBe(other === sign);
    }
  });

  it('uses {natal} once in every transit line, as the object of "your"', () => {
    for (const planet of TRANSIT_PLANETS) {
      for (const tone of ['easy', 'hard'] as const) {
        const text = DAILY.transit[planet][tone].tradition;
        expect(text.match(/\{natal\}/g), text).toHaveLength(1);
        expect(text, text).toContain('your {natal}');
      }
    }
  });

  it('never predicts', () => {
    for (const text of allDaily) expect(text, text).not.toMatch(/\b(will|won't|going to)\b/i);
  });

  it('has no duplicates and no stubs', () => {
    expect(duplicates(allDaily)).toEqual([]);
    for (const text of allDaily) expect(text.startsWith('STUB'), text).toBe(false);
  });
});

describe('the affirmations', () => {
  it('has 24 for each element, 96 in all', () => {
    expect(AFFIRMATIONS_PER_ELEMENT).toBe(24);
    expect(Object.keys(AFFIRMATIONS).sort()).toEqual([...ELEMENTS].sort());
    for (const el of ELEMENTS) expect(AFFIRMATIONS[el], el).toHaveLength(24);
    expect(allAffirmations).toHaveLength(96);
  });

  it('has no duplicates across all 96, and no stubs', () => {
    expect(duplicates(allAffirmations)).toEqual([]);
    for (const text of allAffirmations) expect(text.startsWith('STUB'), text).toBe(false);
  });

  it('is in the first person, and promises nothing', () => {
    for (const text of allAffirmations) {
      expect(text, text).toMatch(/\b(I|my|me)\b/i);
      expect(text, text).not.toMatch(/\b(you|your|will|always|never|perfect)\b/i);
    }
  });
});

describe('the small things', () => {
  it('has 15 of each kind, 120 in all', () => {
    expect(SMALL_THINGS_PER_KIND).toBe(15);
    expect(Object.keys(SMALL_THINGS).sort()).toEqual([...SMALL_KINDS].sort());
    for (const kind of SMALL_KINDS) expect(SMALL_THINGS[kind], kind).toHaveLength(15);
    expect(allSmallThings).toHaveLength(120);
  });

  it('has no duplicates across all 120, and no stubs', () => {
    expect(duplicates(allSmallThings)).toEqual([]);
    for (const text of allSmallThings) expect(text.startsWith('STUB'), text).toBe(false);
  });

  it('starts each one with its verb', () => {
    for (const text of allSmallThings) {
      expect(text, text).toMatch(/^[A-Z][a-z-]+[ ,]/);
      expect(text, text).not.toMatch(
        /^(You|Your|Try|Maybe|Consider|If|When|Today|Tonight|Tomorrow) /,
      );
    }
  });

  it("depends on no partner, pet, garden, car or purchase, and isn't shared with the affirmations", () => {
    for (const text of allSmallThings) {
      expect(text, text).not.toMatch(
        /\b(partner|husband|wife|boyfriend|girlfriend|dog|cat|pet|garden|car|drive|buy|order|book a)\b/i,
      );
    }
    expect(duplicates([...allAffirmations, ...allSmallThings])).toEqual([]);
  });
});
