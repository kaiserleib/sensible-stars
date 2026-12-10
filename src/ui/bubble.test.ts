import { describe, expect, it } from 'vitest';
import { LIMITS } from '../content/limits';
import { measure } from '../gfx/font';
import { NIGHT, PAPER } from '../gfx/palette';
import type { Renderer } from '../gfx/renderer';
import { wrapText } from '../gfx/wrap';
import {
  BUBBLE_MIN_W,
  BUBBLE_PAD_X,
  BUBBLE_PAD_Y,
  BUBBLE_ROW_H,
  BUBBLE_TAIL_LEN,
  drawBubble,
  layoutBubble,
  TYPE_RATE,
  typedChars,
  typeTime,
} from './bubble';

const WORDS = 'Quietly gym jog and keep a steady pace by the window tonight'.split(' ');

/** Text that wraps to exactly `lines` rows at `width`, each row as full as words allow. */
function fillLines(lines: number, width: number): string {
  let text = '';
  for (let i = 0; ; i++) {
    const next = text.length > 0 ? `${text} ${WORDS[i % WORDS.length]}` : (WORDS[0] as string);
    if (wrapText(next, width).length > lines) return text;
    text = next;
  }
}

interface Call {
  kind: 'rect' | 'text';
  x: number;
  y: number;
  w?: number;
  h?: number;
  color?: string;
  str?: string;
  alpha: number;
}

function fakeRenderer(): { r: Renderer; calls: Call[]; ctx: { globalAlpha: number } } {
  const calls: Call[] = [];
  const ctx = { globalAlpha: 1 };
  const r = {
    ctx,
    width: 240,
    height: 400,
    offsetY: 0,
    shakeX: 0,
    shakeY: 0,
    sprite() {},
    circle() {},
    rect(x: number, y: number, w: number, h: number, color: string) {
      calls.push({ kind: 'rect', x, y, w, h, color, alpha: ctx.globalAlpha });
    },
    text(str: string, x: number, y: number, o?: { color?: string }) {
      calls.push({ kind: 'text', str, x, y, color: o?.color, alpha: ctx.globalAlpha });
    },
  } as unknown as Renderer;
  return { r, calls, ctx };
}

const texts = (calls: Call[]): string[] =>
  calls.filter((c) => c.kind === 'text').map((c) => c.str!);

describe('layoutBubble', () => {
  it('wraps at the width her lines are measured at by default', () => {
    const text = fillLines(3, LIMITS.vesper.width);
    expect(layoutBubble(text).rows).toEqual(wrapText(text, LIMITS.vesper.width));
  });

  it('sizes one, two and three lines', () => {
    for (const n of [1, 2, 3]) {
      const text = fillLines(n, 128);
      const l = layoutBubble(text, 128);
      expect(l.rows).toHaveLength(n);
      expect(l.h).toBe((n - 1) * BUBBLE_ROW_H + 8 + 2 * BUBBLE_PAD_Y);
      const widest = Math.max(...l.rows.map((r) => measure(r)));
      expect(l.w).toBe(widest + 2 * BUBBLE_PAD_X);
      expect(l.w).toBeLessThanOrEqual(128 + 2 * BUBBLE_PAD_X);
      expect(l.chars).toBe(l.rows.join('').length);
    }
  });

  it('holds the widest legal line', () => {
    // A row as wide as the limit allows: the panel is that plus its padding, no more.
    let row = '';
    while (measure(row + 'M') <= LIMITS.vesper.width) row += 'M';
    while (measure(row + 'i') <= LIMITS.vesper.width) row += 'i';
    while (measure(row + '.') <= LIMITS.vesper.width) row += '.';
    expect(measure(row)).toBeGreaterThanOrEqual(LIMITS.vesper.width - 1);
    const l = layoutBubble(row);
    expect(l.rows).toEqual([row]);
    expect(l.w).toBe(measure(row) + 2 * BUBBLE_PAD_X);
    expect(l.w).toBeLessThanOrEqual(LIMITS.vesper.width + 2 * BUBBLE_PAD_X);
  });

  it('keeps a very short line wide enough for the tail', () => {
    const l = layoutBubble('Mm.');
    expect(l.rows).toEqual(['Mm.']);
    expect(l.w).toBe(BUBBLE_MIN_W);
  });

  it('breaks on a newline and does not count row breaks as characters', () => {
    const l = layoutBubble('One two\nthree');
    expect(l.rows).toEqual(['One two', 'three']);
    expect(l.chars).toBe(12);
  });
});

describe('typing', () => {
  it('reveals sixty characters a second and stops at the end', () => {
    expect(TYPE_RATE).toBe(60);
    expect(typedChars(40, -1)).toBe(0);
    expect(typedChars(40, 0)).toBe(0);
    expect(typedChars(40, 0.5)).toBe(30);
    expect(typedChars(40, 5)).toBe(40);
    expect(typeTime(90)).toBeCloseTo(1.5);
  });

  it('is not left one short by a clock summed from ticks', () => {
    let t = 0;
    for (let i = 0; i < 60; i++) t += 1 / 60;
    expect(typedChars(100, t)).toBe(60);
  });
});

describe('drawBubble', () => {
  const layout = layoutBubble('One two\nthree');

  it('draws the edge, the paper and every row in ink', () => {
    const { r, calls } = fakeRenderer();
    drawBubble(r, 100, 62, layout, { tail: 'none' });
    expect(calls[0]).toMatchObject({ x: 100, y: 62, w: layout.w, h: layout.h, color: PAPER.dark });
    expect(calls[1]).toMatchObject({ x: 101, y: 63, color: PAPER.light });
    const t = calls.filter((c) => c.kind === 'text');
    expect(t.map((c) => c.str)).toEqual(['One two', 'three']);
    expect(t[0]).toMatchObject({ x: 100 + BUBBLE_PAD_X, y: 62 + BUBBLE_PAD_Y, color: NIGHT.dark });
    expect(t[1]!.y - t[0]!.y).toBe(BUBBLE_ROW_H);
    expect(calls.filter((c) => c.kind === 'rect')).toHaveLength(2);
  });

  it('types the line in across its rows', () => {
    const shown = (chars: number): string[] => {
      const { r, calls } = fakeRenderer();
      drawBubble(r, 0, 0, layout, { chars });
      return texts(calls);
    };
    expect(shown(0)).toEqual([]);
    expect(shown(3)).toEqual(['One']);
    expect(shown(7)).toEqual(['One two']);
    expect(shown(9)).toEqual(['One two', 'th']);
    expect(shown(99)).toEqual(['One two', 'three']);
  });

  it('points its tail up at the speaker, inside the corners', () => {
    const tip = (tailAt: number | undefined): Call => {
      const { r, calls } = fakeRenderer();
      drawBubble(r, 100, 62, layout, { tail: 'up', tailAt });
      return calls.find((c) => c.kind === 'rect' && c.y === 62 - BUBBLE_TAIL_LEN)!;
    };
    expect(tip(20)).toMatchObject({ x: 120, w: 1, h: 1, color: PAPER.dark });
    expect(tip(-50).x).toBe(104);
    expect(tip(999).x).toBe(100 + layout.w - 5);
    expect(tip(undefined).x).toBe(100 + Math.floor(layout.w / 2));
  });

  it('puts the tail on any side, never inside the panel', () => {
    for (const tail of ['up', 'down', 'left', 'right'] as const) {
      const { r, calls } = fakeRenderer();
      drawBubble(r, 100, 62, layout, { tail });
      const dark = calls.filter((c) => c.kind === 'rect' && c.color === PAPER.dark).slice(1);
      expect(dark).toHaveLength(BUBBLE_TAIL_LEN);
      for (const c of dark) {
        const outside =
          c.y + c.h! <= 62 || c.y >= 62 + layout.h || c.x + c.w! <= 100 || c.x >= 100 + layout.w;
        expect(outside, tail).toBe(true);
      }
    }
  });

  it('fades as a whole and puts the alpha back', () => {
    const { r, calls, ctx } = fakeRenderer();
    drawBubble(r, 0, 0, layout, { alpha: 0.5 });
    expect(calls.length).toBeGreaterThan(0);
    expect(calls.every((c) => c.alpha === 0.5)).toBe(true);
    expect(ctx.globalAlpha).toBe(1);
    const gone = fakeRenderer();
    drawBubble(gone.r, 0, 0, layout, { alpha: 0 });
    expect(gone.calls).toEqual([]);
  });
});
