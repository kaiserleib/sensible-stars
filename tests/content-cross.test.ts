import { describe, expect, it } from 'vitest';
import {
  AFFIRMATIONS,
  ASPECT_TEXT,
  HOUSES,
  INNER,
  OUTER,
  SCENARIOS,
  SMALL_THINGS,
  SYNASTRY,
  TEACH,
} from '../src/content';

// Checks across tables, which no words ticket could make alone: each wrote its own file.

interface Found {
  path: string;
  text: string;
}

const ADVICE_KEYS = new Set(['affirmation', 'smallThing', 'smallThingPartner', 'move', 'care']);

/** Every string under a key in `keys` (or every string at all, with `keys` null), with its path. */
function collect(
  node: unknown,
  path: string,
  keys: ReadonlySet<string> | null,
  on = false,
): Found[] {
  if (typeof node === 'string') return on || keys === null ? [{ path, text: node }] : [];
  if (Array.isArray(node)) {
    return node.flatMap((v, i) => collect(v, `${path}[${i}]`, keys, on));
  }
  if (typeof node !== 'object' || node === null) return [];
  return Object.entries(node).flatMap(([k, v]) =>
    collect(v, `${path}.${k}`, keys, on || (keys?.has(k) ?? false)),
  );
}

function repeats(found: readonly Found[]): string[] {
  const seen = new Map<string, string>();
  const out: string[] = [];
  for (const f of found) {
    const key = f.text.trim().toLowerCase().replace(/[.]$/, '');
    const first = seen.get(key);
    if (first !== undefined) out.push(`${first} = ${f.path}: "${f.text}"`);
    else seen.set(key, f.path);
  }
  return out;
}

describe('advice across every table', () => {
  const advice = [
    ...collect(INNER, 'INNER', ADVICE_KEYS),
    ...collect(OUTER, 'OUTER', ADVICE_KEYS),
    ...collect(HOUSES, 'HOUSES', ADVICE_KEYS),
    ...collect(ASPECT_TEXT, 'ASPECT_TEXT', ADVICE_KEYS),
    ...collect(SYNASTRY, 'SYNASTRY', ADVICE_KEYS),
    ...collect(TEACH, 'TEACH', ADVICE_KEYS),
    ...collect(SMALL_THINGS, 'SMALL_THINGS', null),
    ...collect(AFFIRMATIONS, 'AFFIRMATIONS', null),
  ];

  it('finds the tables', () => {
    // 72 inner x 3, 60 outer x 2, 12 houses x 2, 72 synastry x 3 or 4, 120 + 96, and more.
    expect(advice.length).toBeGreaterThan(800);
  });

  it('no affirmation, small thing, care line or move is written twice anywhere', () => {
    expect(repeats(advice)).toEqual([]);
  });
});

describe('a synastry move among its wrong options', () => {
  const moves = collect(SYNASTRY, 'SYNASTRY', new Set(['move'])).map((f) => f.text);
  const pool = SCENARIOS.unhelpfulPair;
  const share = (list: readonly string[], test: (t: string) => boolean): number =>
    list.filter(test).length / list.length;
  const named = (t: string): boolean => t.includes('{name}');
  // An apostrophe inside a word, or after `{name}`, is not a quotation mark.
  const quoted = (t: string): boolean => /'/.test(t.replace(/(\b\w+|\})'\w*/g, ''));
  const mean = (list: readonly string[]): number =>
    list.reduce((n, t) => n + t.length, 0) / list.length;

  it('is not marked by naming the person', () => {
    expect(moves).toHaveLength(72);
    expect(Math.abs(share(pool, named) - share(moves, named))).toBeLessThan(0.1);
  });

  it('nor by quoting speech, nor by its length', () => {
    expect(Math.abs(share(pool, quoted) - share(moves, quoted))).toBeLessThan(0.1);
    expect(Math.abs(mean(pool) - mean(moves))).toBeLessThan(8);
  });

  it('and no wrong option is a move', () => {
    const all = new Set(moves.map((m) => m.replace(/\.$/, '')));
    expect(pool.filter((p) => all.has(p))).toEqual([]);
  });
});
