// The card view: the teach card with its parts, the question with its options, feedback,
// and which `Choice` a tap or a key means. Presentation only: it reads `world.card` and
// never writes it; GameScene puts the choice into `world.input`.
//
// `choiceAt` takes the pointer as it arrives, in buffer px, and the layers draw in buffer
// px too, because a tall buffer moves the card (see `layoutCard`).
import { TIMING } from '../../content/timing';
import { DUSK, NIGHT, PAPER, PLUM } from '../../gfx/palette';
import type { Renderer } from '../../gfx/renderer';
import { WORLD_H, type Card, type CardPhase, type Choice } from '../../sim/types';
import type { World } from '../../sim/world';
import {
  drawCardSprite,
  drawOption,
  drawPaper,
  drawReading,
  READING_LINE_H,
  type OptionState,
  type ReadingOpts,
} from '../../ui';
import { hudLayout } from '../hud';
import type { GameModule } from '../module';
import { inRect, layoutCard, type CardLayout, type Frame, type Rect } from './layout';

export {
  CARD_ASK_BOTTOM,
  CARD_TEACH_BOTTOM,
  CARD_W,
  CARD_X,
  CARD_Y,
  cardLayout,
  defaultFrame,
  layoutCard,
  MAX_OPTIONS,
  OPTION_GAP,
  OPTION_H,
  OPTIONS_Y,
  optionY,
  type AskLayout,
  type CardLayout,
  type Frame,
  type Rect,
} from './layout';

export const CONTINUE_LABEL = 'CONTINUE';

/** docs/art-direction.md → "Motion and juice", the `cardShown` row. */
export const SLIDE_PX = 6;
export const FADE_TIME = 0.15;
/** Each option appears this long after the one above it. */
export const OPTION_STAGGER = 0.05;
/** A teach card's parts follow the paper in, one after another, over this long. */
const REVEAL_TIME = 0.45;
/** Seconds a tapped button stays drawn pressed. */
export const PRESS_TIME = 0.12;
/** A wrong pick keeps its color for this long before it dims (it settles 1 px at once). */
const WRONG_DIM_TIME = 0.15;

/**
 * A row answers taps 1 px above and 2 px below itself, so the 3 px gaps between rows
 * belong to the nearest one. That makes a target 33 px tall: 44 CSS px on a 360 px wide
 * phone at 3×, where the display picks an integer scale and a bare 30 px row is only 40.
 */
export const HIT_ABOVE = 1;
export const HIT_BELOW = 2;
export const OPTION_HIT_H = HIT_ABOVE + 30 + HIT_BELOW;

function inRow(r: Readonly<Rect>, x: number, y: number): boolean {
  return x >= r.x && x < r.x + r.w && y >= r.y - HIT_ABOVE && y < r.y + r.h + HIT_BELOW;
}

const OPTS: readonly Choice[] = ['opt0', 'opt1', 'opt2', 'opt3'];
const HINTS: readonly string[] = ['1', '2', '3', '4'];

interface View {
  /** The card this state belongs to: a new one resets it. */
  card: Card | null;
  /** `world.time` when the card came up, and when it was graded. */
  shownAt: number;
  gradedAt: number;
  /** The option the arrow keys are on, or -1. */
  highlight: number;
  /** A key has been used in this reading: show the number hints. */
  keys: boolean;
  pressed: Choice | null;
  pressedAt: number;
  // The layout, kept until something it was made from changes.
  layout: CardLayout | null;
  lPhase: CardPhase;
  lPicked: number;
  lHeight: number;
  lTop: number;
  lBottom: number;
}

// Per world: tests and tools build many.
const views = new WeakMap<World, View>();

function shown(w: World, v: View): void {
  v.card = w.card.card;
  v.shownAt = w.time;
  v.gradedAt = w.time;
  v.highlight = -1;
  v.pressed = null;
  v.layout = null;
}

function viewOf(w: World): View {
  let v = views.get(w);
  if (!v) {
    v = {
      card: null,
      shownAt: 0,
      gradedAt: 0,
      highlight: -1,
      keys: false,
      pressed: null,
      pressedAt: 0,
      layout: null,
      lPhase: 'idle',
      lPicked: -1,
      lHeight: 0,
      lTop: 0,
      lBottom: 0,
    };
    views.set(w, v);
  }
  // A world whose module was never wired (a headless game) still gets a fresh state per card.
  if (v.card !== w.card.card) shown(w, v);
  return v;
}

const frame: Frame = { top: 0, bottom: WORLD_H };

/**
 * The HUD says whether the space under the playfield is a solid band; if it is, the
 * options stay above it.
 */
function layoutFor(w: World, v: View, height: number, top: number): CardLayout | null {
  const c = w.card;
  const card = c.card;
  if (!card || c.phase === 'idle') return null;
  const hud = hudLayout();
  const known = hud.height === height && hud.pfTop === top;
  const bottom = known && hud.bottomBand ? hud.pfBottom : height;
  if (
    !v.layout ||
    v.lPhase !== c.phase ||
    v.lPicked !== c.picked ||
    v.lHeight !== height ||
    v.lTop !== top ||
    v.lBottom !== bottom
  ) {
    frame.top = top;
    frame.bottom = bottom;
    v.layout = layoutCard(card, c.phase, c.picked, height, frame);
    v.lPhase = c.phase;
    v.lPicked = c.picked;
    v.lHeight = height;
    v.lTop = top;
    v.lBottom = bottom;
  }
  return v.layout;
}

/**
 * The layout the card on screen is drawn and hit-tested with, in buffer px, or null when
 * there is no card. Shared: don't keep or change it.
 */
export function viewLayout(w: World): CardLayout | null {
  const hud = hudLayout();
  return layoutFor(w, viewOf(w), hud.height, hud.pfTop);
}

function press(w: World, v: View, c: Choice): Choice {
  v.pressed = c;
  v.pressedAt = w.time;
  return c;
}

/**
 * The choice a tap at buffer (x, y) makes, or null. A question: the option under the
 * finger (or nearest it, in a gap). A teach card or feedback: the card or CONTINUE goes
 * on; the rest is dead.
 */
export function choiceAt(w: World, x: number, y: number): Choice | null {
  const v = viewOf(w);
  const hud = hudLayout();
  const l = layoutFor(w, v, hud.height, hud.pfTop);
  if (!l) return null;
  if (l.phase === 'ask') {
    for (let i = 0; i < l.options.length; i++) {
      if (inRow(l.options[i] as Rect, x, y)) return press(w, v, OPTS[i] as Choice);
    }
    return null;
  }
  if (l.cont && inRow(l.cont, x, y)) return press(w, v, 'next');
  return inRect(l.card, x, y) ? 'next' : null;
}

const DIGIT = /^(?:Digit|Numpad)([1-4])$/;

/**
 * The choice a key makes, or null. 1 to 4 pick an option; the arrows move a highlight
 * (and return null); Space and Enter go on, or pick the highlighted option.
 */
export function choiceForKey(w: World, code: string): Choice | null {
  const c = w.card;
  const card = c.card;
  if (!card) return null;
  const v = viewOf(w);
  const enter = code === 'Space' || code === 'Enter' || code === 'NumpadEnter';
  if (c.phase === 'teach' || c.phase === 'feedback') {
    if (!enter) return null;
    v.keys = true;
    return press(w, v, 'next');
  }
  if (c.phase !== 'ask') return null;
  const n = Math.min(card.options.length, OPTS.length);
  if (code === 'ArrowDown' || code === 'ArrowUp') {
    v.keys = true;
    if (v.highlight < 0) v.highlight = code === 'ArrowDown' ? 0 : n - 1;
    else v.highlight = (v.highlight + (code === 'ArrowDown' ? 1 : n - 1)) % n;
    return null;
  }
  if (enter) {
    v.keys = true;
    return v.highlight >= 0 && v.highlight < n ? (OPTS[v.highlight] as Choice) : null;
  }
  const m = DIGIT.exec(code);
  if (!m) return null;
  v.keys = true;
  const i = Number(m[1]) - 1;
  return i < n ? (OPTS[i] as Choice) : null;
}

/** The option the arrow keys are on, or -1 (for tests and tools). */
export function highlighted(w: World): number {
  return viewOf(w).highlight;
}

// Fades step in quarters: a smooth ramp would put dozens of off-palette blends on screen.
function stepAlpha(a: number): number {
  return a <= 0 ? 0 : a >= 1 ? 1 : Math.ceil(a * 4) / 4;
}

const TITLE = { color: PLUM.base, shadow: false } as const;
const ON_PAPER = { color: NIGHT.dark, shadow: false } as const;
const HINT = { color: DUSK.light, shadow: false, font: 'small' } as const;
const CENTER = { align: 'center' } as const;
const readingOpts: ReadingOpts = { paper: false, reveal: 1 };
const rowRect: Rect = { x: 0, y: 0, w: 0, h: 0 };

function drawCard(w: World, r: Renderer): void {
  const v = viewOf(w);
  const l = layoutFor(w, v, r.height, r.offsetY);
  const card = w.card.card;
  if (!l || !card) return;
  const age = w.time - v.shownAt;
  const k = Math.min(1, age / FADE_TIME);
  const alpha = stepAlpha(k);
  if (alpha <= 0) return;

  // Buffer coordinates, like the HUD.
  const oy = r.offsetY;
  r.offsetY = 0;
  const ctx = r.ctx;
  const x = l.card.x;
  const y = l.card.y + Math.round((1 - k) * SLIDE_PX);
  ctx.globalAlpha = alpha;
  drawPaper(r, x, y, l.card.w, l.card.h);

  if (l.reading) {
    readingOpts.reveal = Math.min(1, age / REVEAL_TIME);
    drawReading(r, x, y, l.reading, readingOpts);
  } else if (l.ask) {
    const a = l.ask;
    const tx = x + a.textX;
    r.text(card.title, tx, y + a.titleY, TITLE);
    const s = a.sprite;
    if (s) drawCardSprite(r, s.id, x + s.cx, y + s.cy, s.scale, s.tint);
    for (let i = 0; i < a.askRows.length; i++) {
      r.text(a.askRows[i] as string, tx, y + a.askY + i * READING_LINE_H, ON_PAPER);
    }
    if (a.whyRows.length > 0) {
      const wa = stepAlpha((w.time - v.gradedAt) / FADE_TIME);
      if (wa > 0) {
        ctx.globalAlpha = wa;
        r.rect(tx, y + a.ruleY, l.card.w - a.textX * 2, 1, PAPER.base);
        for (let i = 0; i < a.whyRows.length; i++) {
          r.text(a.whyRows[i] as string, tx, y + a.whyY + i * READING_LINE_H, ON_PAPER);
        }
      }
    }
  }
  ctx.globalAlpha = 1;
  r.offsetY = oy;
}

function pressedNow(w: World, v: View, c: Choice): boolean {
  return v.pressed === c && w.time - v.pressedAt < PRESS_TIME;
}

function drawContinue(w: World, v: View, r: Renderer, rect: Rect): void {
  drawOption(r, rect, CONTINUE_LABEL, pressedNow(w, v, 'next') ? 'pressed' : 'idle', CENTER);
}

function drawOptions(w: World, r: Renderer): void {
  const v = viewOf(w);
  const l = layoutFor(w, v, r.height, r.offsetY);
  const c = w.card;
  const card = c.card;
  if (!l || !card) return;
  const oy = r.offsetY;
  r.offsetY = 0;

  if (l.phase === 'teach') {
    // CONTINUE turns up when it starts to work.
    if (l.cont && c.t >= TIMING.teachLock) drawContinue(w, v, r, l.cont);
    r.offsetY = oy;
    return;
  }

  const feedback = l.phase === 'feedback';
  const contUp = feedback && l.cont !== null && c.t >= TIMING.feedbackLock;
  const age = w.time - v.shownAt;
  const since = w.time - v.gradedAt;
  for (let i = 0; i < l.options.length; i++) {
    if (age < OPTION_STAGGER * (i + 1)) break;
    if (contUp && i === l.contOver) continue;
    const o = l.options[i] as Rect;
    rowRect.x = o.x;
    rowRect.y = o.y;
    rowRect.w = o.w;
    rowRect.h = o.h;
    let state: OptionState = 'idle';
    if (feedback) {
      if (i === card.correct) state = 'right';
      else if (i === c.picked) {
        // It settles 1 px, then dims: never red, never a shake.
        rowRect.y += 1;
        state = since < WRONG_DIM_TIME ? 'idle' : 'wrong';
      } else state = 'dim';
    } else if (pressedNow(w, v, OPTS[i] as Choice)) {
      state = 'pressed';
    } else if (i === v.highlight) {
      // The selected look without the pressed option's 1 px drop.
      state = 'pressed';
      rowRect.y -= 1;
    }
    drawOption(r, rowRect, card.options[i] as string, state);
    if (v.keys && !feedback) r.text(HINTS[i] as string, o.x + 3, o.y + 12, HINT);
  }
  if (contUp && l.cont) drawContinue(w, v, r, l.cont);
  r.offsetY = oy;
}

/** Presentation only: reads `world.card`, never writes it. */
export const cardviewModule: GameModule = {
  name: 'cardview',
  init(w) {
    const v = viewOf(w);
    w.events.on('cardShown', () => shown(w, v));
    w.events.on('cardGraded', () => {
      v.gradedAt = w.time;
      v.highlight = -1;
    });
    w.events.on('cardOver', () => {
      v.card = null;
      v.layout = null;
      v.highlight = -1;
    });
  },
  layers: [
    { name: 'card', z: 60, draw: drawCard },
    { name: 'options', z: 65, draw: drawOptions },
  ],
};
