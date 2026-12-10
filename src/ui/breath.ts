// The journal's minute of breathing: a Moon that fills on the in-breath and empties on the
// out-breath. `breathAt` is the clock, `drawBreath` the picture; nothing else moves.
import { JOURNAL_TEXT } from '../content/journal';
import { JOURNAL } from '../content/timing';
import { DUSK, NIGHT, PAPER } from '../gfx/palette';
import type { Renderer } from '../gfx/renderer';

export interface Breath {
  /** Which breath, 0-based; `JOURNAL.breaths - 1` once done. */
  index: number;
  phase: 'in' | 'out';
  /** 0..1 through this in-breath or out-breath. */
  p: number;
  /** How much of the Moon is lit, 0..1. */
  lit: number;
  done: boolean;
}

/** One breath, in and out, in seconds. */
export const BREATH_CYCLE = JOURNAL.inhale + JOURNAL.exhale;
/** The whole exercise, in seconds. */
export const BREATH_TOTAL = JOURNAL.breaths * BREATH_CYCLE;

const scratch: Breath = { index: 0, phase: 'in', p: 0, lit: 0, done: false };

/**
 * Where the breathing is `t` seconds in. With no `out`, returns a shared scratch object:
 * read it before the next call.
 */
export function breathAt(t: number, out: Breath = scratch): Breath {
  if (!(t > 0)) {
    out.index = 0;
    out.phase = 'in';
    out.p = 0;
    out.lit = 0;
    out.done = false;
    return out;
  }
  if (t >= BREATH_TOTAL) {
    out.index = JOURNAL.breaths - 1;
    out.phase = 'out';
    out.p = 1;
    out.lit = 0;
    out.done = true;
    return out;
  }
  const index = Math.floor(t / BREATH_CYCLE);
  const within = t - index * BREATH_CYCLE;
  out.index = index;
  out.done = false;
  if (within < JOURNAL.inhale) {
    out.phase = 'in';
    out.p = within / JOURNAL.inhale;
    out.lit = out.p;
  } else {
    out.phase = 'out';
    out.p = (within - JOURNAL.inhale) / JOURNAL.exhale;
    out.lit = 1 - out.p;
  }
  return out;
}

/**
 * The sound for the turn of the breath crossed going from `prev` to `t` seconds, or null.
 * Start `prev` below zero so the first in-breath sounds too.
 */
export function breathTurn(prev: number, t: number): 'breath_in' | 'breath_out' | null {
  if (t < 0 || t >= BREATH_TOTAL || t <= prev) return null;
  const start = Math.floor(t / BREATH_CYCLE) * BREATH_CYCLE;
  const turn = start + JOURNAL.inhale;
  if (t >= turn) return prev < turn ? 'breath_out' : null;
  return prev < start ? 'breath_in' : null;
}

/** The words under the Moon at `t`. */
export function breathLine(t: number): string {
  const b = breathAt(t);
  return JOURNAL_TEXT.breath[b.done ? 2 : b.phase === 'in' ? 0 : 1];
}

const DOT_GAP = 9;

/**
 * The Moon centred on (cx, cy): the light comes in from the right on the in-breath and
 * leaves to the left on the out-breath, as the real one does over a month. Rows of whole
 * pixels with an elliptical terminator; no anti-aliasing. Under it, the breath's line and
 * one dot for each breath.
 */
export function drawBreath(r: Renderer, cx: number, cy: number, radius: number, t: number): void {
  const b = breathAt(t);
  const rad = Math.max(4, Math.floor(radius));
  // The terminator's x on the widest row, as a share of the radius: 1 (nothing lit) to -1.
  const k = Math.cos(Math.PI * b.lit);
  const waxing = b.phase === 'in';
  for (let dy = -rad; dy <= rad; dy++) {
    const half = Math.floor(Math.sqrt(rad * rad - dy * dy) + 0.5);
    if (half <= 0 && Math.abs(dy) === rad) continue;
    const x0 = cx - half;
    const w = half * 2 + 1;
    const y = cy + dy;
    r.rect(x0, y, w, 1, NIGHT.light);
    // The terminator is an ellipse: on every row it sits the same share of the way across.
    const lit = Math.round((w * (1 - k)) / 2);
    if (lit <= 0) continue;
    // Lit from the right while waxing; the dark follows from the right while waning.
    r.rect(waxing ? x0 + w - lit : x0, y, lit, 1, PAPER.light);
  }

  const lineY = cy + rad + 14;
  r.text(breathLine(t), cx, lineY, { align: 'center', color: PAPER.light });

  const n = JOURNAL.breaths;
  const dotsX = cx - Math.floor(((n - 1) * DOT_GAP) / 2);
  const dotsY = lineY + 18;
  for (let i = 0; i < n; i++) {
    const past = b.done || i < b.index;
    const now = !b.done && i === b.index;
    r.rect(dotsX + i * DOT_GAP - 1, dotsY, 3, 3, past ? PAPER.light : now ? PAPER.base : DUSK.base);
  }
}
