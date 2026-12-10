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
  it('has 96 scenarios and three pools of 30', () => {
    expect(all()).toHaveLength(96);
    expect(SCENARIOS.unhelpfulSelf).toHaveLength(30);
    expect(SCENARIOS.unhelpfulOther).toHaveLength(30);
    expect(SCENARIOS.unhelpfulPair).toHaveLength(30);
  });

  it('shares no right answer, ask or why between scenarios', () => {
    expect(duplicates(all().map(({ s }) => s.right))).toEqual([]);
    expect(duplicates(all().map(({ s }) => s.ask))).toEqual([]);
    expect(duplicates(all().map(({ s }) => s.why))).toEqual([]);
  });

  it('keeps the pools apart from each other and from every right answer', () => {
    const pools = [
      ...SCENARIOS.unhelpfulSelf,
      ...SCENARIOS.unhelpfulOther,
      ...SCENARIOS.unhelpfulPair,
    ];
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

  // A question shows one right answer among three from a pool. If right answers quote
  // speech far more often than the pool does, the quotation marks give the answer away.
  it('quotes speech about as often in a pool as in the right answers beside it', () => {
    // An apostrophe inside a word ("don't", "stranger's") is not a quotation mark.
    const quoted = (t: string): boolean => /'/.test(t.replace(/\b\w+'\w*/g, ''));
    const share = (list: readonly string[]): number => list.filter(quoted).length / list.length;
    const rights = (kind: 'self' | 'care'): string[] =>
      SCENARIO_BODIES.flatMap((b) => SIGNS.map((sign) => SCENARIOS[kind][b][sign].right));
    expect(Math.abs(share(SCENARIOS.unhelpfulSelf) - share(rights('self')))).toBeLessThan(0.1);
    expect(Math.abs(share(SCENARIOS.unhelpfulOther) - share(rights('care')))).toBeLessThan(0.1);
  });

  it('gives nothing away by length either', () => {
    const mean = (list: readonly string[]): number =>
      list.reduce((n, t) => n + t.length, 0) / list.length;
    const rights = (kind: 'self' | 'care'): string[] =>
      SCENARIO_BODIES.flatMap((b) => SIGNS.map((sign) => SCENARIOS[kind][b][sign].right));
    expect(Math.abs(mean(SCENARIOS.unhelpfulSelf) - mean(rights('self')))).toBeLessThan(8);
    expect(Math.abs(mean(SCENARIOS.unhelpfulOther) - mean(rights('care')))).toBeLessThan(8);
  });
});
