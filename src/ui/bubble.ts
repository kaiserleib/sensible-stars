// Vesper's speech bubble: a paper panel with a small tail, sized to its words, which can
// type in. Pure layout plus drawing, so a reading and a menu can each run it on their own clock.
import { LIMITS } from '../content/limits';
import { measure } from '../gfx/font';
import { NIGHT, PAPER } from '../gfx/palette';
import type { Renderer, TextOpts } from '../gfx/renderer';
import { wrapText } from '../gfx/wrap';

/** Characters typed per second. */
export const TYPE_RATE = 60;
/** Text inset from the panel's left and right edges (the 1 px edge included), and from top and bottom. */
export const BUBBLE_PAD_X = 4;
export const BUBBLE_PAD_Y = 5;
/** The `ui` font's row pitch and glyph cell. */
export const BUBBLE_ROW_H = 10;
const GLYPH_H = 8;
/** How far the tail reaches past the panel's edge. */
export const BUBBLE_TAIL_LEN = 3;
/** The narrowest panel: room for the tail and a corner either side of it. */
export const BUBBLE_MIN_W = 24;
/** The tail keeps this far from a corner. */
const TAIL_MARGIN = 4;

export interface BubbleLayout {
  /** The wrapped words. */
  rows: readonly string[];
  /** Characters in `rows`: the spaces that became row breaks don't count. */
  chars: number;
  /** The panel's size, without its tail. */
  w: number;
  h: number;
}

/**
 * Wraps `text` and sizes the panel around it. `maxWidth` is the width the words wrap at
 * (the panel is `2 * BUBBLE_PAD_X` wider); at the default, the width Vesper's lines are
 * measured at, every legal line is at most three rows.
 */
export function layoutBubble(text: string, maxWidth: number = LIMITS.vesper.width): BubbleLayout {
  const rows = wrapText(text, maxWidth);
  let chars = 0;
  let widest = 0;
  for (const row of rows) {
    chars += row.length;
    widest = Math.max(widest, measure(row));
  }
  return {
    rows,
    chars,
    w: Math.max(BUBBLE_MIN_W, widest + 2 * BUBBLE_PAD_X),
    h: (rows.length - 1) * BUBBLE_ROW_H + GLYPH_H + 2 * BUBBLE_PAD_Y,
  };
}

/** Seconds a line of `chars` characters takes to type in. */
export function typeTime(chars: number, rate = TYPE_RATE): number {
  return chars / rate;
}

/** Characters showing `elapsed` seconds after the line began. */
export function typedChars(chars: number, elapsed: number, rate = TYPE_RATE): number {
  if (elapsed <= 0) return 0;
  // The epsilon keeps a tick-summed clock (0.1 + 0.2 style) from landing one short.
  return Math.min(chars, Math.floor(elapsed * rate + 1e-6));
}

export type BubbleTail = 'up' | 'down' | 'left' | 'right' | 'none';

export interface BubbleOpts {
  /** Characters of the line to show: the typed-in reveal. Default: all of them. */
  chars?: number;
  /** 0..1, for fading the whole bubble. Default 1. */
  alpha?: number;
  /** Which edge the tail leaves from, toward whoever is speaking. Default `up`. */
  tail?: BubbleTail;
  /** Where along that edge, in px from the panel's left (or top). Default: the middle. */
  tailAt?: number;
}

const TEXT: TextOpts = { color: NIGHT.dark, shadow: false };

// The row being typed is cut once per character, not once per frame.
let cutFrom = '';
let cutAt = -1;
let cut = '';

function partial(row: string, n: number): string {
  if (row !== cutFrom || n !== cutAt) {
    cutFrom = row;
    cutAt = n;
    cut = row.slice(0, n);
  }
  return cut;
}

/** One slice of the tail: `out` px beyond the edge (0 = the edge itself), `half` px either side of `at`. */
function slice(
  r: Renderer,
  side: BubbleTail,
  x: number,
  y: number,
  l: BubbleLayout,
  at: number,
  out: number,
  half: number,
  color: string,
): void {
  const len = half * 2 + 1;
  if (side === 'up') r.rect(x + at - half, y - out, len, 1, color);
  else if (side === 'down') r.rect(x + at - half, y + l.h - 1 + out, len, 1, color);
  else if (side === 'left') r.rect(x - out, y + at - half, 1, len, color);
  else if (side === 'right') r.rect(x + l.w - 1 + out, y + at - half, 1, len, color);
}

/**
 * The bubble with its panel's top-left at (x, y): `PAPER.light` with a 1 px `PAPER.dark`
 * edge, a tail on one side, and the first `opts.chars` characters of the line.
 */
export function drawBubble(
  r: Renderer,
  x: number,
  y: number,
  layout: BubbleLayout,
  opts?: BubbleOpts,
): void {
  const alpha = opts?.alpha ?? 1;
  if (alpha <= 0) return;
  const ctx = r.ctx;
  if (alpha < 1) ctx.globalAlpha = alpha;

  r.rect(x, y, layout.w, layout.h, PAPER.dark);
  r.rect(x + 1, y + 1, layout.w - 2, layout.h - 2, PAPER.light);

  const side = opts?.tail ?? 'up';
  if (side !== 'none') {
    const edge = side === 'up' || side === 'down' ? layout.w : layout.h;
    const mid = Math.floor(edge / 2);
    const want = Math.round(opts?.tailAt ?? mid);
    const at =
      edge < 2 * TAIL_MARGIN + 1
        ? mid
        : Math.max(TAIL_MARGIN, Math.min(edge - 1 - TAIL_MARGIN, want));
    // An edge-coloured wedge, then the paper one pixel inside it, which also opens the panel's edge.
    for (let i = 1; i <= BUBBLE_TAIL_LEN; i++) {
      slice(r, side, x, y, layout, at, i, BUBBLE_TAIL_LEN - i, PAPER.dark);
    }
    slice(r, side, x, y, layout, at, 0, 1, PAPER.light);
    slice(r, side, x, y, layout, at, 1, 1, PAPER.light);
    slice(r, side, x, y, layout, at, 2, 0, PAPER.light);
  }

  let left = opts?.chars ?? Infinity;
  const rows = layout.rows;
  for (let i = 0; i < rows.length && left > 0; i++) {
    const row = rows[i] as string;
    const shown = left >= row.length ? row : partial(row, Math.floor(left));
    r.text(shown, x + BUBBLE_PAD_X, y + BUBBLE_PAD_Y + i * BUBBLE_ROW_H, TEXT);
    left -= row.length;
  }
  if (alpha < 1) ctx.globalAlpha = 1;
}
