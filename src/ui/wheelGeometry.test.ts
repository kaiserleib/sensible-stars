import { describe, expect, it } from 'vitest';
import { chartFromLongitudes } from '../astro';
import { BODIES, type BodyId } from '../astro/types';
import { fixturePeople } from '../sim/fixtures';
import {
  bandWidth,
  bodyIndex,
  createRadii,
  fanOut,
  GLYPH_GAP,
  houseAngle,
  layoutRing,
  lonAt,
  nearestGlyph,
  ringX,
  ringY,
  screenAngle,
  signAngle,
  signAt,
  sweepAt,
  trimmedLine,
  wheelBase,
  wheelRadii,
  type RingLayout,
} from './wheelGeometry';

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
// Six planets inside 20 degrees.
const STELLIUM = {
  ...LONS,
  sun: 95,
  mercury: 98,
  venus: 101,
  mars: 104,
  jupiter: 109,
  saturn: 114,
};
const CLUSTER: readonly BodyId[] = ['sun', 'mercury', 'venus', 'mars', 'jupiter', 'saturn'];
const RING = { base: 150, ring: 72, tick: 87, aspect: 60, retro: 8, stub: 3 };

function diff(a: number, b: number): number {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
}

function shownBodies(l: RingLayout): BodyId[] {
  return BODIES.filter((_, i) => l.shown[i] === 1);
}

describe('orientation', () => {
  it("puts the first degree of the rising sign at 9 o'clock", () => {
    const chart = chartFromLongitudes(LONS);
    // The ascendant is at 5 degrees of Virgo: Virgo starts at 150.
    expect(wheelBase(chart)).toBe(150);
    const a = screenAngle(150, wheelBase(chart));
    expect(a).toBe(180);
    expect(ringX(100, a)).toBe(-100);
    expect(ringY(100, a)).toBe(0);
  });

  it("puts 0 Aries at 9 o'clock without a birth time, and for the bare zodiac", () => {
    const chart = chartFromLongitudes(LONS, { timeKnown: false });
    expect(wheelBase(chart)).toBe(0);
    expect(wheelBase(null)).toBe(0);
    expect(screenAngle(0, 0)).toBe(180);
  });

  it("runs the signs anticlockwise: a quarter turn on is 6 o'clock", () => {
    const a = screenAngle(240, 150);
    expect(a).toBe(270);
    expect(ringX(100, a)).toBe(0);
    // +y is down the screen.
    expect(ringY(100, a)).toBe(100);
    expect(ringY(100, screenAngle(60, 150))).toBe(-100);
    expect(ringX(100, screenAngle(330, 150))).toBe(100);
  });

  it('gives whole pixels', () => {
    for (let lon = 0; lon < 360; lon += 7.3) {
      const a = screenAngle(lon, 30);
      expect(Number.isInteger(ringX(71, a))).toBe(true);
      expect(Number.isInteger(ringY(71, a))).toBe(true);
    }
  });

  it('turns an offset back into its longitude', () => {
    for (const base of [0, 150, 330]) {
      for (let lon = 0.5; lon < 360; lon += 11) {
        const a = screenAngle(lon, base);
        const back = lonAt(
          100 * Math.cos((a * Math.PI) / 180),
          -100 * Math.sin((a * Math.PI) / 180),
          base,
        );
        expect(diff(back, lon)).toBeLessThan(1e-6);
      }
    }
    expect(signAt(lonAt(-90, 10, 150))).toBe('virgo');
    expect(signAt(lonAt(-90, -10, 150))).toBe('leo');
  });

  it("measures the cast's sweep clockwise from 9 o'clock", () => {
    expect(sweepAt(-10, 0)).toBe(0);
    expect(sweepAt(0, -10)).toBeCloseTo(0.25);
    expect(sweepAt(10, 0)).toBeCloseTo(0.5);
    expect(sweepAt(0, 10)).toBeCloseTo(0.75);
  });
});

describe('radii', () => {
  it('makes the band 9 px at radius 44 and 11 px at radius 100', () => {
    expect(bandWidth(44)).toBe(9);
    expect(bandWidth(40)).toBe(9);
    expect(bandWidth(100)).toBe(11);
  });

  it('nests everything inside the band, for every radius', () => {
    const m = createRadii();
    for (let R = 40; R <= 100; R++) {
      for (const compact of [true, false]) {
        for (const bi of [true, false]) {
          wheelRadii(R, compact, bi, m);
          expect(m.edge).toBe(R - m.band - 1);
          expect(m.sign).toBeGreaterThan(m.edge);
          expect(m.sign).toBeLessThan(R);
          if (bi) {
            expect(m.outer).toBeLessThan(m.edge - 5);
            expect(m.ring).toBeLessThanOrEqual(m.outer - 11);
          } else {
            expect(m.outer).toBe(0);
            expect(m.ring).toBeLessThan(m.edge - 5);
          }
          if (compact) expect(m.house).toBe(0);
          else expect(m.house).toBeGreaterThan((bi ? m.outer : m.ring) + 6);
        }
      }
    }
    expect(wheelRadii(20, true, false, m).radius).toBe(40);
    expect(wheelRadii(300, false, false, m).radius).toBe(100);
  });

  it('puts house numbers and sign glyphs mid-segment', () => {
    // House 1 is the rising sign: the 30 degrees below 9 o'clock.
    expect(houseAngle(1)).toBe(195);
    expect(houseAngle(4)).toBe(285);
    expect(houseAngle(10)).toBe(105);
    expect(signAngle(5, 150)).toBe(195);
    expect(signAngle(0, 0)).toBe(195);
  });
});

describe('fanOut', () => {
  it('leaves angles with room alone', () => {
    expect(fanOut([10, 100, 200, 300], 9)).toEqual([10, 100, 200, 300]);
  });

  it('spreads a close pair evenly about its mean', () => {
    const out = fanOut([100, 102, 250], 10);
    expect(out[0]).toBeCloseTo(96);
    expect(out[1]).toBeCloseTo(106);
    expect(out[2]).toBe(250);
  });

  it('keeps a stellium in order, a gap apart, centred on its mean', () => {
    const angles = [95, 98, 101, 104, 109, 114];
    const out = fanOut(angles, 9);
    for (let i = 1; i < out.length; i++) {
      expect((out[i] as number) - (out[i - 1] as number)).toBeCloseTo(9);
    }
    const mean = angles.reduce((a, b) => a + b, 0) / angles.length;
    expect(((out[0] as number) + (out[5] as number)) / 2).toBeCloseTo(mean);
  });

  it('pulls a neighbour into a run that grows into it', () => {
    // 100..104 spread to 92..112, which reaches the body at 118.
    const out = fanOut([100, 102, 104, 118], 10);
    for (let i = 1; i < out.length; i++) {
      expect((out[i] as number) - (out[i - 1] as number)).toBeGreaterThanOrEqual(10 - 1e-6);
    }
    expect(((out[0] as number) + (out[3] as number)) / 2).toBeCloseTo(106);
  });

  it('keeps input order for the output, whatever order the angles come in', () => {
    const out = fanOut([104, 250, 100], 10);
    expect(out[2]).toBeCloseTo(97);
    expect(out[0]).toBeCloseTo(107);
    expect(out[1]).toBe(250);
  });

  it('works across 0 degrees', () => {
    const out = fanOut([358, 2], 10);
    expect(out[0]).toBeCloseTo(355);
    expect(out[1]).toBeCloseTo(5);
  });

  it('leaves skipped angles out of it', () => {
    const out = fanOut([100, 101, 102], 10, [false, true, false]);
    expect(out[1]).toBe(101);
    expect(out[0]).toBeCloseTo(96);
    expect(out[2]).toBeCloseTo(106);
  });

  it('shrinks the gap when the ring is over full', () => {
    const angles = Array.from({ length: 40 }, (_, i) => i * 2);
    const out = fanOut(angles, 11);
    const sorted = [...out].sort((a, b) => a - b);
    for (let i = 1; i < sorted.length; i++) {
      expect((sorted[i] as number) - (sorted[i - 1] as number)).toBeCloseTo(9);
    }
  });

  it('never leaves two closer than the gap, for scattered input', () => {
    let seed = 7;
    const rand = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let round = 0; round < 200; round++) {
      const angles = Array.from({ length: 13 }, () => rand() * 360);
      const out = fanOut(angles, 9);
      const order = angles
        .map((_, i) => i)
        .sort((a, b) => (angles[a] as number) - (angles[b] as number));
      for (let i = 0; i < 13; i++) {
        for (let j = i + 1; j < 13; j++) {
          expect(diff(out[i] as number, out[j] as number)).toBeGreaterThan(9 - 1e-6);
        }
      }
      // Going round once from any start, the bodies come in the order of their true angles.
      const placed = order.map((i) => out[i] as number);
      let turns = 0;
      for (let k = 0; k < 13; k++)
        if ((placed[(k + 1) % 13] as number) < (placed[k] as number)) turns++;
      expect(turns).toBe(1);
    }
  });
});

describe('layoutRing', () => {
  const chart = chartFromLongitudes(STELLIUM, { retro: ['saturn'] });
  const l = layoutRing(chart, RING);

  it('shows every known body and gives whole pixels', () => {
    expect(shownBodies(l)).toEqual([...BODIES]);
    for (const arr of [l.x, l.y, l.tx, l.ty, l.ex, l.ey, l.ax, l.ay, l.rx, l.ry]) {
      for (const v of arr) expect(Number.isInteger(v)).toBe(true);
    }
  });

  it('fans a stellium at least 11 px apart along the ring, in order, about its mean', () => {
    const gapDeg = (GLYPH_GAP / RING.ring) * (180 / Math.PI);
    const at = CLUSTER.map((b) => l.angle[bodyIndex(b)] as number);
    for (let i = 1; i < at.length; i++) {
      // Screen angles grow with longitude.
      expect((at[i] as number) - (at[i - 1] as number)).toBeGreaterThanOrEqual(gapDeg - 1e-3);
    }
    const truth = CLUSTER.map((b) => l.trueAngle[bodyIndex(b)] as number);
    const mean = truth.reduce((a, b) => a + b, 0) / truth.length;
    expect(((at[0] as number) + (at[5] as number)) / 2).toBeCloseTo(mean, 3);
  });

  it('leaves no two glyphs on top of each other', () => {
    for (let i = 0; i < BODIES.length; i++) {
      for (let j = i + 1; j < BODIES.length; j++) {
        const dx = (l.x[i] as number) - (l.x[j] as number);
        const dy = (l.y[i] as number) - (l.y[j] as number);
        // 11 px along the ring, less a pixel for rounding each end.
        expect(Math.hypot(dx, dy)).toBeGreaterThanOrEqual(GLYPH_GAP - 1.5);
      }
    }
  });

  it('keeps a tick from every moved glyph to its true place on the band', () => {
    for (const b of CLUSTER) {
      const i = bodyIndex(b);
      expect(l.tick[i]).toBe(1);
      const t = l.trueAngle[i] as number;
      expect(l.tx[i]).toBe(ringX(RING.tick, t));
      expect(l.ty[i]).toBe(ringY(RING.tick, t));
      // The far end is by the glyph.
      expect(
        Math.hypot(
          (l.ex[i] as number) - (l.x[i] as number),
          (l.ey[i] as number) - (l.y[i] as number),
        ),
      ).toBeLessThan(9);
    }
    // The Moon has room: its glyph is at its true angle and its tick is the short stub.
    const moon = bodyIndex('moon');
    expect(l.angle[moon]).toBe(l.trueAngle[moon]);
    expect(
      Math.hypot(
        (l.ex[moon] as number) - (l.tx[moon] as number),
        (l.ey[moon] as number) - (l.ty[moon] as number),
      ),
    ).toBeLessThanOrEqual(3);
    expect(layoutRing(chart, { ...RING, stub: 0 }).tick[moon]).toBe(0);
  });

  it('leaves out unknown placements and anything filtered', () => {
    const noTime = layoutRing(chartFromLongitudes(LONS, { timeKnown: false }), {
      ...RING,
      base: 0,
    });
    expect(noTime.shown[bodyIndex('asc')]).toBe(0);
    expect(noTime.shown[bodyIndex('mc')]).toBe(0);
    expect(noTime.shown[bodyIndex('sun')]).toBe(1);
    const only = layoutRing(chart, { ...RING, only: ['moon', 'mars'] });
    expect(shownBodies(only)).toEqual(['moon', 'mars']);
    // Alone, Mars sits where it truly is.
    expect(only.angle[bodyIndex('mars')]).toBe(only.trueAngle[bodyIndex('mars')]);
  });

  it('finds the nearest glyph within reach', () => {
    const [juniper] = fixturePeople();
    const j = layoutRing(juniper!.chart, RING);
    const moon = bodyIndex('moon');
    expect(nearestGlyph(j, (j.x[moon] as number) + 3, (j.y[moon] as number) - 2)).toBe(moon);
    expect(nearestGlyph(j, 0, 0)).toBe(-1);
    // Between the Sun and Mercury, the closer one wins.
    const sun = bodyIndex('sun');
    const mercury = bodyIndex('mercury');
    const mx = ((j.x[sun] as number) * 3 + (j.x[mercury] as number)) / 4;
    const my = ((j.y[sun] as number) * 3 + (j.y[mercury] as number)) / 4;
    expect(nearestGlyph(j, mx, my)).toBe(sun);
  });
});

describe('trimmedLine', () => {
  it('stops short of both ends', () => {
    const out = new Int16Array(4);
    expect(trimmedLine(0, 0, 30, 0, 6, out)).toBe(true);
    expect([...out]).toEqual([6, 0, 24, 0]);
    expect(trimmedLine(0, 0, 0, -40, 6, out)).toBe(true);
    expect([...out]).toEqual([0, -6, 0, -34]);
  });

  it('gives up when nothing would be left', () => {
    expect(trimmedLine(0, 0, 9, 9, 6, new Int16Array(4))).toBe(false);
  });
});
