import { describe, expect, it } from 'vitest';
import { JOURNAL_TEXT } from '../content/journal';
import { JOURNAL } from '../content/timing';
import { PAPER } from '../gfx/palette';
import type { Renderer } from '../gfx/renderer';
import {
  BREATH_CYCLE,
  BREATH_TOTAL,
  breathAt,
  breathLine,
  breathTurn,
  drawBreath,
  type Breath,
} from './breath';

const fresh = (): Breath => ({ index: 0, phase: 'in', p: 0, lit: 0, done: false });

/** A renderer that only counts: lit pixels, and the words drawn. */
function probe(): { r: Renderer; lit: () => number; words: string[]; whole: () => boolean } {
  let lit = 0;
  let whole = true;
  const words: string[] = [];
  const r = {
    width: 240,
    height: 400,
    rect(x: number, y: number, w: number, h: number, color: string) {
      if (![x, y, w, h].every(Number.isInteger)) whole = false;
      if (color === PAPER.light && h === 1) lit += w;
    },
    text(str: string) {
      words.push(str);
    },
  } as unknown as Renderer;
  return { r, lit: () => lit, words, whole: () => whole };
}

function litAt(t: number): number {
  const p = probe();
  drawBreath(p.r, 120, 150, 44, t);
  return p.lit();
}

describe('breathAt', () => {
  it('is one minute: six breaths of four seconds in and six out', () => {
    expect(BREATH_CYCLE).toBe(10);
    expect(BREATH_TOTAL).toBe(60);
    expect(JOURNAL.breaths).toBe(6);
  });

  it('starts empty, on the first in-breath', () => {
    expect(breathAt(0, fresh())).toEqual({ index: 0, phase: 'in', p: 0, lit: 0, done: false });
    expect(breathAt(-3, fresh())).toEqual(breathAt(0, fresh()));
    expect(breathAt(Number.NaN, fresh()).done).toBe(false);
  });

  it('fills over the in-breath and empties over the out-breath', () => {
    expect(breathAt(2, fresh())).toMatchObject({ index: 0, phase: 'in', p: 0.5, lit: 0.5 });
    expect(breathAt(4, fresh())).toMatchObject({ index: 0, phase: 'out', p: 0, lit: 1 });
    expect(breathAt(7, fresh())).toMatchObject({ index: 0, phase: 'out', p: 0.5, lit: 0.5 });
    const late = breathAt(9.999, fresh());
    expect(late.phase).toBe('out');
    expect(late.lit).toBeLessThan(0.001);
  });

  it('counts the breaths across the minute', () => {
    for (let i = 0; i < JOURNAL.breaths; i++) {
      expect(breathAt(i * 10 + 1, fresh())).toMatchObject({ index: i, phase: 'in', done: false });
      expect(breathAt(i * 10 + 5, fresh())).toMatchObject({ index: i, phase: 'out', done: false });
    }
    expect(breathAt(59.99, fresh()).done).toBe(false);
    expect(breathAt(60, fresh())).toEqual({ index: 5, phase: 'out', p: 1, lit: 0, done: true });
    expect(breathAt(500, fresh()).done).toBe(true);
  });

  it('moves evenly: the same step in time is the same step in the breath', () => {
    const a = breathAt(1, fresh()).p - breathAt(0.5, fresh()).p;
    const b = breathAt(3.5, fresh()).p - breathAt(3, fresh()).p;
    expect(a).toBeCloseTo(b, 10);
    const c = breathAt(5, fresh()).p - breathAt(4.5, fresh()).p;
    const d = breathAt(9.5, fresh()).p - breathAt(9, fresh()).p;
    expect(c).toBeCloseTo(d, 10);
  });

  it('reuses its scratch object when given none', () => {
    expect(breathAt(1)).toBe(breathAt(2));
  });
});

describe('breathTurn', () => {
  it('sounds each turn once over a minute of ticks: in, out, six times', () => {
    const heard: string[] = [];
    let prev = -1;
    for (let tick = 1; tick <= 70 * 60; tick++) {
      const t = tick / 60;
      const turn = breathTurn(prev, t);
      if (turn) heard.push(`${turn}@${Math.round(t)}`);
      prev = t;
    }
    expect(heard).toEqual(
      [0, 10, 20, 30, 40, 50].flatMap((s) => [`breath_in@${s}`, `breath_out@${s + 4}`]),
    );
  });

  it('is quiet when time has not moved, and after the minute', () => {
    expect(breathTurn(1, 1)).toBeNull();
    expect(breathTurn(3.99, 3.995)).toBeNull();
    expect(breathTurn(59, 60)).toBeNull();
    expect(breathTurn(59, 61)).toBeNull();
  });

  it('does not lose a turn to a long frame', () => {
    expect(breathTurn(3.5, 4.5)).toBe('breath_out');
    expect(breathTurn(9.5, 10.5)).toBe('breath_in');
  });
});

describe('the words', () => {
  it('follow the breath, then say the minute is over', () => {
    expect(breathLine(1)).toBe(JOURNAL_TEXT.breath[0]);
    expect(breathLine(6)).toBe(JOURNAL_TEXT.breath[1]);
    expect(breathLine(61)).toBe(JOURNAL_TEXT.breath[2]);
  });
});

describe('drawBreath', () => {
  it('is dark at the start, full at the top of the breath, dark again at the end', () => {
    expect(litAt(0)).toBe(0);
    const full = litAt(4);
    // A disc of radius 44, plotted: close to pi r^2.
    expect(full).toBeGreaterThan(5900);
    expect(full).toBeLessThan(6300);
    expect(litAt(9.999)).toBe(0);
    expect(litAt(60)).toBe(0);
  });

  it('waxes through the in-breath and wanes through the out-breath, without a jump', () => {
    let last = litAt(0);
    for (let t = 0.1; t <= 4.001; t += 0.1) {
      const now = litAt(t);
      expect(now).toBeGreaterThanOrEqual(last);
      expect(now - last).toBeLessThan(400);
      last = now;
    }
    for (let t = 4.1; t <= 10; t += 0.1) {
      const now = litAt(t);
      expect(now).toBeLessThanOrEqual(last);
      last = now;
    }
  });

  it('draws on whole pixels, with its line under the Moon', () => {
    const p = probe();
    drawBreath(p.r, 120, 150, 44, 2.37);
    expect(p.whole()).toBe(true);
    expect(p.words).toEqual([JOURNAL_TEXT.breath[0]]);
  });
});
