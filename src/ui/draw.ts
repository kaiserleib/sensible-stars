import { drawText, getFont, measure } from '../gfx/font';
import { DUSK, GOLD as GOLD_RAMP, PAPER, PLUM, ROSE, TEAL, UI } from '../gfx/palette';
import type { ColorRamp } from '../gfx/palette';
import type { Renderer } from '../gfx/renderer';
import { getCompiled } from '../gfx/spriteCache';
import { drawCursor, drawWindow } from '../gfx/ui';
import type { MenuItem } from './menu';
import { drawNight } from './night';

export { drawNight, drawSill, SILL_H, type NightOpts } from './night';

export const TEXT = UI.text;
export const DIM = UI.textDim;
export const GOLD = UI.textGold;
/** A button's label when it is not the focused one. */
export const ITEM = PAPER.base;

/** Darkens everything drawn so far (overlays over a frozen scene). */
export function dim(r: Renderer, alpha = 0.6): void {
  const ctx = r.ctx;
  ctx.globalAlpha = alpha;
  ctx.fillStyle = UI.borderOuter;
  ctx.fillRect(0, 0, r.width, r.height);
  ctx.globalAlpha = 1;
}

/**
 * Overlay window (see `drawWindow`). (x, y, w, h) is the outer box. `accent` re-tints
 * the border with that ramp's `light`; leave it out for the usual plum.
 */
export function drawPanel(
  r: Renderer,
  x: number,
  y: number,
  w: number,
  h: number,
  accent?: ColorRamp,
): void {
  drawWindow(r, x, y, w, h, accent ? accent.light : UI.border);
}

/** Space a left-aligned label leaves for the cursor on the focused row. */
const LABEL_X = 13;

/** The bar behind the focused item, with the menu arrow at its left. Steady: `t` only leans the arrow. */
export function drawSelectBar(
  r: Renderer,
  x: number,
  y: number,
  w: number,
  h: number,
  t: number,
): void {
  r.rect(x, y, w, h, PLUM.light);
  r.rect(x + 1, y + 1, w - 2, h - 2, UI.select);
  drawCursor(r, x + 9, y + Math.floor(h / 2), t);
}

/** An option's plate: a body with a 1 px edge. */
function drawPlate(
  r: Renderer,
  x: number,
  y: number,
  w: number,
  h: number,
  body: string,
  edge: string,
): void {
  r.rect(x, y, w, h, edge);
  r.rect(x + 1, y + 1, w - 2, h - 2, body);
}

export interface ButtonOpts {
  focused: boolean;
  pressed?: boolean;
  /** Seconds, for the selection bar's pulse. */
  t: number;
  color?: string;
  disabled?: boolean;
  /** Drawn right-aligned inside the button (settings rows). */
  value?: string;
  valueColor?: string;
  /** No plate behind an unfocused item (lists drawn straight on a backdrop). */
  bare?: boolean;
}

/** Vertical position of ui-font text centred in a box `h` tall. */
export function textY(y: number, h: number): number {
  return y + Math.floor((h - 8) / 2);
}

/**
 * A menu item in the option look: `PLUM.dark` body with a `PLUM.light` edge, the select
 * bar when focused, `PLUM.base` and a 1 px settle while pressed, `DUSK` when disabled.
 */
export function drawButton(r: Renderer, it: MenuItem, label: string, o: ButtonOpts): void {
  const p = o.pressed && !o.disabled ? 1 : 0;
  const y = it.y + p;
  if (o.disabled) {
    if (!o.bare) drawPlate(r, it.x, y, it.w, it.h, DUSK.dark, DUSK.base);
  } else if (o.focused) {
    drawSelectBar(r, it.x, y, it.w, it.h, o.t);
  } else if (o.pressed) {
    drawPlate(r, it.x, y, it.w, it.h, PLUM.base, PLUM.light);
  } else if (!o.bare) {
    drawPlate(r, it.x, y, it.w, it.h, PLUM.dark, PLUM.light);
  }
  const color = o.disabled ? DIM : (o.color ?? (o.focused || o.pressed ? PAPER.hot : ITEM));
  const ty = textY(y, it.h);
  if (o.value === undefined) {
    r.text(label, it.x + it.w / 2, ty, { align: 'center', color });
    return;
  }
  r.text(label, it.x + LABEL_X, ty, { color });
  r.text(o.value, it.x + it.w - 8, ty, { align: 'right', color: o.valueColor ?? color });
}

/** Where a slider row's pips sit: the right part of the item. */
export function pipRect(it: MenuItem, total: number): { x: number; w: number; pw: number } {
  const pw = 9;
  const w = total * pw + (total - 1) * 2;
  return { x: it.x + it.w - 8 - w, w, pw };
}

/** A settings row whose value is `lit` of `total` pips. */
export function drawPipRow(
  r: Renderer,
  it: MenuItem,
  label: string,
  lit: number,
  total: number,
  o: ButtonOpts,
): void {
  drawButton(r, it, label, { ...o, value: '' });
  const p = o.pressed ? 1 : 0;
  const s = pipRect(it, total);
  const y = it.y + p + Math.floor(it.h / 2) - 4;
  for (let i = 0; i < total; i++) {
    const x = s.x + i * (s.pw + 2);
    const on = i < lit;
    r.rect(x, y, s.pw, 8, UI.barBack);
    if (!on) continue;
    r.rect(x + 1, y + 1, s.pw - 2, 6, o.focused ? PAPER.light : UI.barFill);
    r.rect(x + 1, y + 1, s.pw - 2, 1, o.focused ? PAPER.hot : UI.barHigh);
  }
}

/** Draws a sprite frame scaled by an integer, centred on its anchor. */
export function drawSpriteScaled(
  r: Renderer,
  id: string,
  x: number,
  y: number,
  scale: number,
  frame = 0,
): void {
  const c = getCompiled(id);
  if (!c) return;
  const f = ((Math.floor(frame) % c.frames) + c.frames) % c.frames;
  const dx = Math.round(x + r.shakeX) - c.ox * scale;
  const dy = Math.round(y + r.offsetY + r.shakeY) - c.oy * scale;
  r.ctx.drawImage(c.sheet, f * c.w, 0, c.w, c.h, dx, dy, c.w * scale, c.h * scale);
}

const bigCache = new Map<string, HTMLCanvasElement>();

/** Top-to-bottom color bands for headings. Headings are gold; the others are for accents. */
export const BANDS_GOLD: readonly string[] = rampBands(GOLD_RAMP);
export const BANDS_PAPER: readonly string[] = rampBands(PAPER);
export const BANDS_TEAL: readonly string[] = rampBands(TEAL);
export const BANDS_ROSE: readonly string[] = rampBands(ROSE);
/** Scaffold names, kept for callers: there is no cyan or pink in this app. */
export const BANDS_CYAN = BANDS_TEAL;
export const BANDS_PINK = BANDS_ROSE;

export function rampBands(a: ColorRamp): readonly string[] {
  return [a.hot, a.light, a.base, a.dark];
}

/** `str` scaled up with banded colors and a 1 px outline, cached. 1 px larger than the text all round. */
export function bigTextCanvas(
  str: string,
  scale: number,
  bands: readonly string[],
  outline: string = UI.borderOuter,
): HTMLCanvasElement {
  const key = `${str}|${scale}|${outline}|${bands.join()}`;
  let c = bigCache.get(key);
  if (c) return c;
  const f = getFont('ui');
  const w = Math.max(1, measure(str) * scale);
  const h = f.cellH * scale;
  const face = document.createElement('canvas');
  face.width = w;
  face.height = h;
  const fctx = face.getContext('2d');
  c = document.createElement('canvas');
  c.width = w + 2;
  c.height = h + 2;
  const ctx = c.getContext('2d');
  if (!fctx || !ctx) return c;
  fctx.imageSmoothingEnabled = false;
  ctx.imageSmoothingEnabled = false;
  for (let oy = 0; oy <= 2; oy++) {
    for (let ox = 0; ox <= 2; ox++) {
      if (ox === 1 && oy === 1) continue;
      drawText(ctx, str, ox, oy, { scale, shadow: false, color: outline });
    }
  }
  drawText(fctx, str, 0, 0, { scale, shadow: false, color: '#ffffff' });
  // source-atop, not source-in: the latter erases everything outside each band's rect.
  fctx.globalCompositeOperation = 'source-atop';
  // Caps sit in rows 1..6 of the 8 px cell; band across those.
  const top = scale;
  const capH = 6 * scale;
  for (let i = 0; i < bands.length; i++) {
    const y0 = i === 0 ? 0 : top + Math.floor((i * capH) / bands.length);
    const y1 = i === bands.length - 1 ? h : top + Math.floor(((i + 1) * capH) / bands.length);
    fctx.fillStyle = bands[i] as string;
    fctx.fillRect(0, y0, w, y1 - y0);
  }
  ctx.drawImage(face, 1, 1);
  if (bigCache.size > 64) bigCache.clear();
  bigCache.set(key, c);
  return c;
}

/** Scaled-up heading with a banded vertical gradient and a 1 px outline, centred on `cx`. */
export function drawBigText(
  r: Renderer,
  str: string,
  cx: number,
  y: number,
  scale: number,
  bands: readonly string[],
  outline: string = UI.borderOuter,
): void {
  const c = bigTextCanvas(str, scale, bands, outline);
  r.ctx.drawImage(c, Math.round(cx - c.width / 2), Math.round(y + r.offsetY) - 1);
}

export function bigTextWidth(str: string, scale: number): number {
  return measure(str) * scale + 2;
}

/** The backdrop of every full-screen menu: the night sky. `t` in seconds. */
export function drawBackdrop(r: Renderer, t: number): void {
  drawNight(r, t);
}
