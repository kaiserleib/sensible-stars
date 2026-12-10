// Where the card, its text, the options and CONTINUE go. Pure: no canvas, no world state
// beyond `world.card`. Everything here is in buffer px (docs/art-direction.md → "Reading
// layout" gives the 400 px numbers; a taller buffer spreads them out).
import { LIMITS } from '../../content/limits';
import { PLUM } from '../../gfx/palette';
import { getSpriteEntry } from '../../gfx/sprite';
import { wrapText } from '../../gfx/wrap';
import { WORLD_H, type Card } from '../../sim/types';
import type { World } from '../../sim/world';
import {
  layoutReading,
  OPTION_GAP,
  OPTION_H,
  OPTION_W,
  OPTION_X,
  rowsHeight,
  type ReadingLayout,
} from '../../ui';

export { OPTION_GAP, OPTION_H };

export const CARD_X = OPTION_X;
export const CARD_W = OPTION_W;
// Playfield px, as on a 400 px buffer.
export const CARD_Y = 116;
/** The card's bottom edge for a question, and for a teach card. */
export const CARD_ASK_BOTTOM = 260;
export const CARD_TEACH_BOTTOM = 352;
export const OPTIONS_Y = 266;
export const MAX_OPTIONS = 4;

const ROW = OPTION_H + OPTION_GAP;
/** Between a teach card and its CONTINUE. */
const TEACH_GAP = OPTIONS_Y + (MAX_OPTIONS - 1) * ROW - CARD_TEACH_BOTTOM;
const PAD = 6;
const TITLE_H = 8;
const TITLE_GAP = 5;
const SPRITE_GAP = 6;
const WHY_GAP = 5;
/** A question's sprite is a 9 px glyph at 3×; anything bigger is scaled to fit the same box. */
const ASK_SPRITE_BOX = 27;
const TEACH_SPRITE_BOX = 18;
/** Glyphs are white line art: on paper they take this color. */
export const GLYPH_ON_PAPER = PLUM.dark;

/** The top of option row `i` (0..3) on a 400 px buffer, playfield px. */
export function optionY(i: number): number {
  return OPTIONS_Y + i * ROW;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function inRect(r: Readonly<Rect>, x: number, y: number): boolean {
  return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
}

/** The part of the buffer the reading may use. */
export interface Frame {
  /** Where the playfield starts (the HUD row, the wheel and Vesper hang from here). */
  top: number;
  /** One past the lowest row the options may use. */
  bottom: number;
}

/** A centred playfield with nothing claiming the space under it. */
export function defaultFrame(height: number): Frame {
  return { top: Math.max(0, Math.floor((height - WORLD_H) / 2)), bottom: height };
}

export interface SpriteSpot {
  id: string;
  /** Centre, from the card's top-left. */
  cx: number;
  cy: number;
  scale: number;
  tint: string | undefined;
}

/** A question's text. Every y is from the card's top, every x from its left. */
export interface AskLayout {
  textX: number;
  titleY: number;
  sprite: SpriteSpot | null;
  askY: number;
  askRows: string[];
  /** The 1 px rule between the ask and the `why`. Feedback only. */
  ruleY: number;
  whyY: number;
  /** Empty until feedback. */
  whyRows: string[];
  /** Where the text ends, bottom padding included. */
  height: number;
}

export interface CardLayout {
  phase: 'teach' | 'ask' | 'feedback';
  card: Rect;
  /** One per option, in order. Empty for a teach card. */
  options: Rect[];
  /** CONTINUE: a teach card and feedback have one, a question does not. */
  cont: Rect | null;
  /** The option row CONTINUE sits over, or -1 when it has a row of its own. */
  contOver: number;
  /** A teach card's parts, for `drawReading`. */
  reading: ReadingLayout | null;
  ask: AskLayout | null;
}

function spriteSize(id: string): number {
  const e = getSpriteEntry(id);
  return e ? Math.max(e.w, e.h) : 9;
}

function spriteTint(id: string): string | undefined {
  return /^g[lp]_/.test(id) ? GLYPH_ON_PAPER : undefined;
}

function askLayout(card: Card, feedback: boolean): AskLayout {
  const textX = (CARD_W - LIMITS.ask.width) / 2;
  let y = PAD;
  const titleY = y;
  if (card.title.length > 0) y += TITLE_H + TITLE_GAP;
  let sprite: SpriteSpot | null = null;
  if (card.sprite) {
    const size = spriteSize(card.sprite);
    const scale = Math.max(1, Math.floor(ASK_SPRITE_BOX / size));
    const box = size * scale;
    sprite = {
      id: card.sprite,
      cx: CARD_W / 2,
      cy: y + box / 2,
      scale,
      tint: spriteTint(card.sprite),
    };
    y += box + SPRITE_GAP;
  }
  const askRows = wrapText(card.ask, LIMITS.ask.width);
  const askY = y;
  y += rowsHeight(askRows.length);
  let ruleY = y;
  let whyY = y;
  let whyRows: string[] = [];
  if (feedback && card.why.length > 0) {
    ruleY = y + WHY_GAP;
    whyY = ruleY + 1 + WHY_GAP;
    whyRows = wrapText(card.why, LIMITS.why.width);
    y = whyY + rowsHeight(whyRows.length);
  }
  return { textX, titleY, sprite, askY, askRows, ruleY, whyY, whyRows, height: y + PAD };
}

function teachLayout(card: Card): ReadingLayout {
  let sprite;
  if (card.sprite) {
    const size = spriteSize(card.sprite);
    sprite = {
      id: card.sprite,
      size,
      scale: Math.max(1, Math.floor(TEACH_SPRITE_BOX / size)),
      tint: spriteTint(card.sprite),
    };
  }
  return layoutReading(
    {
      title: card.title,
      sprite,
      body: card.body,
      affirmation: card.affirmation,
      smallThing: card.smallThing,
    },
    CARD_W,
  );
}

/**
 * The layout for `card` in `phase` on a buffer `height` px tall.
 *
 * Height beyond 400 first buys CONTINUE a fifth row of its own (so it never covers an
 * option), and what is left is split between the gap under the wheel and the space under
 * the last row. The split depends on the buffer alone, so the card stays put from one
 * card to the next and between a question and its feedback.
 *
 * With only four rows and four options, CONTINUE has to sit over an option: it takes the
 * lowest one that is neither the answer nor the pick, which is the bottom row unless the
 * bottom row is one of those.
 */
export function layoutCard(
  card: Card,
  phase: 'teach' | 'ask' | 'feedback',
  picked: number,
  height: number,
  frame: Readonly<Frame> = defaultFrame(height),
): CardLayout {
  const slack = Math.max(0, Math.min(frame.bottom, height) - (frame.top + WORLD_H));
  const rows = slack >= ROW ? MAX_OPTIONS + 1 : MAX_OPTIONS;
  const rest = slack - (rows - MAX_OPTIONS) * ROW;
  const shift = rest - Math.floor(rest / 2);
  const cardY = frame.top + CARD_Y + shift;
  const optionsY = frame.top + OPTIONS_Y + shift;
  const rowRect = (i: number): Rect => ({
    x: CARD_X,
    y: optionsY + i * ROW,
    w: CARD_W,
    h: OPTION_H,
  });
  const lastRow = rowRect(rows - 1);

  if (phase === 'teach') {
    return {
      phase,
      card: { x: CARD_X, y: cardY, w: CARD_W, h: lastRow.y - TEACH_GAP - cardY },
      options: [],
      cont: lastRow,
      contOver: -1,
      reading: teachLayout(card),
      ask: null,
    };
  }

  const n = Math.min(card.options.length, MAX_OPTIONS);
  const options: Rect[] = [];
  for (let i = 0; i < n; i++) options.push(rowRect(i));
  let cont: Rect | null = null;
  let contOver = -1;
  if (phase === 'feedback') {
    if (n < rows) {
      cont = lastRow;
    } else {
      contOver = n - 1;
      while (contOver > 0 && (contOver === card.correct || contOver === picked)) contOver--;
      cont = rowRect(contOver);
    }
  }
  return {
    phase,
    card: { x: CARD_X, y: cardY, w: CARD_W, h: CARD_ASK_BOTTOM - CARD_Y },
    options,
    cont,
    contOver,
    reading: null,
    ask: askLayout(card, phase === 'feedback'),
  };
}

/** The layout for the card on screen, or null when there is none. */
export function cardLayout(w: World, height: number, frame?: Readonly<Frame>): CardLayout | null {
  const c = w.card;
  if (!c.card || c.phase === 'idle') return null;
  return layoutCard(c.card, c.phase, c.picked, height, frame);
}
