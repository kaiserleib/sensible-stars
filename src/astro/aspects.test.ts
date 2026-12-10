import { describe, expect, it } from 'vitest';
import { ORBS } from '../content/zodiac';
import { aspectBetween, synastry, toneOf, transits } from './aspects';
import { chartFromLongitudes } from './chart';
import { skyOf } from './sky';
import { ASPECTS, PLANETS, type BodyId } from './types';

describe('aspectBetween', () => {
  it('finds each aspect at the edge of its orb and not past it', () => {
    const angle = { conjunction: 0, sextile: 60, square: 90, trine: 120, opposition: 180 };
    for (const kind of ASPECTS) {
      const orb = ORBS.natal[kind];
      const hit = aspectBetween(10, 10 + angle[kind] + orb, ORBS.natal);
      expect(hit?.kind).toBe(kind);
      expect(hit?.orb).toBeCloseTo(orb, 9);
      // Between a sextile and a square the other aspect takes over, so step out the far side.
      const out = kind === 'opposition' ? angle[kind] - orb - 0.01 : angle[kind] + orb + 0.01;
      expect(aspectBetween(10, 10 + out, ORBS.natal)?.kind).not.toBe(kind);
    }
  });

  it('works across 0 Aries and in either order', () => {
    expect(aspectBetween(356, 2, ORBS.natal)).toEqual({ kind: 'conjunction', orb: 6 });
    expect(aspectBetween(2, 356, ORBS.natal)).toEqual({ kind: 'conjunction', orb: 6 });
    expect(aspectBetween(350, 82, ORBS.natal)).toEqual({ kind: 'square', orb: 2 });
    expect(aspectBetween(0, 40, ORBS.natal)).toBeNull();
  });
});

describe('toneOf', () => {
  it('follows the aspect, and for a conjunction the planets', () => {
    expect(toneOf('trine', 'mars', 'saturn', true)).toBe('easy');
    expect(toneOf('sextile', 'mars', 'saturn', true)).toBe('easy');
    expect(toneOf('square', 'venus', 'jupiter', true)).toBe('hard');
    expect(toneOf('opposition', 'venus', 'jupiter', false)).toBe('hard');
    expect(toneOf('conjunction', 'venus', 'jupiter', true)).toBe('easy');
    expect(toneOf('conjunction', 'venus', 'mars', false)).toBe('hard');
    expect(toneOf('conjunction', 'saturn', 'moon', false)).toBe('hard');
    expect(toneOf('conjunction', 'sun', 'pluto', true)).toBe('hard');
    expect(toneOf('conjunction', 'uranus', 'sun', true)).toBe('hard');
    expect(toneOf('conjunction', 'sun', 'pluto', false)).toBe('easy');
  });
});

describe('natal aspects', () => {
  it('the Sun and Moon get two more degrees', () => {
    const c = chartFromLongitudes({ sun: 0, venus: 10, mercury: 200, jupiter: 209, moon: 67 });
    expect(c.aspects).toContainEqual({
      a: 'sun',
      b: 'venus',
      kind: 'conjunction',
      orb: 10,
      tone: 'easy',
    });
    // Mercury and Jupiter are 9 apart: past the plain 8.
    expect(c.aspects.some((a) => a.a === 'mercury' && a.b === 'jupiter')).toBe(false);
    // Sun-Moon sextile at 7: inside 5 + 2. Moon-Venus at 57 is a sextile at 3.
    expect(c.aspects.find((a) => a.a === 'sun' && a.b === 'moon')).toMatchObject({
      kind: 'sextile',
      orb: 7,
    });
    expect(chartFromLongitudes({ sun: 0, venus: 10.1 }).aspects).toHaveLength(0);
  });

  it('are sorted tightest first', () => {
    const c = chartFromLongitudes({ sun: 0, moon: 93, mars: 181, venus: 125, saturn: 270.5 });
    const orbs = c.aspects.map((a) => a.orb);
    expect(orbs.length).toBeGreaterThan(3);
    expect(orbs).toEqual([...orbs].sort((x, y) => x - y));
  });

  it('include the angles but never asc with mc, and never the node', () => {
    const c = chartFromLongitudes({ sun: 10, asc: 100, mc: 10, node: 10 });
    expect(c.aspects.map((a) => `${a.a}-${a.b}-${a.kind}`).sort()).toEqual([
      'sun-asc-square',
      'sun-mc-conjunction',
    ]);
  });
});

describe('synastry', () => {
  it('weighs by orb and by planet, heaviest first', () => {
    const a = chartFromLongitudes({ sun: 0, venus: 100, saturn: 200 });
    const b = chartFromLongitudes({ moon: 3, mars: 220, jupiter: 321 });
    const list = synastry(a, b);
    // sun-moon conjunction 3; venus-mars trine 0; saturn-jupiter trine 1; sun-jupiter 39 none;
    // sun-mars 140 none; venus-moon 97 none; venus-jupiter 139 none; saturn-moon 163 none;
    // saturn-mars 20 none.
    expect(list.map((s) => [s.a, s.b, s.kind])).toEqual([
      ['venus', 'mars', 'trine'],
      ['sun', 'moon', 'conjunction'],
      ['saturn', 'jupiter', 'trine'],
    ]);
    expect(list[0]!.weight).toBeCloseTo(0.81, 9);
    expect(list[1]!.weight).toBeCloseTo((1 - 3 / 6) * 1 * 1, 9);
    expect(list[2]!.weight).toBeCloseTo((1 - 1 / 5) * 0.7 * 0.6, 9);
    expect(list.map((s) => s.tone)).toEqual(['easy', 'easy', 'easy']);
  });

  it('the first body belongs to the first chart', () => {
    const a = chartFromLongitudes({ sun: 0, moon: 100, venus: 200 });
    const b = chartFromLongitudes({ mars: 1, mercury: 101, saturn: 201 });
    const ab = synastry(a, b);
    expect(ab.map((s) => s.a).sort()).toEqual(['moon', 'sun', 'venus']);
    expect(
      synastry(b, a)
        .map((s) => s.b)
        .sort(),
    ).toEqual(['moon', 'sun', 'venus']);
    expect(ab.find((s) => s.a === 'venus')!.tone).toBe('hard');
  });

  it('keeps the top five', () => {
    const all = { sun: 0, moon: 1, mercury: 2, venus: 3, mars: 4, jupiter: 5, saturn: 6 };
    const list = synastry(chartFromLongitudes(all), chartFromLongitudes(all));
    expect(list).toHaveLength(ORBS.synastryTop);
    expect(list[0]).toMatchObject({ kind: 'conjunction', orb: 0, weight: 1 });
    const weights = list.map((s) => s.weight);
    expect(weights).toEqual([...weights].sort((x, y) => y - x));
  });

  it('skips unknown placements, and uses the rising sign when it is known', () => {
    const a = chartFromLongitudes({ sun: 0, asc: 50 });
    const b = chartFromLongitudes({ sun: 50, moon: 0, venus: 51 });
    expect(synastry(a, b).some((s) => s.a === 'asc' && s.b === 'sun')).toBe(true);
    const noTime = chartFromLongitudes({ sun: 0, asc: 50 }, { timeKnown: false });
    expect(synastry(noTime, b).some((s) => s.a === 'asc')).toBe(false);
    // Mercury is not given in either chart: 0 Aries on both sides must not count.
    expect(synastry(a, b).some((s) => s.a === 'mercury' || s.b === 'mercury')).toBe(false);
  });

  it('fewer than three in orb: every orb widens by two, once', () => {
    const a = chartFromLongitudes({ sun: 0, moon: 100 });
    const b = chartFromLongitudes({ sun: 7, moon: 40 });
    // In orb: moon-moon sextile 0, moon-sun square 3. Widening adds sun-sun conjunction 7.
    const list = synastry(a, b);
    expect(list.map((s) => [s.a, s.b, s.kind, s.orb])).toEqual([
      ['moon', 'moon', 'sextile', 0],
      ['moon', 'sun', 'square', 3],
      ['sun', 'sun', 'conjunction', 7],
    ]);
    expect(list[1]!.weight).toBeCloseTo(1 - 3 / (5 + 2), 9);
    expect(list[2]!.weight).toBeCloseTo(1 - 7 / (6 + 2), 9);
  });

  it('three in orb: nothing widens', () => {
    const a = chartFromLongitudes({ sun: 0, moon: 100, venus: 200 });
    const b = chartFromLongitudes({ sun: 7, moon: 101, venus: 201, mars: 50 });
    // sun-moon 101 none; sun-venus 159 none; sun-mars 50 none; moon-sun 93 square 3;
    // moon-moon conjunction 1; moon-venus 101 none; moon-mars 50 none; venus-sun 167 none;
    // venus-moon 99 none; venus-venus conjunction 1; venus-mars 150 none.
    const list = synastry(a, b);
    expect(list).toHaveLength(3);
    expect(list.some((s) => s.a === 'sun' && s.b === 'sun')).toBe(false);
    expect(list[0]!.weight).toBeCloseTo(1 - 1 / 6, 9);
  });

  it('still fewer than two: the closest two whatever their orb, at weight 0', () => {
    const lonely = chartFromLongitudes({ sun: 0 });
    const list = synastry(lonely, chartFromLongitudes({ sun: 20, moon: 80 }));
    expect(list.map((s) => [s.a, s.b, s.kind, s.orb, s.weight])).toEqual([
      ['sun', 'moon', 'square', 10, 0],
      ['sun', 'sun', 'conjunction', 20, 0],
    ]);
    // One in the widened orb keeps its weight and comes first; one more fills the pair.
    const mixed = synastry(lonely, chartFromLongitudes({ sun: 7, moon: 80, venus: 30 }));
    expect(mixed.map((s) => [s.b, s.kind, s.orb])).toEqual([
      ['sun', 'conjunction', 7],
      ['moon', 'square', 10],
    ]);
    expect(mixed[0]!.weight).toBeCloseTo(1 / 8, 9);
    expect(mixed[1]!.weight).toBe(0);
  });

  it('nothing known on one side: nothing to say', () => {
    expect(synastry(chartFromLongitudes({}), chartFromLongitudes({ sun: 1 }))).toEqual([]);
  });
});

describe('transits', () => {
  const far: Partial<Record<BodyId, number>> = {};
  // Parked where they aspect nothing in the natal chart below.
  for (const p of PLANETS) far[p] = 45;
  const natal = chartFromLongitudes({ sun: 0, moon: 20, mars: 250, asc: 305 });
  const sky = (lons: Partial<Record<BodyId, number>>) =>
    skyOf(chartFromLongitudes({ ...far, ...lons }, { timeKnown: false }));

  it('a quiet sky is empty', () => {
    expect(transits(sky({}), natal)).toEqual([]);
  });

  it('weighs by orb and planet, heaviest first, within three degrees', () => {
    const list = transits(sky({ sun: 91, saturn: 250, venus: 143, mars: 23.01 }), natal);
    // sun square natal sun, orb 1; saturn conjunct natal mars, orb 0; venus trine the moon,
    // orb 3 (the edge: weight 0); mars is 3.01 from the moon: out.
    expect(list.map((t) => [t.planet, t.natal, t.kind, t.tone])).toEqual([
      ['sun', 'sun', 'square', 'hard'],
      ['saturn', 'mars', 'conjunction', 'hard'],
      ['venus', 'moon', 'trine', 'easy'],
    ]);
    expect(list[0]!.weight).toBeCloseTo((1 - 1 / 3) * 1, 9);
    expect(list[1]!.weight).toBeCloseTo(0.6, 9);
    expect(list[2]!.weight).toBeCloseTo(0, 9);
  });

  it('only the six faster sky planets, and only the six natal bodies', () => {
    expect(transits(sky({ moon: 0, uranus: 0, neptune: 0, pluto: 0 }), natal)).toEqual([]);
    const slow = chartFromLongitudes({ jupiter: 0, saturn: 0, mc: 0, node: 0 });
    expect(transits(sky({ sun: 0 }), slow)).toEqual([]);
  });

  it('the rising sign counts only with a birth time', () => {
    expect(transits(sky({ mercury: 125 }), natal)[0]).toMatchObject({
      planet: 'mercury',
      natal: 'asc',
      kind: 'opposition',
    });
    const noTime = chartFromLongitudes({ sun: 0, asc: 305 }, { timeKnown: false });
    expect(transits(sky({ mercury: 125 }), noTime).some((t) => t.natal === 'asc')).toBe(false);
  });
});
