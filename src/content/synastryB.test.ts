import { describe, expect, it } from 'vitest';
import { SYNASTRY_B } from './synastryB';

const KEYS = [
  'mercury-mercury',
  'mercury-venus',
  'mercury-mars',
  'mercury-jupiter',
  'mercury-saturn',
  'mercury-asc',
  'venus-venus',
  'venus-mars',
  'venus-jupiter',
  'venus-saturn',
  'venus-asc',
  'mars-mars',
  'mars-jupiter',
  'mars-saturn',
  'mars-asc',
  'jupiter-jupiter',
  'jupiter-saturn',
  'jupiter-asc',
  'saturn-saturn',
  'saturn-asc',
  'asc-asc',
];

const entries = Object.entries(SYNASTRY_B).flatMap(([key, tones]) =>
  Object.entries(tones).map(([tone, reading]) => ({ path: `${key}.${tone}`, reading })),
);

function duplicates(texts: readonly string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const text of texts) {
    const norm = text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
    if (seen.has(norm)) out.push(text);
    seen.add(norm);
  }
  return out;
}

describe('SYNASTRY_B', () => {
  it('has the 21 pairs without a Sun or a Moon, in both tones', () => {
    expect(Object.keys(SYNASTRY_B).sort()).toEqual([...KEYS].sort());
    expect(entries).toHaveLength(42);
  });

  it('has no STUB strings', () => {
    expect(JSON.stringify(SYNASTRY_B)).not.toContain('STUB');
  });

  it('shares no string between entries', () => {
    const all = entries.flatMap(({ reading }) =>
      [
        reading.tradition,
        reading.affirmation,
        reading.smallThing,
        reading.move,
        reading.smallThingPartner,
      ].filter((t): t is string => t !== undefined),
    );
    expect(duplicates(all)).toEqual([]);
  });

  it('never says who holds which body', () => {
    // The same text is shown whichever person holds which body.
    const owned =
      /\b(your|their|\{name\}'s) (mercury|venus|mars|jupiter|saturn|rising|ascendant)\b/i;
    for (const { path, reading } of entries) {
      for (const text of Object.values(reading)) {
        expect(text, path).not.toMatch(owned);
      }
    }
  });

  it('starts every move and small thing with a capitalised verb, not a hedge', () => {
    const weak = /^(you|try|maybe|perhaps|consider|remember|if|when|next|before|after|this) /i;
    for (const { path, reading } of entries) {
      expect(reading.move, path).not.toMatch(weak);
      expect(reading.smallThing, path).not.toMatch(weak);
      if (reading.smallThingPartner) expect(reading.smallThingPartner, path).not.toMatch(weak);
    }
  });
});
