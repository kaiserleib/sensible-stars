// The reading's own small rewards (docs/art-direction.md → "Motion and juice"): sparkles
// on a right answer, a candle going out on a miss that counts, the dim when the book
// closes, and the XP rising by the progress bar. Presentation only: it listens to events,
// never writes the world, and emits nothing but `sfx`.
import type { GameEvents } from '../../engine/events';
import { createRng, type Rng } from '../../engine/rng';
import { DUSK, GOLD, NIGHT } from '../../gfx/palette';
import type { Renderer } from '../../gfx/renderer';
import type { DrawLayer, System, World } from '../../sim/world';
import { CARD_W, CARD_X, OPTION_H, optionY, viewLayout } from '../cardview';
import { candleX, hudLayout, hudLayoutFor } from '../hud';
import type { GameModule } from '../module';

export const JUICE_Z = 75;
export const DIM_Z = 90;
/**
 * Over the HUD (100): the smoke and the XP belong to the HUD row, and on a tall screen
 * the HUD paints a band there that would cover anything drawn under it.
 */
export const HUD_JUICE_Z = 101;

export const GLINTS = 5;
/** Every glint of a burst has gone by this long after the answer. */
export const GLINT_TIME = 0.6;
/** Two bursts' worth, so a quick second answer doesn't cut the first short. */
const GLINT_SLOTS = GLINTS * 2;
const GLINT_STAGGER = 0.15;

export const SMOKE_TIME = 0.9;
/** The wisp is this many px long, and climbs this far. */
export const SMOKE_LEN = 4;
const SMOKE_RISE = 3;

export const DIM_TIME = 0.8;
export const DIM_MAX = 0.5;

export const POPUP_TIME = 0.7;
export const POPUP_RISE = 10;
const POPUP_SLOTS = 3;

const OFF = -1;

/**
 * Everything on screen, as start times in `w.time` seconds (`OFF` when not showing).
 * Read it in tests; only this module writes it.
 */
export interface Juice {
  readonly rng: Rng;
  /** `fx_glint`: when each appears, how long it lasts, where it starts and how far it rises. */
  readonly glintT: Float64Array;
  readonly glintLife: Float32Array;
  readonly glintX: Float32Array;
  readonly glintY: Float32Array;
  readonly glintRise: Float32Array;
  /** The wisp over the candle that just went out: candle `smokeI` of `smokeN`. */
  smokeT: number;
  smokeI: number;
  smokeN: number;
  dimT: number;
  /** "+12" by the progress bar. */
  readonly popT: Float64Array;
  readonly popText: string[];
}

const states = new WeakMap<World, Juice>();

/** The juice state of a world `juiceModule.init` ran on, if any. */
export function juiceFor(w: World): Juice | undefined {
  return states.get(w);
}

/** How many of a slot array are showing (or waiting out their stagger). */
export function showing(times: Float64Array): number {
  let n = 0;
  for (let i = 0; i < times.length; i++) if ((times[i] as number) !== OFF) n++;
  return n;
}

/** How dark the closed book has made the screen, `t` seconds after it closed. */
export function dimAlpha(t: number): number {
  if (t <= 0) return 0;
  return t >= DIM_TIME ? DIM_MAX : (DIM_MAX * t) / DIM_TIME;
}

function clear(s: Juice): void {
  s.glintT.fill(OFF);
  s.popT.fill(OFF);
  s.smokeT = OFF;
  s.dimT = OFF;
}

/** The slot that is free, or else the one that started longest ago. */
function slotOf(times: Float64Array): number {
  let oldest = 0;
  for (let i = 0; i < times.length; i++) {
    const t = times[i] as number;
    if (t === OFF) return i;
    if (t < (times[oldest] as number)) oldest = i;
  }
  return oldest;
}

function onCardGraded(w: World, s: Juice, p: GameEvents['cardGraded']): void {
  // A wrong answer is the card view's to dim; a candle follows `lifeLost`, when it counts.
  if (!p.right) return;
  // Where the option really is: rows move with the card's height and the screen's. The
  // layout is in buffer px and the glints are drawn in the playfield.
  const rect = viewLayout(w)?.options[p.picked];
  const top = rect ? rect.y - hudLayout().pfTop : optionY(p.picked);
  const left = rect ? rect.x : CARD_X;
  const lane = ((rect ? rect.w : CARD_W) - 24) / GLINTS;
  for (let i = 0; i < GLINTS; i++) {
    const k = slotOf(s.glintT);
    const delay = s.rng.range(0, GLINT_STAGGER);
    s.glintT[k] = w.time + delay;
    s.glintLife[k] = GLINT_TIME - delay;
    // One to a lane, so the five spread along the option however the rng lands.
    s.glintX[k] = left + 12 + (i + s.rng.range(0.15, 0.85)) * lane;
    s.glintY[k] = top + s.rng.range(4, (rect ? rect.h : OPTION_H) - 8);
    s.glintRise[k] = s.rng.range(12, 22);
  }
}

function onLifeLost(w: World, s: Juice, p: GameEvents['lifeLost']): void {
  const n = w.lesson.spec.strikes;
  if (n <= 0 || p.livesLeft < 0 || p.livesLeft >= n) return;
  s.smokeT = w.time;
  s.smokeI = p.livesLeft;
  s.smokeN = n;
  w.events.emit('sfx', { id: 'candle' });
}

function onBookClosed(w: World, s: Juice): void {
  if (s.dimT !== OFF) return;
  s.dimT = w.time;
  w.events.emit('sfx', { id: 'close_book' });
}

function onScoreChanged(w: World, s: Juice, p: GameEvents['scoreChanged']): void {
  if (!(p.delta > 0)) return;
  const k = slotOf(s.popT);
  s.popT[k] = w.time;
  // One short string an answer, not one a frame.
  s.popText[k] = `+${p.delta}`;
}

export function initJuice(w: World): void {
  const s: Juice = {
    // Its own stream: having juice attached can't change what the sim draws.
    rng: createRng(`${w.run.seed}#fx`),
    glintT: new Float64Array(GLINT_SLOTS),
    glintLife: new Float32Array(GLINT_SLOTS),
    glintX: new Float32Array(GLINT_SLOTS),
    glintY: new Float32Array(GLINT_SLOTS),
    glintRise: new Float32Array(GLINT_SLOTS),
    smokeT: OFF,
    smokeI: 0,
    smokeN: 0,
    dimT: OFF,
    popT: new Float64Array(POPUP_SLOTS),
    popText: new Array<string>(POPUP_SLOTS).fill(''),
  };
  clear(s);
  states.set(w, s);
  const ev = w.events;
  ev.on('runStarted', () => clear(s));
  ev.on('cardGraded', (p) => onCardGraded(w, s, p));
  ev.on('lifeLost', (p) => onLifeLost(w, s, p));
  ev.on('bookClosed', () => onBookClosed(w, s));
  ev.on('scoreChanged', (p) => onScoreChanged(w, s, p));
}

/** Retires what has run its course, so the state says what is on screen. The dim stays. */
export const juiceSystem: System = {
  name: 'juice',
  update(w) {
    const s = states.get(w);
    if (!s) return;
    const now = w.time;
    for (let i = 0; i < GLINT_SLOTS; i++) {
      const t = s.glintT[i] as number;
      if (t !== OFF && now - t >= (s.glintLife[i] as number)) s.glintT[i] = OFF;
    }
    for (let i = 0; i < POPUP_SLOTS; i++) {
      const t = s.popT[i] as number;
      if (t !== OFF && now - t >= POPUP_TIME) s.popT[i] = OFF;
    }
    if (s.smokeT !== OFF && now - s.smokeT >= SMOKE_TIME) s.smokeT = OFF;
  },
};

// --- Drawing ---

// Shared option objects, rewritten before each draw: a steady frame allocates nothing.
const GLINT_OPTS = { frame: 0, alpha: 1 };
const POPUP_TEXT = { color: GOLD.light, font: 'small' as const };
/** The glint opens and closes again: small, cross, star, cross, small. */
const GLINT_FRAMES: readonly number[] = [0, 1, 2, 2, 1, 0];
const SMOKE_COLORS: readonly string[] = [DUSK.light, DUSK.light, DUSK.base, DUSK.dark];
const SMOKE_SWAY: readonly number[] = [0, 1, 0, -1];

function drawGlints(w: World, r: Renderer, alpha: number): void {
  const s = states.get(w);
  if (!s) return;
  // `alpha` is how far this frame is past the last tick.
  const now = w.time + alpha / 60;
  for (let i = 0; i < GLINT_SLOTS; i++) {
    const t0 = s.glintT[i] as number;
    if (t0 === OFF || now < t0) continue;
    const k = (now - t0) / (s.glintLife[i] as number);
    if (k >= 1) continue;
    // Quick off the mark, then drifting: at most about 70 px/s.
    const e = 1 - (1 - k) * (1 - k);
    GLINT_OPTS.frame = GLINT_FRAMES[Math.floor(k * GLINT_FRAMES.length)] as number;
    GLINT_OPTS.alpha = k < 0.4 ? 1 : 1 - (k - 0.4) / 0.6;
    r.sprite(
      'fx_glint',
      s.glintX[i] as number,
      (s.glintY[i] as number) - (s.glintRise[i] as number) * e,
      GLINT_OPTS,
    );
  }
}

function drawDim(w: World, r: Renderer, alpha: number): void {
  const s = states.get(w);
  if (!s || s.dimT === OFF) return;
  const a = dimAlpha(w.time + alpha / 60 - s.dimT);
  if (a <= 0) return;
  const ctx = r.ctx;
  ctx.globalAlpha = a;
  // The whole buffer, bands included.
  r.rect(0, -r.offsetY, r.width, r.height, NIGHT.outline);
  ctx.globalAlpha = 1;
}

function drawHudJuice(w: World, r: Renderer, alpha: number): void {
  const s = states.get(w);
  if (!s) return;
  const now = w.time + alpha / 60;
  const l = hudLayoutFor(r);
  // The HUD row is in buffer coordinates.
  const oy = r.offsetY;
  r.offsetY = 0;

  if (s.smokeT !== OFF) {
    const k = (now - s.smokeT) / SMOKE_TIME;
    if (k >= 0 && k < 1) {
      const x = candleX(l, s.smokeI, s.smokeN);
      // The wick's top is the candle sprite's fifth row; the wisp leaves from just above it.
      const wick = l.candleY - 1;
      const rise = Math.floor(k * (SMOKE_RISE + 1));
      const color = SMOKE_COLORS[Math.floor(k * SMOKE_COLORS.length)] as string;
      const step = Math.floor((now - s.smokeT) * 5);
      // It thins from the bottom as it climbs.
      for (let j = Math.floor(k * SMOKE_LEN * 0.75); j < SMOKE_LEN; j++) {
        const y = wick - 1 - j - rise;
        if (y >= l.row.y) r.rect(x + (SMOKE_SWAY[(j + step) & 3] as number), y, 1, 1, color);
      }
    }
  }

  for (let i = 0; i < POPUP_SLOTS; i++) {
    const t0 = s.popT[i] as number;
    if (t0 === OFF) continue;
    const k = (now - t0) / POPUP_TIME;
    if (k < 0 || k >= 1) continue;
    const e = 1 - (1 - k) * (1 - k);
    POPUP_TEXT.color = k < 0.7 ? GOLD.light : k < 0.85 ? GOLD.base : GOLD.dark;
    r.text(s.popText[i] as string, l.popupX, l.popupY - Math.round(POPUP_RISE * e), POPUP_TEXT);
  }

  r.offsetY = oy;
}

export const juiceLayers: readonly DrawLayer[] = [
  { name: 'juice', z: JUICE_Z, draw: drawGlints },
  { name: 'dim', z: DIM_Z, draw: drawDim },
  { name: 'hudJuice', z: HUD_JUICE_Z, draw: drawHudJuice },
];

export const juiceModule: GameModule = {
  name: 'juice',
  init: initJuice,
  systems: [juiceSystem],
  layers: juiceLayers,
};
