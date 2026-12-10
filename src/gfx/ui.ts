import { UI } from './palette';
import type { Renderer } from './renderer';
import { defineSprite } from './sprite';

/**
 * A menu window: flat `NIGHT.dark` body, a 1 px `PLUM.light` border and 1 px of
 * `NIGHT.outline` outside it, with the outer corners cut. (x, y, w, h) is the outer box.
 * Min 6×6. `border` re-tints the inner line.
 */
export function drawWindow(
  r: Renderer,
  x: number,
  y: number,
  w: number,
  h: number,
  border: string = UI.border,
): void {
  x = Math.round(x);
  y = Math.round(y);
  w = Math.max(6, Math.round(w));
  h = Math.max(6, Math.round(h));
  const outer = UI.borderOuter;
  r.rect(x + 1, y, w - 2, h, outer);
  r.rect(x, y + 1, w, h - 2, outer);
  r.rect(x + 1, y + 1, w - 2, h - 2, border);
  r.rect(x + 2, y + 2, w - 4, h - 4, UI.windowTop);
}

defineSprite('ui_cursor', {
  palette: { o: UI.borderOuter, w: UI.cursor, g: UI.textDim },
  frames: [
    `
    oo.....
    owo....
    owwo...
    owwgo..
    owgo...
    ogo....
    oo.....`,
  ],
  anchor: { x: 5, y: 3 },
});

/**
 * Menu arrow whose tip sits at (x, y): pass the left edge of the item it points at.
 * It leans in and out once a second with `t` (seconds); it never blinks.
 */
export function drawCursor(r: Renderer, x: number, y: number, t: number): void {
  const nudge = Math.floor(t) % 2;
  r.sprite('ui_cursor', x - 1 - nudge, y);
}

export interface BarOpts {
  fill?: string;
  highlight?: string;
  back?: string;
  border?: string;
}

/** Horizontal meter with a 1 px border; the fill gets a highlight row on top. */
export function drawBar(
  r: Renderer,
  x: number,
  y: number,
  w: number,
  h: number,
  value: number,
  max: number,
  opts?: BarOpts,
): void {
  x = Math.round(x);
  y = Math.round(y);
  w = Math.round(w);
  h = Math.round(h);
  r.rect(x, y, w, h, opts?.border ?? UI.borderOuter);
  r.rect(x + 1, y + 1, w - 2, h - 2, opts?.back ?? UI.barBack);
  const t = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;
  const fw = Math.round((w - 2) * t);
  if (fw <= 0) return;
  r.rect(x + 1, y + 1, fw, h - 2, opts?.fill ?? UI.barFill);
  if (h > 3) r.rect(x + 1, y + 1, fw, 1, opts?.highlight ?? UI.barHigh);
}
