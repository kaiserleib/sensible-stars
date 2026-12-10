import { describe, expect, it } from 'vitest';
import { SRS } from '../../content/srs';
import { createRng } from '../../engine/rng';
import type { Memory } from '../../sim/types';
import {
  type Asked,
  type DrawOptions,
  applyGrade,
  applyTeach,
  averageStrength,
  clearQueue,
  createAsked,
  createQueue,
  drawItem,
  dueItems,
  dueRequeue,
  histogram,
  isDue,
  isNew,
  memOf,
  noteAsked,
  requeue,
  weightOf,
} from './index';

const TODAY = 100;
const ITEM = 'sun.aries';
const DRAWS = 20000;

function memoryWith(s: number, due: number, item = ITEM): Memory {
  const m: Memory = {};
  if (s > 0) m[item] = { s, due, seen: 1, wrong: 0 };
  return m;
}

/** How often each item of `pool` comes out of `DRAWS` draws. */
function tally(
  m: Memory,
  pool: readonly string[],
  asked: Asked,
  opts?: DrawOptions,
  seed = 'tally',
): Record<string, number> {
  const rng = createRng(seed);
  const out: Record<string, number> = {};
  for (const it of pool) out[it] = 0;
  for (let i = 0; i < DRAWS; i++) {
    const it = drawItem(m, pool, asked, TODAY, rng, opts);
    out[it!]!++;
  }
  return out;
}

/** Each count is within 10% of its share of the weights. */
function expectShares(counts: Record<string, number>, weights: Record<string, number>): void {
  const total = Object.values(weights).reduce((a, b) => a + b, 0);
  for (const [item, w] of Object.entries(weights)) {
    const want = (DRAWS * w) / total;
    expect(Math.abs(counts[item]! - want), `${item}: ${counts[item]} vs ${want}`).toBeLessThan(
      want * 0.1,
    );
  }
}

describe('memOf, isNew', () => {
  it('a missing item reads as new and is not added', () => {
    const m: Memory = {};
    expect(memOf(m, ITEM)).toEqual({ s: 0, due: 0, seen: 0, wrong: 0 });
    expect(Object.keys(m)).toEqual([]);
    expect(isNew(m, ITEM)).toBe(true);
    expect(isDue(m, ITEM, TODAY)).toBe(false);
  });

  it('returns a copy', () => {
    const m = memoryWith(3, TODAY);
    memOf(m, ITEM).s = 5;
    expect(m[ITEM]!.s).toBe(3);
    expect(isNew(m, ITEM)).toBe(false);
  });
});

describe('applyTeach', () => {
  it('new becomes seen, due today, without counting as an answer', () => {
    const m: Memory = {};
    expect(applyTeach(m, ITEM, TODAY)).toEqual({ item: ITEM, from: 0, to: 1 });
    expect(m[ITEM]).toEqual({ s: 1, due: TODAY, seen: 0, wrong: 0 });
    expect(isDue(m, ITEM, TODAY)).toBe(true);
  });

  it('changes nothing and returns null at every strength from 1 up', () => {
    for (let s = 1; s <= SRS.maxStrength; s++) {
      const m = memoryWith(s, TODAY + 9);
      const before = { ...m[ITEM]! };
      expect(applyTeach(m, ITEM, TODAY)).toBeNull();
      expect(m[ITEM]).toEqual(before);
    }
  });
});

describe('applyGrade: right', () => {
  it('goes up one step at every strength, due by the strength reached', () => {
    for (let s = 0; s < SRS.maxStrength; s++) {
      const m = memoryWith(s, TODAY);
      expect(applyGrade(m, ITEM, true, TODAY)).toEqual({ item: ITEM, from: s, to: s + 1 });
      expect(m[ITEM]!.s).toBe(s + 1);
      expect(m[ITEM]!.due).toBe(TODAY + SRS.intervalDays[s + 1]!);
      expect(m[ITEM]!.wrong).toBe(0);
    }
  });

  it('the intervals are the design’s: 0, 0, 1, 3, 7, 21 days', () => {
    expect(SRS.intervalDays).toEqual([0, 0, 1, 3, 7, 21]);
    const m: Memory = {};
    const gaps: number[] = [];
    let day = TODAY;
    for (let s = 0; s < SRS.maxStrength; s++) {
      applyGrade(m, ITEM, true, day);
      gaps.push(m[ITEM]!.due - day);
      day = m[ITEM]!.due;
    }
    expect(gaps).toEqual([0, 1, 3, 7, 21]);
    expect(m[ITEM]!.s).toBe(SRS.maxStrength);
    expect(m[ITEM]!.seen).toBe(SRS.maxStrength);
  });

  it('holds at the top and starts the long interval again', () => {
    const m = memoryWith(SRS.maxStrength, TODAY);
    expect(applyGrade(m, ITEM, true, TODAY)).toEqual({
      item: ITEM,
      from: SRS.maxStrength,
      to: SRS.maxStrength,
    });
    expect(m[ITEM]!.due).toBe(TODAY + SRS.intervalDays[SRS.maxStrength]!);
  });
});

describe('applyGrade: wrong', () => {
  it('drops to 1 and is due today from every strength', () => {
    for (let s = 0; s <= SRS.maxStrength; s++) {
      const m = memoryWith(s, TODAY + 30);
      expect(applyGrade(m, ITEM, false, TODAY)).toEqual({ item: ITEM, from: s, to: 1 });
      expect(m[ITEM]).toMatchObject({ s: 1, due: TODAY, wrong: 1 });
      expect(isDue(m, ITEM, TODAY)).toBe(true);
    }
  });

  it('counts answers and misses', () => {
    const m: Memory = {};
    applyGrade(m, ITEM, false, TODAY);
    applyGrade(m, ITEM, true, TODAY);
    applyGrade(m, ITEM, false, TODAY);
    expect(m[ITEM]).toEqual({ s: 1, due: TODAY, seen: 3, wrong: 2 });
  });

  it('touches no other item', () => {
    const m = memoryWith(4, TODAY + 2, 'moon.leo');
    applyGrade(m, ITEM, false, TODAY);
    expect(m['moon.leo']).toEqual({ s: 4, due: TODAY + 2, seen: 1, wrong: 0 });
  });
});

describe('isDue, dueItems', () => {
  it('seen and due today or earlier; never a new item', () => {
    const m = memoryWith(2, TODAY);
    expect(isDue(m, ITEM, TODAY - 1)).toBe(false);
    expect(isDue(m, ITEM, TODAY)).toBe(true);
    expect(isDue(m, ITEM, TODAY + 5)).toBe(true);
    expect(isDue(m, 'never.seen', TODAY)).toBe(false);
    m.zero = { s: 0, due: 0, seen: 0, wrong: 0 };
    expect(isDue(m, 'zero', TODAY)).toBe(false);
  });

  it('dueItems keeps the order of the list it was given', () => {
    const m: Memory = {
      a: { s: 2, due: TODAY + 1, seen: 1, wrong: 0 },
      b: { s: 3, due: TODAY, seen: 1, wrong: 0 },
      c: { s: 1, due: TODAY - 4, seen: 1, wrong: 1 },
    };
    expect(dueItems(m, ['c', 'x', 'a', 'b'], TODAY)).toEqual(['c', 'b']);
    expect(dueItems(m, [], TODAY)).toEqual([]);
  });
});

describe('histogram, averageStrength', () => {
  const m: Memory = {
    a: { s: 1, due: 0, seen: 1, wrong: 0 },
    b: { s: 5, due: 0, seen: 1, wrong: 0 },
    c: { s: 5, due: 0, seen: 1, wrong: 0 },
  };

  it('counts items at each strength, missing ones as new', () => {
    expect(histogram(m, ['a', 'b', 'c', 'x', 'y'])).toEqual([2, 1, 0, 0, 0, 2]);
    expect(histogram(m, [])).toEqual([0, 0, 0, 0, 0, 0]);
    expect(histogram(m, ['a'])).toHaveLength(SRS.maxStrength + 1);
  });

  it('a strength out of range in a damaged save lands in the nearest bucket', () => {
    const bad: Memory = { a: { s: 9, due: 0, seen: 0, wrong: 0 } };
    expect(histogram(bad, ['a'])).toEqual([0, 0, 0, 0, 0, 1]);
  });

  it('averages over the list, 0 for an empty one', () => {
    expect(averageStrength(m, ['a', 'b', 'c', 'x'])).toBe(11 / 4);
    expect(averageStrength(m, [])).toBe(0);
  });
});

describe('weightOf', () => {
  const asked = createAsked();

  it('new, seen, due, not due', () => {
    expect(weightOf({}, ITEM, asked, TODAY)).toBe(SRS.weightNew);
    expect(weightOf(memoryWith(1, TODAY), ITEM, asked, TODAY)).toBe(SRS.weightSeen);
    expect(weightOf(memoryWith(2, TODAY), ITEM, asked, TODAY)).toBe(SRS.weightDue);
    expect(weightOf(memoryWith(4, TODAY - 3), ITEM, asked, TODAY)).toBe(SRS.weightDue);
    expect(weightOf(memoryWith(2, TODAY + 1), ITEM, asked, TODAY)).toBe(SRS.weightNotDue);
  });

  it('a seen item answered right in this reading is only due', () => {
    const a = createAsked();
    noteAsked(a, ITEM, true);
    expect(weightOf(memoryWith(1, TODAY), ITEM, a, TODAY)).toBe(SRS.weightDue * SRS.repeatFactor);
  });

  it('a seen item asked and missed in this reading keeps the seen weight', () => {
    const a = createAsked();
    noteAsked(a, ITEM, false);
    expect(weightOf(memoryWith(1, TODAY), ITEM, a, TODAY)).toBe(SRS.weightSeen * SRS.repeatFactor);
  });

  it('help multiplies from helpMinStrength up, and nothing below', () => {
    for (let s = 0; s <= SRS.maxStrength; s++) {
      const m = memoryWith(s, TODAY + 1);
      const plain = weightOf(m, ITEM, asked, TODAY);
      const factor = s >= SRS.helpMinStrength ? SRS.helpFactor : 1;
      expect(weightOf(m, ITEM, asked, TODAY, true)).toBe(plain * factor);
    }
  });
});

describe('drawItem', () => {
  const m: Memory = {
    seen: { s: 1, due: TODAY, seen: 0, wrong: 0 },
    due: { s: 3, due: TODAY - 1, seen: 3, wrong: 0 },
    notDue: { s: 4, due: TODAY + 5, seen: 4, wrong: 0 },
  };
  const pool = ['new', 'seen', 'due', 'notDue'];

  it('null for an empty pool, spending no rng value', () => {
    const rng = createRng('empty');
    const twin = createRng('empty');
    expect(drawItem(m, [], createAsked(), TODAY, rng)).toBeNull();
    expect(rng.next()).toBe(twin.next());
  });

  it('spends exactly one rng value per draw', () => {
    const rng = createRng('one');
    const twin = createRng('one');
    drawItem(m, pool, createAsked(), TODAY, rng);
    drawItem(m, pool, createAsked(), TODAY, rng, { exclude: 'new', help: true });
    twin.next();
    twin.next();
    expect(rng.next()).toBe(twin.next());
  });

  it('draws by the design’s weights: new 8, seen 10, due 6, not due 1', () => {
    expect([SRS.weightNew, SRS.weightSeen, SRS.weightDue, SRS.weightNotDue]).toEqual([8, 10, 6, 1]);
    // Two not-due items so that the rarest share is large enough to measure within 10%.
    const m2: Memory = { ...m, notDue2: { s: 2, due: TODAY + 1, seen: 1, wrong: 0 } };
    const counts = tally(m2, [...pool, 'notDue2'], createAsked());
    expectShares(
      { ...counts, notDue: counts.notDue! + counts.notDue2! },
      { new: 8, seen: 10, due: 6, notDue: 2 },
    );
  });

  it('an item already asked in this reading is drawn at repeatFactor', () => {
    const asked = createAsked();
    noteAsked(asked, 'new', false);
    noteAsked(asked, 'new', false);
    const counts = tally({}, ['new', 'other'], asked);
    expectShares(counts, { new: SRS.weightNew * SRS.repeatFactor, other: SRS.weightNew });
  });

  it('a seen item answered right in this reading falls from seen to due', () => {
    const asked = createAsked();
    noteAsked(asked, 'seen', true);
    const counts = tally(m, ['seen', 'due'], asked);
    expectShares(counts, { seen: SRS.weightDue * SRS.repeatFactor, due: SRS.weightDue });
  });

  it('help favours what the player knows', () => {
    const counts = tally(m, pool, createAsked(), { help: true });
    expectShares(
      { new: counts.new!, seen: counts.seen!, strong: counts.due! + counts.notDue! },
      {
        new: SRS.weightNew,
        seen: SRS.weightSeen,
        strong: (SRS.weightDue + SRS.weightNotDue) * SRS.helpFactor,
      },
    );
    expect(counts.notDue!).toBeGreaterThan(tally(m, pool, createAsked()).notDue! * 2);
  });

  it('never draws the excluded item while another is left', () => {
    const counts = tally(m, pool, createAsked(), { exclude: 'seen' });
    expect(counts.seen).toBe(0);
    expectShares(counts, { new: 8, due: 6 });
  });

  it('draws the excluded item when it is the only one', () => {
    const rng = createRng('only');
    expect(drawItem(m, ['seen'], createAsked(), TODAY, rng, { exclude: 'seen' })).toBe('seen');
    expect(drawItem(m, ['seen', 'seen'], createAsked(), TODAY, rng, { exclude: 'seen' })).toBe(
      'seen',
    );
  });

  it('an exclude that is not in the pool changes nothing', () => {
    const a = createRng('same');
    const b = createRng('same');
    for (let i = 0; i < 200; i++) {
      expect(drawItem(m, pool, createAsked(), TODAY, a, { exclude: 'elsewhere' })).toBe(
        drawItem(m, pool, createAsked(), TODAY, b),
      );
    }
  });

  it('only ever returns an item of the pool', () => {
    const rng = createRng('members');
    for (let i = 0; i < 2000; i++) {
      expect(pool).toContain(drawItem(m, pool, createAsked(), TODAY, rng));
    }
  });

  it('is the same sequence for the same seed, and another for another', () => {
    const run = (seed: string): string[] => {
      const rng = createRng(seed);
      const mem: Memory = {};
      const asked = createAsked();
      const out: string[] = [];
      let last: string | undefined;
      for (let i = 0; i < 60; i++) {
        const it = drawItem(mem, pool, asked, TODAY, rng, { exclude: last })!;
        const right = rng.chance(0.7);
        applyGrade(mem, it, right, TODAY);
        noteAsked(asked, it, right);
        out.push(it);
        last = it;
      }
      return out;
    };
    expect(run('seed-a')).toEqual(run('seed-a'));
    expect(run('seed-a')).not.toEqual(run('seed-b'));
  });
});

describe('createAsked, noteAsked', () => {
  it('counts every ask and remembers a right answer', () => {
    const a = createAsked();
    expect(a.counts.size).toBe(0);
    expect(a.right.size).toBe(0);
    noteAsked(a, 'x', false);
    expect(a.counts.get('x')).toBe(1);
    expect(a.right.has('x')).toBe(false);
    noteAsked(a, 'x', true);
    noteAsked(a, 'x', false);
    expect(a.counts.get('x')).toBe(3);
    expect(a.right.has('x')).toBe(true);
    expect(a.counts.has('y')).toBe(false);
  });
});

describe('the requeue queue', () => {
  it('a miss comes back requeueMin to requeueMax cards later, and every gap happens', () => {
    const rng = createRng('gaps');
    const seen = new Set<number>();
    for (let i = 0; i < 500; i++) {
      const q = createQueue();
      requeue(q, ITEM, 10, rng);
      let card = 10;
      while (dueRequeue(q, card) === null) card++;
      seen.add(card - 10);
      expect(card - 10).toBeGreaterThanOrEqual(SRS.requeueMin);
      expect(card - 10).toBeLessThanOrEqual(SRS.requeueMax);
    }
    expect(seen.size).toBe(SRS.requeueMax - SRS.requeueMin + 1);
  });

  it('an item already queued is not queued twice, keeps its slot and spends no rng value', () => {
    const rng = createRng('dup');
    const twin = createRng('dup');
    const q = createQueue();
    requeue(q, ITEM, 0, rng);
    twin.int(SRS.requeueMin, SRS.requeueMax);
    const at = q.entries[0]!.at;
    requeue(q, ITEM, 50, rng);
    expect(q.entries).toEqual([{ item: ITEM, at }]);
    expect(rng.next()).toBe(twin.next());
    expect(dueRequeue(q, 99)).toBe(ITEM);
    expect(dueRequeue(q, 99)).toBeNull();
  });

  it('can be queued again once it has come back', () => {
    const rng = createRng('again');
    const q = createQueue();
    requeue(q, ITEM, 0, rng);
    expect(dueRequeue(q, SRS.requeueMax)).toBe(ITEM);
    requeue(q, ITEM, 8, rng);
    expect(q.entries).toHaveLength(1);
    expect(q.entries[0]!.at).toBeGreaterThanOrEqual(8 + SRS.requeueMin);
  });

  it('gives back the longest-queued of those that have come due, one at a time', () => {
    const q = createQueue();
    q.entries.push({ item: 'late', at: 9 }, { item: 'first', at: 6 }, { item: 'second', at: 4 });
    expect(dueRequeue(q, 3)).toBeNull();
    expect(dueRequeue(q, 6)).toBe('first');
    expect(dueRequeue(q, 6)).toBe('second');
    expect(dueRequeue(q, 6)).toBeNull();
    expect(dueRequeue(q, 9)).toBe('late');
    expect(q.entries).toEqual([]);
  });

  it('null from an empty queue; clearQueue empties it', () => {
    const q = createQueue();
    expect(dueRequeue(q, 1000)).toBeNull();
    const rng = createRng('clear');
    requeue(q, 'a', 0, rng);
    requeue(q, 'b', 0, rng);
    clearQueue(q);
    expect(q.entries).toEqual([]);
    expect(dueRequeue(q, 1000)).toBeNull();
  });

  it('is the same for the same seed', () => {
    const run = (seed: string): number[] => {
      const rng = createRng(seed);
      const q = createQueue();
      for (let i = 0; i < 30; i++) requeue(q, `item${i}`, i, rng);
      return q.entries.map((e) => e.at);
    };
    expect(run('q')).toEqual(run('q'));
  });
});
