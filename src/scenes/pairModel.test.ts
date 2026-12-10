import { describe, expect, it } from 'vitest';
import { chartFromLongitudes, synastry } from '../astro';
import { fixturePeople } from '../sim/fixtures';
import type { PersonChart } from '../sim/types';
import {
  DOT_STEPS,
  leftOut,
  missingTimeLine,
  pairAspects,
  pairHeading,
  pairRows,
  readingFor,
  rowForBody,
  STYLE_LINE,
  weightDots,
} from './pairModel';

const [juniper, sol] = fixturePeople() as [PersonChart, PersonChart];

/** A date and no hour: no rising sign, and (given `moon: false`) a Moon between signs. */
function noTime(base: PersonChart, moon = true): PersonChart {
  const lons: Record<string, number> = {};
  for (const pl of Object.values(base.chart.placements)) {
    if (pl.body === 'asc' || pl.body === 'mc') continue;
    if (pl.body === 'moon' && !moon) continue;
    lons[pl.body] = pl.lon;
  }
  return { ...base, chart: chartFromLongitudes(lons, { timeKnown: false }) };
}

describe('pairRows', () => {
  it('is the synastry list: at most five, heaviest first', () => {
    const rows = pairRows(juniper, sol);
    const list = synastry(juniper.chart, sol.chart);
    expect(rows).toHaveLength(5);
    expect(rows.map((r) => r.aspect)).toEqual(list);
    const weights = rows.map((r) => r.aspect.weight);
    expect([...weights].sort((a, b) => b - a)).toEqual(weights);
    expect(new Set(rows.map((r) => r.id)).size).toBe(5);
  });

  it('words a row with the player first, whichever body is whose', () => {
    const rows = pairRows(juniper, sol);
    for (const r of rows) {
      expect(r.text).toMatch(
        /^Your [A-Z][a-z ]+ (is conjunct|sextiles|squares|trines|opposes) Sol's [A-Z][a-z ]+$/,
      );
      expect(r.orb).toBe(r.aspect.orb.toFixed(1));
      expect(r.tone).toBe(r.aspect.tone);
      expect(r.text).not.toContain('(');
    }
    // Juniper's Venus is at 65, Sol's Moon at 5: an exact sextile.
    const venusMoon = rows.find((r) => r.id === 'aspect.venus-moon');
    expect(venusMoon).toMatchObject({ text: "Your Venus sextiles Sol's Moon", orb: '0.0' });

    // The other way round, the same two bodies read the other way round.
    const back = pairRows({ ...sol, id: 0 }, { ...juniper, id: 1 });
    const moonVenus = back.find((r) => r.id === 'aspect.moon-venus');
    expect(moonVenus?.text).toBe("Your Moon sextiles Juniper's Venus");
    expect(back.some((r) => r.id === 'aspect.venus-moon')).toBe(false);
  });

  it('turns a weight into one to three dots', () => {
    expect(weightDots(0)).toBe(1);
    expect(weightDots(DOT_STEPS[0] - 0.01)).toBe(1);
    expect(weightDots(DOT_STEPS[0])).toBe(2);
    expect(weightDots(DOT_STEPS[1] - 0.01)).toBe(2);
    expect(weightDots(DOT_STEPS[1])).toBe(3);
    expect(weightDots(1)).toBe(3);
    const dots = pairRows(juniper, sol).map((r) => r.dots);
    expect([...dots].sort((a, b) => b - a)).toEqual(dots);
    expect(dots.every((d) => d >= 1 && d <= 3)).toBe(true);
  });

  it('has nothing for the player with themselves', () => {
    expect(pairAspects(juniper, juniper)).toEqual([]);
    expect(pairRows(juniper, juniper)).toEqual([]);
  });
});

describe('readingFor', () => {
  it('reads each aspect as a three-part card about the two of them', () => {
    for (const row of pairRows(juniper, sol)) {
      const reading = readingFor(juniper, sol, row.aspect);
      expect(reading?.title).toMatch(/^[A-Z]+: YOUR [A-Z]+, THEIR [A-Z]+$/);
      expect(reading?.tradition.length).toBeGreaterThan(0);
      expect(reading?.affirmation.length).toBeGreaterThan(0);
      expect(reading?.smallThing.length).toBeGreaterThan(0);
      expect(`${reading?.tradition}${reading?.smallThing}`).not.toContain('{name}');
    }
  });

  it('has no card for a pair of bodies the tables do not cover', () => {
    const odd = { a: 'pluto', b: 'sun', kind: 'square', orb: 1, tone: 'hard', weight: 0 } as const;
    expect(readingFor(juniper, sol, odd)).toBeNull();
  });
});

describe('rowForBody', () => {
  it('finds the heaviest aspect a tapped glyph is part of, on the right ring', () => {
    const rows = pairRows(juniper, sol);
    const first = rows[0]!;
    expect(rowForBody(rows, first.aspect.a, 'chart')).toBe(0);
    expect(rowForBody(rows, first.aspect.b, 'other')).toBe(0);
    const mine = new Set(rows.map((r) => r.aspect.a));
    const theirs = new Set(rows.map((r) => r.aspect.b));
    expect(mine.has('jupiter')).toBe(false);
    expect(rowForBody(rows, 'jupiter', 'chart')).toBe(-1);
    for (const b of theirs) expect(rowForBody(rows, b, 'other')).toBeGreaterThanOrEqual(0);
  });
});

describe('the lines under the list', () => {
  it('always has the rule about style and behaviour', () => {
    expect(STYLE_LINE).toBe('A chart explains a style. It never excuses a behaviour.');
  });

  it('says nothing more when both charts have a birth time', () => {
    expect(leftOut(juniper)).toEqual([]);
    expect(missingTimeLine(juniper, sol)).toBe('');
  });

  it('says which aspects a missing birth time leaves out, and whose', () => {
    expect(leftOut(noTime(sol))).toEqual(['asc']);
    expect(missingTimeLine(juniper, noTime(sol))).toBe(
      "Sol's chart has no birth time, so aspects to Sol's rising sign are left out.",
    );
    expect(missingTimeLine(noTime(juniper), sol)).toBe(
      'Your chart has no birth time, so aspects to your rising sign are left out.',
    );
    expect(missingTimeLine(noTime(juniper), noTime(sol, false))).toBe(
      "Neither chart has a birth time, so aspects to your rising sign and Sol's Moon and rising sign are left out.",
    );
  });

  it('leaves those aspects out of the rows', () => {
    const rows = pairRows(juniper, noTime(sol));
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.some((r) => r.aspect.b === 'asc')).toBe(false);
  });

  it('heads the screen with both of them', () => {
    expect(pairHeading(sol)).toBe('YOU AND SOL');
  });
});
