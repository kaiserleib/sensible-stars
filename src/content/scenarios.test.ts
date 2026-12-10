import { describe, expect, it } from 'vitest';
import { SIGNS } from '../astro/types';
import { SIGN_FACTS } from './zodiac';
import { SCENARIOS } from './scenarios';
import { SCENARIO_BODIES, type Scenario } from './types';

const KINDS = ['self', 'care'] as const;

function all(): { path: string; s: Scenario }[] {
  return KINDS.flatMap((kind) =>
    SCENARIO_BODIES.flatMap((body) =>
      SIGNS.map((sign) => ({ path: `${kind}.${body}.${sign}`, s: SCENARIOS[kind][body][sign] })),
    ),
  );
}

function duplicates(list: readonly string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const text of list) {
    const key = text.toLowerCase().replace(/[^a-z0-9]+/g, ' ');
    if (seen.has(key)) out.push(text);
    seen.add(key);
  }
  return out;
}

describe('SCENARIOS', () => {
  it('has 96 scenarios and two pools of 30, none a stub', () => {
    expect(all()).toHaveLength(96);
    expect(SCENARIOS.unhelpfulSelf).toHaveLength(30);
    expect(SCENARIOS.unhelpfulOther).toHaveLength(30);
    const strings = [
      ...all().flatMap(({ s }) => [s.ask, s.right, s.why]),
      ...SCENARIOS.unhelpfulSelf,
      ...SCENARIOS.unhelpfulOther,
    ];
    expect(strings.filter((t) => t.startsWith('STUB'))).toEqual([]);
  });

  it('shares no right answer, ask or why between scenarios', () => {
    expect(duplicates(all().map(({ s }) => s.right))).toEqual([]);
    expect(duplicates(all().map(({ s }) => s.ask))).toEqual([]);
    expect(duplicates(all().map(({ s }) => s.why))).toEqual([]);
  });

  it('keeps the pools apart from each other and from every right answer', () => {
    const pools = [...SCENARIOS.unhelpfulSelf, ...SCENARIOS.unhelpfulOther];
    expect(duplicates(pools)).toEqual([]);
    expect(duplicates([...pools, ...all().map(({ s }) => s.right)])).toEqual([]);
  });

  it('names the body and the sign in every ask and why', () => {
    for (const kind of KINDS) {
      for (const body of SCENARIO_BODIES) {
        const planet = body[0]?.toUpperCase() + body.slice(1);
        for (const sign of SIGNS) {
          const s = SCENARIOS[kind][body][sign];
          const placement = `${planet} is in ${SIGN_FACTS[sign].name} `;
          const opening = kind === 'self' ? `Your ${placement}` : `{name}'s ${placement}`;
          expect(s.ask.startsWith(opening), `${kind}.${body}.${sign}.ask`).toBe(true);
          expect(s.why, `${kind}.${body}.${sign}.why`).toContain(
            `${SIGN_FACTS[sign].name} ${planet}`,
          );
        }
      }
    }
  });

  it('uses {name} only about someone else, and never a gendered pronoun', () => {
    for (const { path, s } of all()) {
      const text = `${s.ask} ${s.right} ${s.why}`;
      if (path.startsWith('self')) expect(text, path).not.toContain('{name}');
      else expect(s.ask, path).toContain('{name}');
      expect(text, path).not.toMatch(/\b(he|she|him|her|his|hers)\b/i);
    }
  });
});
