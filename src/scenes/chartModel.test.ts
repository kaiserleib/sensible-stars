import { describe, expect, it } from 'vitest';
import { chartFromLongitudes } from '../astro';
import { BODIES } from '../astro/types';
import { INNER } from '../content/readings/inner';
import { personItems } from '../game/quiz';
import { STRENGTH_TINTS } from '../gfx/palette';
import { fill } from '../gfx/wrap';
import { fixturePeople } from '../sim/fixtures';
import type { Memory, PersonChart } from '../sim/types';
import {
  aspectRows,
  balanceLine,
  bodyTints,
  cardGlyph,
  chartHeading,
  focusBodies,
  NEEDS_TIME,
  placementRows,
  readingFor,
  sameSelection,
  stepRow,
  summaryRows,
} from './chartModel';

const [juniper, sol] = fixturePeople() as [PersonChart, PersonChart];

/** Someone with a date and no hour: no rising sign, no Midheaven, and a Moon between signs. */
function noTime(id = 2): PersonChart {
  const chart = chartFromLongitudes(
    {
      sun: 340,
      mercury: 350,
      venus: 310,
      mars: 100,
      jupiter: 20,
      saturn: 280,
      uranus: 140,
      neptune: 215,
      pluto: 158,
      node: 160,
    },
    { timeKnown: false },
  );
  return { id, name: 'Wren', kind: 'family', slot: 2, chart };
}

const mem = (s: number) => ({ s, due: 0, seen: 1, wrong: 0 });

describe('placementRows', () => {
  it('lists every body once, in the wheel order, each with where it sits', () => {
    const rows = placementRows(juniper, {});
    expect(rows.map((r) => r.id)).toEqual(BODIES.map((b) => `body.${b}`));
    expect(rows[0]).toMatchObject({
      glyph: 'gp_sun',
      title: 'Sun',
      line: 'Cancer 5 deg, 11th house',
      card: true,
    });
    expect(rows[6]?.line).toBe('Scorpio 5 deg R, 3rd house');
    expect(rows.every((r) => r.sel?.kind === 'body')).toBe(true);
  });

  it('puts placements that need a birth time last, and they cannot be picked', () => {
    const rows = placementRows(noTime(), {});
    expect(rows).toHaveLength(BODIES.length);
    expect(rows.slice(-3).map((r) => r.id)).toEqual(['body.moon', 'body.asc', 'body.mc']);
    for (const r of rows.slice(-3)) {
      expect(r).toMatchObject({ sel: null, line: NEEDS_TIME, card: false });
    }
    expect(rows.slice(0, -3).every((r) => r.sel !== null && !r.line.includes('house'))).toBe(true);
  });

  it("gives cards only to another person's inner bodies", () => {
    const rows = placementRows(sol, {});
    const withCards = rows.filter((r) => r.card).map((r) => r.id);
    expect(withCards).toEqual([
      'body.sun',
      'body.moon',
      'body.mercury',
      'body.venus',
      'body.mars',
      'body.asc',
    ]);
    // The others are still listed, and can still be focused on the wheel.
    expect(rows.find((r) => r.id === 'body.saturn')).toMatchObject({
      line: 'Capricorn 10 deg, 6th house',
      card: false,
    });
    expect(rows.every((r) => r.sel !== null)).toBe(true);
  });
});

describe('bodyTints', () => {
  it('is the palest tint for a chart nobody has studied', () => {
    const tints = bodyTints(juniper, {});
    for (const b of BODIES) expect(tints[b]).toBe(STRENGTH_TINTS[0]);
  });

  it("follows the average strength of each body's items", () => {
    const memory: Memory = {};
    // The Moon's four items (sign, means, do, house): 5, 5, 4, 2 -> 4.
    memory['c.0.sign.moon'] = mem(5);
    memory['c.0.means.moon'] = mem(5);
    memory['c.0.do.moon'] = mem(4);
    memory['c.0.house.moon'] = mem(2);
    // The Sun's three (sign, means, house): 5, 5, 5.
    memory['c.0.sign.sun'] = mem(5);
    memory['c.0.means.sun'] = mem(5);
    memory['c.0.house.sun'] = mem(5);
    // An aspect's item belongs to no one body.
    memory['c.0.aspect.sun-mercury'] = mem(5);
    // Someone else's Moon is someone else's.
    memory['c.1.sign.moon'] = mem(5);
    const tints = bodyTints(juniper, memory);
    expect(tints.moon).toBe(STRENGTH_TINTS[4]);
    expect(tints.sun).toBe(STRENGTH_TINTS[5]);
    expect(tints.mars).toBe(STRENGTH_TINTS[0]);
    const rows = placementRows(juniper, memory);
    expect(rows.find((r) => r.id === 'body.moon')?.tint).toBe(STRENGTH_TINTS[4]);
  });

  it('gives a body with no items the average of the whole chart', () => {
    const memory: Memory = {};
    for (const it of personItems(juniper)) memory[it] = mem(3);
    const tints = bodyTints(juniper, memory);
    expect(tints.mc).toBe(STRENGTH_TINTS[3]);
    expect(tints.node).toBe(STRENGTH_TINTS[3]);
    expect(tints.sun).toBe(STRENGTH_TINTS[3]);
  });
});

describe('summaryRows and balanceLine', () => {
  it('counts the ten planets by element, in ASCII', () => {
    const line = balanceLine(juniper);
    expect(line).toMatch(/^Fire \d+, Earth \d+, Air \d+, Water \d+$/);
    const total = [...line.matchAll(/\d+/g)].reduce((n, m) => n + Number(m[0]), 0);
    expect(total).toBe(10);
    const el = juniper.chart.elements;
    expect(line).toBe(`Fire ${el.fire}, Earth ${el.earth}, Air ${el.air}, Water ${el.water}`);
  });

  it('for the player: the element, the ruler, and each house with a planet in it', () => {
    const rows = summaryRows(juniper);
    expect(rows[0]).toMatchObject({ id: 'element', line: balanceLine(juniper), card: true });
    expect(rows[0]?.title).toBe(`Mostly ${juniper.chart.dominant}`);
    expect(rows[1]).toMatchObject({ id: 'ruler', title: 'Chart ruler' });
    expect(rows[1]?.line).toBe('Mercury, for Virgo rising');
    const houses = rows.slice(2);
    const occupied = new Set(
      Object.values(juniper.chart.placements)
        .filter((pl) => pl.body !== 'asc' && pl.body !== 'mc' && pl.body !== 'node')
        .map((pl) => pl.house),
    );
    expect(houses.map((r) => r.id)).toEqual(
      [...occupied].sort((a, b) => a - b).map((h) => `house.${h}`),
    );
    expect(rows.find((r) => r.id === 'house.11')?.line).toBe('Sun, Mercury');
  });

  it('for anyone else, and without a birth time: the element only', () => {
    expect(summaryRows(sol).map((r) => r.id)).toEqual(['element']);
    expect(summaryRows(noTime(0)).map((r) => r.id)).toEqual(['element']);
  });
});

describe('aspectRows', () => {
  it('lists the natal aspects tightest first, with their tone', () => {
    const rows = aspectRows(juniper);
    expect(rows).toHaveLength(juniper.chart.aspects.length);
    const orbs = rows.map((r) => (r.sel?.kind === 'aspect' ? r.sel.aspect.orb : -1));
    expect([...orbs].sort((a, b) => a - b)).toEqual(orbs);
    const first = juniper.chart.aspects[0]!;
    expect(rows[0]).toMatchObject({
      id: `aspect.${first.a}-${first.b}`,
      tone: first.tone,
      card: true,
    });
    expect(rows[0]?.title).toMatch(/^[A-Z][a-z ]+ (conjunction|sextile|square|trine|opposition) /);
    expect(rows[0]?.title).toMatch(/\(\d+\.\d\)$/);
    expect(new Set(rows.map((r) => r.id)).size).toBe(rows.length);
  });

  it("lists another person's aspects without cards", () => {
    const rows = aspectRows(sol);
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((r) => !r.card && r.sel?.kind === 'aspect')).toBe(true);
  });
});

describe('readingFor', () => {
  it('reads the player a body, a house, an aspect, the element and the ruler', () => {
    const moon = readingFor(juniper, { kind: 'body', body: 'moon' });
    expect(moon?.title).toBe('YOUR MOON IN CAPRICORN');
    expect(moon?.tradition).toMatch(/\bYou\b/);
    expect(readingFor(juniper, { kind: 'body', body: 'saturn' })?.title).toBe(
      'YOUR SATURN IN SCORPIO',
    );
    expect(readingFor(juniper, { kind: 'body', body: 'mc' })?.title).toBe(
      'YOUR MIDHEAVEN IN GEMINI',
    );
    expect(readingFor(juniper, { kind: 'house', house: 11 })?.title).toBe('YOUR 11TH HOUSE');
    // A house with nothing in it has nothing to say.
    expect(readingFor(juniper, { kind: 'house', house: 12 })).toBeNull();
    const aspect = juniper.chart.aspects[0]!;
    expect(readingFor(juniper, { kind: 'aspect', aspect })?.tradition).toMatch(/^Your /);
    expect(readingFor(juniper, { kind: 'element' })?.title).toMatch(/^MOSTLY /);
    expect(readingFor(juniper, { kind: 'ruler' })?.title).toBe('YOUR CHART RULER');
  });

  it('reads someone else by name, with the care as the small thing', () => {
    for (const body of ['sun', 'moon', 'asc', 'mercury', 'venus', 'mars'] as const) {
      const self = readingFor({ ...sol, id: 0 }, { kind: 'body', body });
      const other = readingFor(sol, { kind: 'body', body });
      expect(other?.title).toBe(`SOL'S ${self?.title.replace(/^YOUR (.+) IN .+$/, '$1')}`);
      // The words written about a person by name, and something for the reader to do.
      const text = INNER[body][sol.chart.placements[body].sign];
      expect(other?.tradition).toBe(fill(text.traditionOther, { name: 'Sol' }));
      expect(other?.smallThing).toBe(fill(text.care, { name: 'Sol' }));
      expect(other?.tradition).toContain('Sol');
      expect(other?.tradition).not.toBe(self?.tradition);
      expect(other?.title).not.toMatch(/\bYOUR?\b/);
    }
    const element = readingFor(sol, { kind: 'element' });
    expect(element?.title).toMatch(/^SOL: MOSTLY /);
    expect(element?.tradition).toContain("Sol's");
    expect(element?.tradition).not.toMatch(/\b(you|your)\b/i);
  });

  it('has no card where the words would call someone else "you"', () => {
    for (const body of ['jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'mc', 'node'] as const) {
      expect(readingFor(sol, { kind: 'body', body })).toBeNull();
    }
    expect(readingFor(sol, { kind: 'house', house: sol.chart.placements.sun.house })).toBeNull();
    expect(readingFor(sol, { kind: 'aspect', aspect: sol.chart.aspects[0]! })).toBeNull();
    expect(readingFor(sol, { kind: 'ruler' })).toBeNull();
  });

  it('has no card for a placement that needs a birth time', () => {
    const wren = noTime(0);
    expect(readingFor(wren, { kind: 'body', body: 'moon' })).toBeNull();
    expect(readingFor(wren, { kind: 'body', body: 'asc' })).toBeNull();
    expect(readingFor(wren, { kind: 'ruler' })).toBeNull();
    expect(readingFor(wren, { kind: 'body', body: 'sun' })?.title).toBe('YOUR SUN IN PISCES');
  });
});

describe('focus, glyphs and stepping', () => {
  it('lights the glyphs a selection is about', () => {
    expect(focusBodies(juniper, { kind: 'body', body: 'venus' })).toEqual(['venus']);
    const aspect = juniper.chart.aspects[0]!;
    expect(focusBodies(juniper, { kind: 'aspect', aspect })).toEqual([aspect.a, aspect.b]);
    expect(focusBodies(juniper, { kind: 'house', house: 11 })).toEqual(['sun', 'mercury']);
    expect(focusBodies(juniper, { kind: 'ruler' })).toEqual(['mercury', 'asc']);
    const lit = focusBodies(juniper, { kind: 'element' });
    expect(lit).toHaveLength(juniper.chart.elements[juniper.chart.dominant]);
  });

  it('heads a card with the glyph it is about', () => {
    expect(cardGlyph(juniper, { kind: 'body', body: 'moon' })).toBe('gp_moon');
    expect(cardGlyph(juniper, { kind: 'ruler' })).toBe('gp_mercury');
    expect(cardGlyph(juniper, { kind: 'element' })).toBeNull();
    const aspect = juniper.chart.aspects[0]!;
    expect(cardGlyph(juniper, { kind: 'aspect', aspect })).toBe(`ga_${aspect.kind}`);
  });

  it('steps through the rows that can be picked, wrapping, and skips the rest', () => {
    const rows = placementRows(noTime(), {});
    const pickable = rows.filter((r) => r.sel).length;
    expect(stepRow(rows, null, 1)).toBe(0);
    expect(stepRow(rows, null, -1)).toBe(pickable - 1);
    expect(stepRow(rows, rows[0]!.sel, 1)).toBe(1);
    expect(stepRow(rows, rows[0]!.sel, -1)).toBe(pickable - 1);
    expect(stepRow(rows, rows[pickable - 1]!.sel, 1)).toBe(0);
    // A selection that is not in this list (a glyph tapped while ASPECTS is showing).
    expect(stepRow(aspectRows(juniper), { kind: 'body', body: 'sun' }, 1)).toBe(0);
    expect(stepRow([], null, 1)).toBe(-1);
  });

  it('knows one selection from another', () => {
    const [a, b] = juniper.chart.aspects;
    expect(sameSelection({ kind: 'body', body: 'sun' }, { kind: 'body', body: 'sun' })).toBe(true);
    expect(sameSelection({ kind: 'body', body: 'sun' }, { kind: 'body', body: 'moon' })).toBe(
      false,
    );
    expect(
      sameSelection({ kind: 'aspect', aspect: a! }, { kind: 'aspect', aspect: { ...a! } }),
    ).toBe(true);
    expect(sameSelection({ kind: 'aspect', aspect: a! }, { kind: 'aspect', aspect: b! })).toBe(
      false,
    );
    expect(sameSelection({ kind: 'element' }, { kind: 'ruler' })).toBe(false);
    expect(sameSelection(null, { kind: 'element' })).toBe(false);
  });

  it('heads the screen with MY CHART or the name', () => {
    expect(chartHeading(juniper)).toBe('MY CHART');
    expect(chartHeading(sol)).toBe('SOL');
  });
});
