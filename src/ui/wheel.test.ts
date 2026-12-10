import { describe, expect, it } from 'vitest';
import { chartFromLongitudes, synastry } from '../astro';
import { BODIES, type Aspect, type BodyId } from '../astro/types';
import { DUSK, GOLD, NIGHT, PAPER, ROSE, SLOT_TINTS, STRENGTH_TINTS, TEAL } from '../gfx/palette';
import type { Renderer, SpriteOpts } from '../gfx/renderer';
import { fixturePeople } from '../sim/fixtures';
import { castCount, dimmed, drawWheel, focusColor, wheelHit, type WheelSpec } from './wheel';
import { bodyIndex, createRadii, layoutRing, ringX, ringY, wheelRadii } from './wheelGeometry';

interface Drawn {
  r: Renderer;
  rects: [number, number, number, number, string][];
  sprites: { id: string; x: number; y: number; tint: string | undefined }[];
  texts: string[];
  circles: [number, number, number, string, boolean][];
}

/** A renderer that records. It has no `ctx`, as in any headless run: the wheel must not need one. */
function recorder(): Drawn {
  const d: Drawn = {
    r: null as unknown as Renderer,
    rects: [],
    sprites: [],
    texts: [],
    circles: [],
  };
  d.r = {
    width: 240,
    height: 400,
    offsetY: 0,
    shakeX: 0,
    shakeY: 0,
    rect: (x: number, y: number, w: number, h: number, c: string) =>
      void d.rects.push([x, y, w, h, c]),
    sprite: (id: string, x: number, y: number, o?: SpriteOpts) =>
      void d.sprites.push({ id, x, y, tint: o?.tint }),
    text: (s: string) => void d.texts.push(s),
    circle: (x: number, y: number, rad: number, c: string, fill = true) =>
      void d.circles.push([x, y, rad, c, fill]),
  } as unknown as Renderer;
  return d;
}

function draw(spec: WheelSpec): Drawn {
  const d = recorder();
  drawWheel(d.r, spec);
  return d;
}

const LONS = {
  sun: 95,
  moon: 275,
  mercury: 100,
  venus: 65,
  mars: 185,
  jupiter: 35,
  saturn: 215,
  uranus: 300,
  neptune: 330,
  pluto: 245,
  asc: 155,
  mc: 65,
  node: 20,
};
const [juniper, sol] = fixturePeople() as [
  ReturnType<typeof fixturePeople>[number],
  ReturnType<typeof fixturePeople>[number],
];
const noTime = chartFromLongitudes(LONS, { timeKnown: false });
const LARGE: WheelSpec = { cx: 120, cy: 120, radius: 100, chart: juniper.chart, t: 0 };
const MINI: WheelSpec = { cx: 50, cy: 66, radius: 44, mini: true, chart: juniper.chart, t: 0 };

const planets = (d: Drawn): string[] =>
  d.sprites.filter((s) => s.id.startsWith('gp_')).map((s) => s.id);
const signs = (d: Drawn): string[] =>
  d.sprites.filter((s) => s.id.startsWith('gl_')).map((s) => s.id);
/** Single pixels in one of `colors`: what lines and arcs are plotted as. */
const dots = (d: Drawn, ...colors: string[]): number =>
  d.rects.filter((q) => q[2] === 1 && q[3] === 1 && colors.includes(q[4])).length;

// Twelve aspects that all have somewhere to go, for counting lines.
const MANY: Aspect[] = (
  [
    ['sun', 'moon'],
    ['sun', 'mars'],
    ['sun', 'saturn'],
    ['moon', 'mars'],
    ['moon', 'jupiter'],
    ['venus', 'mars'],
    ['venus', 'pluto'],
    ['mercury', 'uranus'],
    ['mars', 'neptune'],
    ['jupiter', 'saturn'],
    ['saturn', 'uranus'],
    ['jupiter', 'pluto'],
  ] as [BodyId, BodyId][]
).map(([a, b], i) => ({ a, b, kind: 'square', orb: 1, tone: i % 2 ? 'easy' : 'hard' }));

describe('drawWheel', () => {
  it('draws every known glyph once, all twelve signs and house numbers on a large wheel', () => {
    const d = draw(LARGE);
    expect(planets(d)).toEqual(BODIES.map((b) => `gp_${b}`));
    expect(signs(d)).toHaveLength(12);
    expect(d.texts).toEqual(['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12']);
    // Saturn is retrograde in the fixture.
    expect(d.sprites.filter((s) => s.id === 'icon_retro')).toHaveLength(1);
    // The disc.
    expect(d.circles[0]).toEqual([120, 120, 100, NIGHT.dark, true]);
  });

  it('plots whole pixels only', () => {
    const d = draw({ ...LARGE, cx: 120.4, cy: 119.6, aspects: juniper.chart.aspects });
    for (const q of d.rects) for (let k = 0; k < 4; k++) expect(Number.isInteger(q[k])).toBe(true);
    for (const s of d.sprites) expect(Number.isInteger(s.x) && Number.isInteger(s.y)).toBe(true);
  });

  it('puts each glyph where the geometry says', () => {
    const d = draw(LARGE);
    const m = wheelRadii(100, false, false, createRadii());
    const l = layoutRing(juniper.chart, {
      base: 150,
      ring: m.ring,
      tick: m.edge - 1,
      aspect: m.aspect,
      retro: m.retro,
      stub: 3,
    });
    for (const s of d.sprites.filter((x) => x.id.startsWith('gp_'))) {
      const i = bodyIndex(s.id.slice(3) as BodyId);
      expect([s.x, s.y]).toEqual([120 + (l.x[i] as number), 120 + (l.y[i] as number)]);
    }
    // The ascendant's glyph is on the left, just below 9 o'clock.
    const asc = d.sprites.find((s) => s.id === 'gp_asc')!;
    expect(asc.x).toBeLessThan(60);
    expect(asc.y).toBeGreaterThan(120);
    expect(asc.y).toBeLessThan(135);
  });

  it('draws nothing for an unknown placement, and no house numbers without a birth time', () => {
    const d = draw({ ...LARGE, chart: noTime, aspects: noTime.aspects });
    expect(planets(d)).not.toContain('gp_asc');
    expect(planets(d)).not.toContain('gp_mc');
    expect(planets(d)).toHaveLength(11);
    expect(d.texts).toEqual([]);
    // An aspect to an unknown body has no line either.
    const none = draw({ ...LARGE, chart: noTime });
    const line: Aspect = { a: 'sun', b: 'asc', kind: 'square', orb: 0, tone: 'hard' };
    const withLine = draw({ ...LARGE, chart: noTime, aspects: [line] });
    expect(withLine.rects).toEqual(none.rects);
  });

  it('uses the tints it is given, and paper otherwise', () => {
    const d = draw({ ...LARGE, tints: { moon: STRENGTH_TINTS[5], mars: STRENGTH_TINTS[0] } });
    const tint = (id: string): string | undefined => d.sprites.find((s) => s.id === id)?.tint;
    expect(tint('gp_moon')).toBe(GOLD.light);
    expect(tint('gp_mars')).toBe(DUSK.base);
    expect(tint('gp_sun')).toBe(PAPER.light);
  });

  it('draws at most 8 aspect lines', () => {
    const colors = [TEAL.base, ROSE.base];
    const all = draw({ ...LARGE, aspects: MANY });
    const eight = draw({ ...LARGE, aspects: MANY.slice(0, 8) });
    const seven = draw({ ...LARGE, aspects: MANY.slice(0, 7) });
    expect(dots(eight, ...colors)).toBeGreaterThan(dots(seven, ...colors));
    expect(all.rects).toEqual(eight.rects);
    // A focused line from further down the list takes the eighth place.
    const lit = MANY[11] as Aspect;
    const focus = draw({ ...LARGE, aspects: MANY, focus: { aspect: lit } });
    const sevenAndLit = draw({
      ...LARGE,
      aspects: [...MANY.slice(0, 7), lit],
      focus: { aspect: lit },
    });
    expect(focus.rects).toEqual(sevenAndLit.rects);
  });

  it('colors lines by tone, dots a wide orb and arcs a conjunction', () => {
    const line = (a: Partial<Aspect>): Drawn =>
      draw({
        ...LARGE,
        aspects: [{ a: 'sun', b: 'mars', kind: 'square', orb: 1, tone: 'hard', ...a }],
      });
    const hard = line({});
    expect(dots(hard, ROSE.base)).toBeGreaterThan(40);
    expect(dots(hard, TEAL.base)).toBe(0);
    expect(dots(line({ kind: 'trine', tone: 'easy' }), TEAL.base)).toBe(dots(hard, ROSE.base));
    // A square's orb is 7, 9 with the Sun: 5 is over half.
    const wide = dots(line({ orb: 5 }), ROSE.base);
    expect(wide).toBeLessThan(dots(hard, ROSE.base) * 0.6);
    expect(wide).toBeGreaterThan(dots(hard, ROSE.base) * 0.4);
    const conj = line({ b: 'mercury', kind: 'conjunction', tone: 'easy' });
    expect(dots(conj, GOLD.base)).toBeGreaterThan(3);
    expect(dots(conj, GOLD.base)).toBeLessThan(20);
  });

  it('leaves house numbers, retrograde marks and most signs off the mini wheel', () => {
    const d = draw(MINI);
    expect(d.texts).toEqual([]);
    expect(d.sprites.some((s) => s.id === 'icon_retro')).toBe(false);
    expect(signs(d)).toEqual([]);
    expect(planets(d)).toHaveLength(13);
    expect(signs(draw({ ...MINI, focus: { sign: 'leo' } }))).toEqual([
      'gl_cancer',
      'gl_leo',
      'gl_virgo',
    ]);
    expect(signs(draw({ ...MINI, focus: { sign: 'aries' } }))).toEqual([
      'gl_aries',
      'gl_taurus',
      'gl_pisces',
    ]);
    // The bare zodiac is all signs and nothing else.
    const bare = draw({ ...MINI, chart: null });
    expect(signs(bare)).toHaveLength(12);
    expect(planets(bare)).toEqual([]);
  });

  it('rings what is in focus and dims the rest', () => {
    const d = draw({ ...LARGE, focus: { bodies: ['moon'] } });
    const moon = d.sprites.find((s) => s.id === 'gp_moon')!;
    expect(moon.tint).toBe(PAPER.light);
    for (const s of d.sprites) {
      if (s.id.startsWith('gp_') && s.id !== 'gp_moon') expect(s.tint).toBe(dimmed(PAPER.light));
    }
    const rings = d.circles.filter((c) => !c[4]);
    expect(rings).toEqual([[moon.x, moon.y, 6, focusColor(0), false]]);
    // With nothing in focus nothing is dimmed and nothing is ringed.
    const plain = draw({ ...LARGE, focus: { bodies: [], sign: null, aspect: null } });
    expect(plain.circles.filter((c) => !c[4])).toEqual([]);
    expect(plain.sprites.every((s) => s.tint !== dimmed(PAPER.light))).toBe(true);
  });

  it('pulses the ring through gold on a 1.6 s cycle', () => {
    expect(focusColor(0)).toBe(GOLD.light);
    expect(focusColor(0.4)).toBe(GOLD.hot);
    expect(focusColor(1.2)).toBe(GOLD.base);
    expect(focusColor(1.6 + 0.4)).toBe(GOLD.hot);
    expect(dimmed(PAPER.light)).not.toBe(PAPER.light);
    expect(dimmed(PAPER.light)).toBe(dimmed(PAPER.light));
  });

  it('draws a bi-wheel: two rings in the two slot colors, lines between them', () => {
    const pair = synastry(juniper.chart, sol.chart);
    const d = draw({
      ...LARGE,
      radius: 96,
      other: sol.chart,
      slot: 0,
      otherSlot: 1,
      aspects: pair,
    });
    const glyphs = d.sprites.filter((s) => s.id.startsWith('gp_'));
    expect(glyphs).toHaveLength(26);
    const dist = (s: { x: number; y: number }): number => Math.hypot(s.x - 120, s.y - 120);
    const inner = glyphs.filter((s) => s.tint === SLOT_TINTS[0]);
    const outer = glyphs.filter((s) => s.tint === SLOT_TINTS[1]);
    expect(inner).toHaveLength(13);
    expect(outer).toHaveLength(13);
    expect(Math.max(...inner.map(dist))).toBeLessThan(Math.min(...outer.map(dist)) - 9);
    // Oriented by the first chart: its ascendant is by 9 o'clock, the other's is elsewhere.
    expect(inner.find((s) => s.id === 'gp_asc')!.x).toBeLessThan(120 - 45);
    expect(dots(d, TEAL.base, ROSE.base, GOLD.base)).toBeGreaterThan(pair.length * 5);
    // Focus picks one body from each ring.
    const f = draw({
      ...LARGE,
      radius: 96,
      other: sol.chart,
      focus: { bodies: ['mars'], otherBodies: ['moon'] },
    });
    expect(f.circles.filter((c) => !c[4])).toHaveLength(2);
    expect(f.sprites.filter((s) => s.id === 'gp_moon').map((s) => s.tint)).toEqual([
      dimmed(SLOT_TINTS[0] as string),
      SLOT_TINTS[1],
    ]);
  });

  it('casts: rings sweep in clockwise, then the planets arrive in order', () => {
    expect(draw({ ...LARGE, progress: 0 }).rects).toEqual([]);
    const quarter = draw({ ...LARGE, progress: 0.125 });
    expect(planets(quarter)).toEqual([]);
    // A quarter turn clockwise from 9 o'clock is the top left: nothing right of or below the centre.
    const ringDots = quarter.rects.filter((q) => q[2] === 1 && q[4] === PAPER.base);
    expect(ringDots.length).toBeGreaterThan(100);
    for (const q of ringDots) {
      expect(q[0]).toBeLessThanOrEqual(120);
      expect(q[1]).toBeLessThanOrEqual(120);
    }
    expect(signs(quarter).length).toBeGreaterThan(0);
    expect(signs(quarter).length).toBeLessThan(5);
    expect(signs(draw({ ...LARGE, progress: 0.5 }))).toHaveLength(12);
    expect(planets(draw({ ...LARGE, progress: 0.5 }))).toEqual([]);
    expect(planets(draw({ ...LARGE, progress: 0.75 }))).toEqual(
      BODIES.slice(0, 6).map((b) => `gp_${b}`),
    );
    // No lines and no focus until it has landed.
    const mid = draw({ ...LARGE, progress: 0.9, aspects: MANY, focus: { bodies: ['sun'] } });
    expect(dots(mid, TEAL.base, ROSE.base)).toBe(0);
    expect(mid.circles.filter((c) => !c[4])).toEqual([]);
    expect(planets(draw({ ...LARGE, progress: 1 }))).toHaveLength(13);
    expect(castCount(undefined, 13)).toBe(13);
    expect(castCount(0.5, 13)).toBe(0);
    expect(castCount(0.5 + 0.5 / 13, 13)).toBe(1);
    expect(castCount(0.999, 13)).toBe(12);
  });

  it('draws the same frame twice', () => {
    const spec = {
      ...LARGE,
      aspects: juniper.chart.aspects,
      focus: { bodies: ['moon'] as BodyId[] },
    };
    const a = draw(spec);
    const b = draw(spec);
    expect(b.rects).toEqual(a.rects);
    expect(b.sprites).toEqual(a.sprites);
  });
});

describe('wheelHit', () => {
  const m = wheelRadii(100, false, false, createRadii());
  const at = (lon: number, radius: number): [number, number] => {
    const a = 180 + lon - 150;
    return [120 + ringX(radius, a), 120 + ringY(radius, a)];
  };

  it('picks the nearest glyph within 14 px', () => {
    const d = draw(LARGE);
    for (const s of d.sprites.filter((x) => x.id.startsWith('gp_'))) {
      expect(wheelHit(LARGE, s.x + 1, s.y - 1)).toEqual({ body: s.id.slice(3), of: 'chart' });
    }
    const moon = d.sprites.find((s) => s.id === 'gp_moon')!;
    expect(wheelHit(LARGE, moon.x - 13, moon.y)).toEqual({ body: 'moon', of: 'chart' });
    // The Sun and Mercury are neighbours: the nearer one wins.
    const sun = d.sprites.find((s) => s.id === 'gp_sun')!;
    const mercury = d.sprites.find((s) => s.id === 'gp_mercury')!;
    expect(wheelHit(LARGE, (sun.x * 2 + mercury.x) / 3, (sun.y * 2 + mercury.y) / 3)).toEqual({
      body: 'sun',
      of: 'chart',
    });
  });

  it('falls back to the sign whose band is under the point', () => {
    // The middle of Pisces, on the band: no glyph is within 14 px of it.
    expect(wheelHit(LARGE, ...at(345, m.sign))).toEqual({ sign: 'pisces' });
    expect(wheelHit(LARGE, ...at(151, m.sign))).toEqual({ sign: 'virgo' });
    expect(wheelHit(LARGE, ...at(149, m.sign))).toEqual({ sign: 'leo' });
    // Without a birth time Aries is at 9 o'clock.
    expect(wheelHit({ ...LARGE, chart: noTime }, 120 - 94, 124)).toEqual({ sign: 'aries' });
    expect(wheelHit({ ...LARGE, chart: null }, 120 - 94, 116)).toEqual({ sign: 'pisces' });
  });

  it('is null in the empty middle and outside the wheel', () => {
    expect(wheelHit(LARGE, 120, 120)).toBeNull();
    expect(wheelHit(LARGE, 120 + 103, 120)).toBeNull();
    expect(wheelHit(LARGE, 5, 5)).toBeNull();
  });

  it('never picks an unknown placement', () => {
    const d = draw({ ...LARGE, chart: juniper.chart });
    const asc = d.sprites.find((s) => s.id === 'gp_asc')!;
    const hit = wheelHit({ ...LARGE, chart: noTime }, asc.x, asc.y);
    expect(hit === null || !('body' in hit) || (hit.body !== 'asc' && hit.body !== 'mc')).toBe(
      true,
    );
  });

  it('tells the two rings of a bi-wheel apart', () => {
    const spec: WheelSpec = { ...LARGE, radius: 96, other: sol.chart };
    const d = draw(spec);
    for (const s of d.sprites.filter((x) => x.id.startsWith('gp_'))) {
      expect(wheelHit(spec, s.x, s.y)).toEqual({
        body: s.id.slice(3),
        of: s.tint === SLOT_TINTS[0] ? 'chart' : 'other',
      });
    }
  });
});
