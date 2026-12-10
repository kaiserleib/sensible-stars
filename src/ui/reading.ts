import type { FontId } from '../gfx/font';
import { measure } from '../gfx/font';
import { NIGHT, PAPER, PLUM } from '../gfx/palette';
import type { Renderer } from '../gfx/renderer';
import { getCompiled } from '../gfx/spriteCache';
import { wrapText } from '../gfx/wrap';

/** Baseline-to-baseline distance for `ui` text on a card (docs/art-direction.md → Typography). */
export const READING_LINE_H = 10;
/** The card's width in the reading layout. */
export const CARD_W = 216;
/** From the card's left edge to its text: 1 px edge, the 2 px band, and air either side of it. */
export const CARD_TEXT_X = 8;
/** Card width minus text width: 216 → the 204 px the content limits are measured at. */
export const CARD_TEXT_INSET = 12;

const UI_CAP_H = 8;
const PAD_Y = 6;
const LABEL_H = 8;
const PART_GAP = 6;
const HEADER_GAP = 5;
const BAND_X = 4;
const BAND_W = 2;
const SPRITE_GAP = 6;

export type ReadingPartId = 'body' | 'affirmation' | 'smallThing';

export const READING_LABELS: Readonly<Record<ReadingPartId, string>> = {
  body: 'TRADITION SAYS',
  affirmation: 'SAY IT',
  smallThing: 'THE SMALL THING',
};

/** A sprite in a card's header or at the front of an option. */
export interface CardSprite {
  id: string;
  /** Integer upscale. Default 2 on a card, 1 in an option. */
  scale?: number;
  /** One-color glyphs are drawn white, so give them a color. Left out, the sprite keeps its own. */
  tint?: string;
  frame?: number;
  /** The sprite's unscaled cell size, for layout (which never touches a canvas). Default 9. */
  size?: number;
}

export interface ReadingParts {
  title?: string;
  sprite?: string | CardSprite;
  body: string;
  affirmation?: string;
  smallThing?: string;
  /** Replaces a part's label. An empty string leaves the label row out and keeps the band. */
  labels?: Partial<Record<ReadingPartId, string>>;
}

export interface ReadingBlock {
  part: ReadingPartId;
  label: string;
  /** Top of the part (its label, or its text when there is no label), from the card's top. */
  y: number;
  /** Top of the first text row, from the card's top. */
  textY: number;
  h: number;
  rows: string[];
}

export interface ReadingLayout {
  width: number;
  /** The card's whole height, padding included. */
  height: number;
  /** Text left edge and wrap width, from the card's left. */
  textX: number;
  textW: number;
  titleRows: string[];
  titleX: number;
  titleY: number;
  sprite:
    | (Required<Pick<CardSprite, 'id' | 'scale' | 'frame'>> & {
        tint: string | undefined;
        /** Top-left and side of the square the sprite is centred in, from the card's top-left. */
        x: number;
        y: number;
        box: number;
      })
    | null;
  blocks: ReadingBlock[];
}

/** Height of `rows` rows of `ui` text at the card's line height. */
export function rowsHeight(rows: number): number {
  return rows > 0 ? (rows - 1) * READING_LINE_H + UI_CAP_H : 0;
}

/**
 * Lays a reading out on a card `width` px wide. Pure: no canvas. Empty parts are left out,
 * so a facts card is `{ title, sprite, body, labels: { body: '' } }`.
 */
export function layoutReading(parts: ReadingParts, width: number = CARD_W): ReadingLayout {
  const textX = CARD_TEXT_X;
  const textW = width - CARD_TEXT_INSET;
  let y = PAD_Y;

  const spr = typeof parts.sprite === 'string' ? { id: parts.sprite } : parts.sprite;
  let sprite: ReadingLayout['sprite'] = null;
  let titleX = textX;
  let titleRows: string[] = [];
  let titleY = y;
  if (spr) {
    const scale = Math.max(1, Math.floor(spr.scale ?? 2));
    const box = (spr.size ?? 9) * scale;
    sprite = { id: spr.id, scale, frame: spr.frame ?? 0, tint: spr.tint, x: textX, y, box };
    titleX = textX + box + SPRITE_GAP;
  }
  const title = parts.title?.trim() ?? '';
  if (title.length > 0) titleRows = wrapText(title, width - titleX - 4);
  const titleH = rowsHeight(titleRows.length);
  const headerH = Math.max(titleH, sprite ? sprite.box : 0);
  if (headerH > 0) {
    titleY = y + Math.floor((headerH - titleH) / 2);
    y += headerH + HEADER_GAP;
  }

  const blocks: ReadingBlock[] = [];
  const add = (part: ReadingPartId, text: string | undefined): void => {
    const t = text?.trim() ?? '';
    if (t.length === 0) return;
    const rows = wrapText(t, textW);
    const label = parts.labels?.[part] ?? READING_LABELS[part];
    const labelH = label.length > 0 ? LABEL_H : 0;
    const h = labelH + rowsHeight(rows.length);
    if (blocks.length > 0) y += PART_GAP;
    blocks.push({ part, label, y, textY: y + labelH, h, rows });
    y += h;
  };
  add('body', parts.body);
  add('affirmation', parts.affirmation);
  add('smallThing', parts.smallThing);
  if (blocks.length === 0 && headerH > 0) y -= HEADER_GAP;

  return { width, height: y + PAD_Y, textX, textW, titleRows, titleX, titleY, sprite, blocks };
}

/** The bare card: a `PAPER.light` body inside a 1 px `PAPER.dark` edge. */
export function drawPaper(r: Renderer, x: number, y: number, w: number, h: number): void {
  r.rect(x, y, w, h, PAPER.dark);
  r.rect(x + 1, y + 1, w - 2, h - 2, PAPER.light);
}

// Wrapping allocates, and a screen draws the same strings every frame.
const wrapCache = new Map<string, string[]>();

/** `wrapText`, remembered. The rows are shared: don't change them. */
export function wrapRows(text: string, width: number, font: FontId = 'ui'): readonly string[] {
  const key = `${font}|${width}|${text}`;
  let rows = wrapCache.get(key);
  if (!rows) {
    if (wrapCache.size > 256) wrapCache.clear();
    rows = wrapText(text, width, font);
    wrapCache.set(key, rows);
  }
  return rows;
}

/** At most `max` rows; when some are dropped the last one kept ends in "...". */
export function clampRows(
  rows: readonly string[],
  max: number,
  width: number,
  font: FontId = 'ui',
): readonly string[] {
  if (rows.length <= max) return rows;
  const out = rows.slice(0, Math.max(0, max));
  if (out.length === 0) return out;
  let last = out[out.length - 1] as string;
  while (last.length > 0 && measure(last + '...', font) > width) {
    const cut = last.lastIndexOf(' ');
    last = cut > 0 ? last.slice(0, cut) : last.slice(0, -1);
  }
  out[out.length - 1] = last + '...';
  return out;
}

export interface TextBlockOpts {
  /** Default `NIGHT.dark`, the color of text on paper. */
  color?: string;
  /** Within `width`. Default left. */
  align?: 'left' | 'center' | 'right';
  maxLines?: number;
  font?: FontId;
  /** Default off, as on paper. Turn it on for text on the sky. */
  shadow?: boolean;
  /** Default 10 for `ui`, 7 for `small`. */
  lineHeight?: number;
}

const textScratch: {
  color: string;
  align: 'left' | 'center' | 'right';
  shadow: boolean;
  font: FontId;
} = { color: NIGHT.dark, align: 'left', shadow: false, font: 'ui' };

/** Wrapped text with its top-left at (x, y). Returns the height used (0 for no text). */
export function drawTextBlock(
  r: Renderer,
  text: string,
  x: number,
  y: number,
  width: number,
  opts?: TextBlockOpts,
): number {
  const font = opts?.font ?? 'ui';
  let rows = wrapRows(text, width, font);
  if (rows.length === 1 && rows[0] === '') return 0;
  if (opts?.maxLines !== undefined) rows = clampRows(rows, opts.maxLines, width, font);
  const lineH = opts?.lineHeight ?? (font === 'ui' ? READING_LINE_H : 7);
  const align = opts?.align ?? 'left';
  textScratch.color = opts?.color ?? NIGHT.dark;
  textScratch.align = align;
  textScratch.shadow = opts?.shadow ?? false;
  textScratch.font = font;
  const tx = align === 'left' ? x : align === 'center' ? x + Math.floor(width / 2) : x + width;
  for (let i = 0; i < rows.length; i++) r.text(rows[i] as string, tx, y + i * lineH, textScratch);
  if (rows.length === 0) return 0;
  return (rows.length - 1) * lineH + (font === 'ui' ? UI_CAP_H : 5);
}

const tintCache = new Map<string, HTMLCanvasElement>();

function tinted(sheet: HTMLCanvasElement, id: string, tint: string): HTMLCanvasElement {
  const key = `${id}|${tint}`;
  let c = tintCache.get(key);
  if (c) return c;
  c = document.createElement('canvas');
  c.width = sheet.width;
  c.height = sheet.height;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.drawImage(sheet, 0, 0);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = tint;
    ctx.fillRect(0, 0, c.width, c.height);
  }
  if (tintCache.size > 128) tintCache.clear();
  tintCache.set(key, c);
  return c;
}

/**
 * Draws a sprite centred on (cx, cy), scaled by an integer and, with `tint`, in one flat
 * color (how the white glyphs get their color). An unknown id draws nothing.
 */
export function drawCardSprite(
  r: Renderer,
  id: string,
  cx: number,
  cy: number,
  scale = 1,
  tint?: string,
  frame = 0,
): void {
  const c = getCompiled(id);
  if (!c) return;
  const f = ((Math.floor(frame) % c.frames) + c.frames) % c.frames;
  const img = tint ? tinted(c.sheet, id, tint) : c.sheet;
  const w = c.w * scale;
  const h = c.h * scale;
  const dx = Math.round(cx + r.shakeX - w / 2);
  const dy = Math.round(cy + r.offsetY + r.shakeY - h / 2);
  r.ctx.drawImage(img, f * c.w, 0, c.w, c.h, dx, dy, w, h);
}

export interface ReadingOpts {
  /**
   * 0..1: the header and then each part fade in one after another (a teach card). Left
   * out, everything is drawn.
   */
  reveal?: number;
  /** Draw the paper this tall when it is more than the layout needs (a card with a fixed slot). */
  height?: number;
  /** False to draw the parts on paper the caller already drew. */
  paper?: boolean;
}

const LABEL_OPTS = { color: PLUM.base, shadow: false, font: 'small' } as const;
const TITLE_OPTS = { color: PLUM.base, shadow: false } as const;
const BODY_OPTS = { color: NIGHT.dark, shadow: false } as const;

// Fades step in quarters: a smooth ramp would put dozens of off-palette blends on screen.
function stepAlpha(a: number): number {
  return a <= 0 ? 0 : a >= 1 ? 1 : Math.ceil(a * 4) / 4;
}

/** Draws a laid-out reading with the card's top-left at (x, y). */
export function drawReading(
  r: Renderer,
  x: number,
  y: number,
  layout: ReadingLayout,
  opts?: ReadingOpts,
): void {
  if (opts?.paper !== false) {
    drawPaper(r, x, y, layout.width, Math.max(layout.height, opts?.height ?? 0));
  }
  const ctx = r.ctx;
  const hasHeader = layout.titleRows.length > 0 || layout.sprite !== null;
  const units = layout.blocks.length + (hasHeader ? 1 : 0);
  const reveal = opts?.reveal;
  const scaled = reveal === undefined ? units : Math.max(0, Math.min(1, reveal)) * units;
  let unit = 0;

  if (hasHeader) {
    const a = stepAlpha(scaled - unit++);
    if (a > 0) {
      ctx.globalAlpha = a;
      const s = layout.sprite;
      if (s) {
        drawCardSprite(r, s.id, x + s.x + s.box / 2, y + s.y + s.box / 2, s.scale, s.tint, s.frame);
      }
      for (let i = 0; i < layout.titleRows.length; i++) {
        r.text(
          layout.titleRows[i] as string,
          x + layout.titleX,
          y + layout.titleY + i * READING_LINE_H,
          TITLE_OPTS,
        );
      }
    }
  }
  for (let b = 0; b < layout.blocks.length; b++) {
    const a = stepAlpha(scaled - unit++);
    if (a <= 0) continue;
    ctx.globalAlpha = a;
    const blk = layout.blocks[b] as ReadingBlock;
    r.rect(x + BAND_X, y + blk.y, BAND_W, blk.h, PLUM.base);
    if (blk.label.length > 0) r.text(blk.label, x + layout.textX, y + blk.y, LABEL_OPTS);
    for (let i = 0; i < blk.rows.length; i++) {
      r.text(
        blk.rows[i] as string,
        x + layout.textX,
        y + blk.textY + i * READING_LINE_H,
        BODY_OPTS,
      );
    }
  }
  ctx.globalAlpha = 1;
}
