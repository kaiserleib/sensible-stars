import { afterEach, describe, expect, it, vi } from 'vitest';
import { isSnesColor } from '../gfx/palette';
import type { Renderer } from '../gfx/renderer';
import {
  drawNight,
  SHOOT_MAX_GAP,
  SHOOT_MIN_GAP,
  SHOOT_TIME,
  shootingAt,
  shootingTime,
  SILL_H,
  STAR_COUNT,
  starAt,
  starTwinkles,
  type Shooting,
} from './night';

type Rect = [number, number, number, number, string];

/** A renderer that only records its rects. */
function recorder(height: number): { r: Renderer; rects: Rect[] } {
  const rects: Rect[] = [];
  const o = {
    width: 240,
    height,
    offsetY: 16,
    shakeX: 2,
    shakeY: 3,
    rect(x: number, y: number, w: number, h: number, color: string): void {
      // What a real renderer would do with the offsets, so a leak shows up.
      rects.push([x + o.shakeX, y + o.offsetY + o.shakeY, w, h, color]);
    },
    sprite(): void {},
    text(): void {},
    circle(): void {},
  };
  const r = o as unknown as Renderer;
  return { r, rects };
}

/** True if every pixel of a `height`-tall buffer is covered by some rect. */
function covered(rects: readonly Rect[], height: number): boolean {
  const rows = new Uint8Array(height);
  for (const [x, y, w, h] of rects) {
    if (x > 0 || x + w < 240) continue;
    for (let i = Math.max(0, y); i < Math.min(height, y + h); i++) rows[i] = 1;
  }
  return rows.every((v) => v === 1);
}

afterEach(() => vi.restoreAllMocks());

describe('drawNight', () => {
  it('draws the same sky on two calls and never asks Math.random', () => {
    const random = vi.spyOn(Math, 'random');
    const a = recorder(400);
    const b = recorder(400);
    drawNight(a.r, 7.25);
    drawNight(b.r, 7.25);
    expect(a.rects).toEqual(b.rects);
    expect(a.rects.length).toBeGreaterThan(60);
    expect(random).not.toHaveBeenCalled();
  });

  it('keeps every star where it was as time passes', () => {
    const at = (t: number) => {
      const s = recorder(520);
      drawNight(s.r, t);
      // Single pixels are star centres (and a shooting star's head, which t avoids here).
      return s.rects.filter((q) => q[2] === 1 && q[3] === 1).map((q) => `${q[0]},${q[1]}`);
    };
    expect(at(0)).toEqual(at(13.7));
    expect(at(0).length).toBe(STAR_COUNT);
  });

  it('fills the buffer at every height from 400 to 520, ignoring playfield offsets', () => {
    for (const h of [400, 437, 480, 520]) {
      const s = recorder(h);
      drawNight(s.r, 1);
      expect(covered(s.rects, h), `height ${h}`).toBe(true);
      expect(s.r.offsetY).toBe(16);
      expect(s.r.shakeX).toBe(2);
      for (const q of s.rects) {
        expect(q[1] + q[3]).toBeLessThanOrEqual(h + 1);
        expect(isSnesColor(q[4]), q[4]).toBe(true);
      }
    }
  });

  it('shows about 70 stars on the shortest screen, a tenth of them twinkling', () => {
    const p = { x: 0, y: 0 };
    let short = 0;
    let twinkling = 0;
    for (let i = 0; i < STAR_COUNT; i++) {
      starAt(i, p);
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.x).toBeLessThan(240);
      if (p.y < 400) short++;
      if (starTwinkles(i)) twinkling++;
    }
    expect(short).toBeGreaterThanOrEqual(60);
    expect(short).toBeLessThanOrEqual(80);
    expect(twinkling).toBe(Math.ceil(STAR_COUNT / 10));
  });

  it('adds the sill along the bottom 24 px when asked', () => {
    const plain = recorder(400);
    const sill = recorder(400);
    drawNight(plain.r, 2);
    drawNight(sill.r, 2, { sill: true });
    const extra = sill.rects.slice(plain.rects.length);
    expect(extra.length).toBeGreaterThan(5);
    for (const q of extra) expect(q[1]).toBeGreaterThanOrEqual(400 - SILL_H);
  });
});

describe('the shooting star', () => {
  it('comes every 40 to 90 seconds and moves slowly', () => {
    const s: Shooting = { k: 0, x: 0, y: 0, dir: 1 };
    let prev = 0;
    for (let k = 0; k < 20; k++) {
      const at = shootingTime(k);
      const gap = at - prev;
      expect(gap).toBeGreaterThanOrEqual(SHOOT_MIN_GAP);
      expect(gap).toBeLessThanOrEqual(SHOOT_MAX_GAP);
      prev = at;
      expect(shootingAt(at - 0.01, s)).toBe(false);
      expect(shootingAt(at, s)).toBe(true);
      expect(s.k).toBe(k);
      const x0 = s.x;
      const y0 = s.y;
      expect(shootingAt(at + 1, s)).toBe(true);
      expect(Math.hypot(s.x - x0, s.y - y0)).toBeLessThanOrEqual(120);
      expect(shootingAt(at + SHOOT_TIME + 0.01, s)).toBe(false);
    }
    // The clock can be wound back (the gallery loops it).
    expect(shootingAt(shootingTime(0) + 0.1, s)).toBe(true);
    expect(s.k).toBe(0);
  });
});
