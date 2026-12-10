// STUB (T21): the card and its options, drawn plainly, and the hit-testing GameScene
// uses. The layout is the real one (docs/art-direction.md → "Reading layout"); the
// drawing is boxes and wrapped text. T21 draws the three-part card properly.
//
// The layout constants are playfield px; `choiceAt` takes the pointer as it arrives, in
// buffer px, and takes the top band off itself.
import { LIMITS } from '../../content/limits';
import { DUSK, GOLD, NIGHT, PAPER, PLUM } from '../../gfx/palette';
import type { Renderer } from '../../gfx/renderer';
import { wrapText } from '../../gfx/wrap';
import { WORLD_W, type Card, type Choice } from '../../sim/types';
import type { World } from '../../sim/world';
import { hudLayout } from '../hud';
import type { GameModule } from '../module';

export const CARD_X = 12;
export const CARD_W = 216;
export const CARD_Y = 116;
/** The card's bottom edge for a question, and for a teach card. */
export const CARD_ASK_BOTTOM = 260;
export const CARD_TEACH_BOTTOM = 352;
export const OPTIONS_Y = 266;
export const OPTION_H = 30;
export const OPTION_GAP = 3;
export const MAX_OPTIONS = 4;
const HUD_H = 16;
const LINE_H = 10;
const PAD = 6;

const OPTS: readonly Choice[] = ['opt0', 'opt1', 'opt2', 'opt3'];

/** The top of option row `i` (0..3). CONTINUE on a teach card is row 3. */
export function optionY(i: number): number {
  return OPTIONS_Y + i * (OPTION_H + OPTION_GAP);
}

/**
 * The choice a tap at buffer (x, y) makes, or null. A question: the option under the
 * finger. A teach card or feedback: anywhere below the HUD goes on.
 */
export function choiceAt(w: World, x: number, bufferY: number): Choice | null {
  const y = bufferY - hudLayout().pfTop;
  const c = w.card;
  if (!c.card || x < 0 || x >= WORLD_W) return null;
  if (c.phase === 'teach' || c.phase === 'feedback') return y >= HUD_H ? 'next' : null;
  if (c.phase !== 'ask' || x < CARD_X || x >= CARD_X + CARD_W) return null;
  for (let i = 0; i < c.card.options.length && i < MAX_OPTIONS; i++) {
    const top = optionY(i);
    if (y >= top && y < top + OPTION_H) return OPTS[i] ?? null;
  }
  return null;
}

/** The choice a key makes, or null: 1 to 4 pick an option, Space and Enter go on. */
export function choiceForKey(w: World, code: string): Choice | null {
  const c = w.card;
  if (!c.card) return null;
  if (c.phase === 'ask') {
    const m = /^(?:Digit|Numpad)([1-4])$/.exec(code);
    const i = m ? Number(m[1]) - 1 : -1;
    return i >= 0 && i < c.card.options.length ? (OPTS[i] ?? null) : null;
  }
  if (c.phase === 'teach' || c.phase === 'feedback') {
    return code === 'Space' || code === 'Enter' || code === 'NumpadEnter' ? 'next' : null;
  }
  return null;
}

interface Wrapped {
  body: string[];
  ask: string[];
  why: string[];
  options: string[][];
}

// Wrapped once per card, so drawing a steady frame allocates nothing.
const wrapped = new WeakMap<Card, Wrapped>();

function wrapOf(card: Card): Wrapped {
  let w = wrapped.get(card);
  if (!w) {
    const parts = [card.body, card.affirmation, card.smallThing].filter((s) => s.length > 0);
    w = {
      body: wrapText(parts.join('\n'), LIMITS.teachBody.width),
      ask: wrapText(card.ask, LIMITS.ask.width),
      why: wrapText(card.why, LIMITS.why.width),
      options: card.options.map((o) => wrapText(o, LIMITS.option.width)),
    };
    wrapped.set(card, w);
  }
  return w;
}

const ON_PAPER = { color: NIGHT.dark, shadow: false } as const;
const HEADING = { color: PLUM.base, shadow: false } as const;
const ON_DARK = { color: PAPER.light } as const;
const DIMMED = { color: DUSK.base } as const;

function lines(r: Renderer, rows: readonly string[], x: number, y: number, o: object): number {
  for (let i = 0; i < rows.length; i++) r.text(rows[i] as string, x, y + i * LINE_H, o);
  return y + rows.length * LINE_H;
}

function box(r: Renderer, y: number, h: number, body: string, edge: string): void {
  r.rect(CARD_X, y, CARD_W, h, edge);
  r.rect(CARD_X + 1, y + 1, CARD_W - 2, h - 2, body);
}

function drawCard(w: World, r: Renderer): void {
  const c = w.card;
  const card = c.card;
  if (!card) return;
  const t = wrapOf(card);
  const bottom = c.phase === 'teach' ? CARD_TEACH_BOTTOM : CARD_ASK_BOTTOM;
  box(r, CARD_Y, bottom - CARD_Y, PAPER.light, PAPER.dark);
  const x = CARD_X + PAD;
  let y = CARD_Y + PAD;
  r.text(card.title, x, y, HEADING);
  y += LINE_H + 4;
  if (c.phase === 'teach') {
    lines(r, t.body, x, y, ON_PAPER);
    return;
  }
  y = lines(r, t.ask, x, y, ON_PAPER) + 6;
  if (c.phase === 'feedback') {
    r.text(c.right ? 'YES.' : 'NOT QUITE.', x, y, HEADING);
    lines(r, t.why, x, y + LINE_H + 2, ON_PAPER);
  }
}

function drawOptions(w: World, r: Renderer): void {
  const c = w.card;
  const card = c.card;
  if (!card) return;
  if (c.phase === 'teach') {
    const y = optionY(MAX_OPTIONS - 1);
    box(r, y, OPTION_H, PLUM.dark, PLUM.light);
    r.text('CONTINUE', WORLD_W / 2, y + 11, { color: PAPER.light, align: 'center' });
    return;
  }
  const t = wrapOf(card);
  const feedback = c.phase === 'feedback';
  for (let i = 0; i < card.options.length && i < MAX_OPTIONS; i++) {
    const y = optionY(i);
    const right = feedback && i === card.correct;
    const wrong = feedback && i === c.picked && !c.right;
    if (right) box(r, y, OPTION_H, GOLD.dark, GOLD.light);
    else if (wrong) box(r, y, OPTION_H, DUSK.dark, DUSK.base);
    else box(r, y, OPTION_H, PLUM.dark, PLUM.light);
    const rows = t.options[i] ?? [];
    r.text(String(i + 1), CARD_X + 4, y + 11, wrong ? DIMMED : ON_DARK);
    lines(r, rows, CARD_X + 16, y + (rows.length > 1 ? 6 : 11), wrong ? DIMMED : ON_DARK);
  }
  if (feedback) {
    r.text('TAP TO CONTINUE', WORLD_W / 2, CARD_ASK_BOTTOM - 10, {
      color: PLUM.base,
      shadow: false,
      align: 'center',
      font: 'small',
    });
  }
}

/** Presentation only: reads `world.card`, never writes it. */
export const cardviewModule: GameModule = {
  name: 'cardview',
  layers: [
    { name: 'card', z: 60, draw: drawCard },
    { name: 'options', z: 65, draw: drawOptions },
  ],
};
