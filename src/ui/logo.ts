// The title logo: the app's name in the big-text helper, one word per line, in a gold
// band ramp, with a small four-point star up and to the right of the last line.
// `logoCanvas()` returns one canvas, because the ad tools compose with it.
import { GAME_TITLE } from '../config';
import { GOLD, UI } from '../gfx/palette';
import type { Renderer } from '../gfx/renderer';
import { BANDS_GOLD, bigTextCanvas } from './draw';

export const LOGO_SCALE = 3;
const LINE_GAP = 2;

/** One line per word, so a two-word name stacks instead of overflowing 240 px. */
export function logoLines(title: string = GAME_TITLE): string[] {
  return title.split(/\s+/).filter((w) => w.length > 0);
}

/** The star's arms reach this far from its centre pixel. */
export const LOGO_STAR_R = 5;

/**
 * A four-point star centred on (cx, cy): long thin arms, a 3×3 heart, a 1 px outline.
 * Drawn straight onto a 2D context so the logo canvas and the gallery share it.
 */
export function drawLogoStar(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
  const R = LOGO_STAR_R;
  const shape = (dx: number, dy: number, arm: string, heart: string, core: string): void => {
    ctx.fillStyle = arm;
    ctx.fillRect(cx + dx, cy - R + dy, 1, R * 2 + 1);
    ctx.fillRect(cx - R + dx, cy + dy, R * 2 + 1, 1);
    ctx.fillStyle = heart;
    ctx.fillRect(cx - 1 + dx, cy - 2 + dy, 3, 5);
    ctx.fillRect(cx - 2 + dx, cy - 1 + dy, 5, 3);
    ctx.fillStyle = core;
    ctx.fillRect(cx - 1 + dx, cy - 1 + dy, 3, 3);
  };
  const o = UI.borderOuter;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (dx !== 0 || dy !== 0) shape(dx, dy, o, o, o);
    }
  }
  shape(0, 0, GOLD.base, GOLD.light, GOLD.hot);
}

let cached: HTMLCanvasElement | null = null;

/** The whole logo on a transparent canvas (needs a DOM). */
export function logoCanvas(): HTMLCanvasElement {
  if (cached) return cached;
  const lines = logoLines().map((text) => bigTextCanvas(text, LOGO_SCALE, BANDS_GOLD));
  const c = document.createElement('canvas');
  c.width = Math.max(1, ...lines.map((l) => l.width));
  c.height = Math.max(
    1,
    lines.reduce((h, l) => h + l.height + LINE_GAP, -LINE_GAP),
  );
  const ctx = c.getContext('2d');
  let y = 0;
  let lastX = 0;
  let lastY = 0;
  let lastW = c.width;
  for (const l of lines) {
    lastX = Math.round((c.width - l.width) / 2);
    lastY = y;
    lastW = l.width;
    ctx?.drawImage(l, lastX, y);
    y += l.height + LINE_GAP;
  }
  // The star sits beside the last word when a longer word above leaves room for it.
  const starX = lastX + lastW + LOGO_STAR_R + 3;
  if (ctx && lines.length > 1 && starX + LOGO_STAR_R + 1 < c.width) {
    drawLogoStar(ctx, starX, lastY + LOGO_STAR_R + 3);
  }
  cached = c;
  return c;
}

/** Draws the logo with its top at buffer `y`, centred on `cx`. */
export function drawLogo(r: Renderer, cx: number, y: number): void {
  const c = logoCanvas();
  r.ctx.drawImage(c, Math.round(cx - c.width / 2), Math.round(y));
}
