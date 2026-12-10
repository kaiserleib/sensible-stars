import { DUSK, GOLD, NIGHT, PAPER, PLUM } from '../gfx/palette';
import type { Renderer } from '../gfx/renderer';
import type { MenuItem } from './menu';
import {
  clampRows,
  drawCardSprite,
  READING_LINE_H,
  rowsHeight,
  wrapRows,
  type CardSprite,
} from './reading';

export const OPTION_X = 12;
export const OPTION_W = 216;
export const OPTION_H = 30;
export const OPTION_GAP = 3;
/** Left and right padding: 216 → the 196 px an option's text is measured at. */
export const OPTION_PAD = 10;
export const OPTION_MAX_LINES = 2;

const SPRITE_GAP = 5;

/**
 * `idle` and `pressed` while choosing; in feedback `right` is the answer, `wrong` the one
 * picked in error and `dim` the rest; `locked` can't be chosen yet.
 */
export type OptionState = 'idle' | 'pressed' | 'right' | 'wrong' | 'dim' | 'locked';

export interface OptionRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface Look {
  body: string;
  edge: string;
  text: string;
}

// docs/art-direction.md → "Sprite sizes". Wrong is dusk, never red.
export const OPTION_LOOKS: Readonly<Record<OptionState, Look>> = {
  idle: { body: PLUM.dark, edge: PLUM.light, text: PAPER.light },
  pressed: { body: PLUM.base, edge: PLUM.hot, text: PAPER.hot },
  right: { body: GOLD.dark, edge: GOLD.light, text: GOLD.hot },
  wrong: { body: DUSK.dark, edge: DUSK.base, text: DUSK.light },
  dim: { body: PLUM.outline, edge: PLUM.dark, text: DUSK.light },
  locked: { body: NIGHT.dark, edge: DUSK.dark, text: DUSK.base },
};

export interface OptionOpts {
  /** Drawn at the left, vertically centred; the text wraps in what is left. */
  sprite?: string | CardSprite;
  /** Default left. Centre is for one-word buttons (CONTINUE). */
  align?: 'left' | 'center';
}

const textScratch: { color: string; shadow: boolean; align: 'left' | 'center' } = {
  color: PAPER.light,
  shadow: false,
  align: 'left',
};

/** One option (or a button in the option style): at most two wrapped lines, centred vertically. */
export function drawOption(
  r: Renderer,
  rect: Readonly<OptionRect>,
  text: string,
  state: OptionState,
  opts?: OptionOpts,
): void {
  const look = OPTION_LOOKS[state];
  // A pressed option sits 1 px lower, like a menu item.
  const y = rect.y + (state === 'pressed' ? 1 : 0);
  r.rect(rect.x, y, rect.w, rect.h, look.edge);
  r.rect(rect.x + 1, y + 1, rect.w - 2, rect.h - 2, look.body);

  let left = rect.x + OPTION_PAD;
  let width = rect.w - OPTION_PAD * 2;
  const spr = typeof opts?.sprite === 'string' ? { id: opts.sprite } : opts?.sprite;
  if (spr) {
    const scale = Math.max(1, Math.floor(spr.scale ?? 1));
    const box = (spr.size ?? 9) * scale;
    // Glyphs are white line art: without a tint of its own a sprite takes the text color
    // only when the option is not in its usual state, so icons dim along with their row.
    const tint = spr.tint ?? (state === 'idle' || state === 'pressed' ? undefined : look.text);
    drawCardSprite(r, spr.id, left + box / 2, y + rect.h / 2, scale, tint, spr.frame ?? 0);
    left += box + SPRITE_GAP;
    width -= box + SPRITE_GAP;
  }

  const rows = clampRows(wrapRows(text, width), OPTION_MAX_LINES, width);
  const align = opts?.align ?? 'left';
  textScratch.color = look.text;
  textScratch.align = align;
  const tx = align === 'center' ? left + Math.floor(width / 2) : left;
  const ty = y + Math.floor((rect.h - rowsHeight(rows.length)) / 2);
  for (let i = 0; i < rows.length; i++) {
    r.text(rows[i] as string, tx, ty + i * READING_LINE_H, textScratch);
  }
}

export interface OptionRectOpts {
  x?: number;
  w?: number;
  h?: number;
  gap?: number;
}

/**
 * The reading layout's option rows from `top` down: 216×30 with 3 px gaps, at x 12. Each
 * has an id (`option.0`…), so the result is also a `Menu`'s item list.
 */
export function optionRects(count: number, top: number, opts?: OptionRectOpts): MenuItem[] {
  const x = opts?.x ?? OPTION_X;
  const w = opts?.w ?? OPTION_W;
  const h = opts?.h ?? OPTION_H;
  const gap = opts?.gap ?? OPTION_GAP;
  const out: MenuItem[] = [];
  for (let i = 0; i < count; i++) out.push({ id: `option.${i}`, x, y: top + i * (h + gap), w, h });
  return out;
}
