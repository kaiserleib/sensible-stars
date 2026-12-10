// The top row of a reading (docs/art-direction.md → "UI"): the progress bar with the
// lesson's title under it for a moment, candles when misses count, and the pause button.
// Presentation only: it reads the world and never writes it.

import type { Layout } from '../../engine/display';
import { DUSK, NIGHT, PAPER, PLUM, TEAL } from '../../gfx/palette';
import type { Renderer } from '../../gfx/renderer';
import { WORLD_W, type LessonSpec } from '../../sim/types';
import type { System, World } from '../../sim/world';
import type { GameModule } from '../module';
import {
  candleX,
  computeHudLayout,
  defaultViewport,
  inRect,
  viewportFromLayout,
  type HudLayout,
  type Rect,
} from './layout';

export {
  BAR_W,
  CANDLE_STEP,
  HUD_H,
  candleX,
  computeHudLayout,
  type HudLayout,
  type HudViewport,
} from './layout';

const SCORE_DIGITS = 6;
const BAND_COLOR = NIGHT.outline;

/** The bar eases to each new fill over this long. */
export const FILL_EASE = 0.2;
/** The lesson's title shows for this long, then fades over `TITLE_FADE`. */
export const TITLE_HOLD = 2;
export const TITLE_FADE = 0.5;
// The fade steps down the palette: text is never drawn in a blended color.
const TITLE_COLORS: readonly string[] = [PAPER.light, DUSK.light, DUSK.base, DUSK.dark];
const TITLE_TEXT = { color: PAPER.light, font: 'small' as const };
const COUNT_TEXT = { color: PAPER.light };

/** Formats numbers into strings only when they change, so steady frames don't allocate. */
export class NumberText {
  private value = NaN;
  text = '';
  /** How many times the string was rebuilt (for tests). */
  builds = 0;
  constructor(private readonly format: (n: number) => string) {}

  get(n: number): string {
    if (n !== this.value) {
      this.value = n;
      this.text = this.format(n);
      this.builds++;
    }
    return this.text;
  }
}

export const formatHudScore = (n: number): string =>
  String(Math.max(0, Math.floor(n))).padStart(SCORE_DIGITS, '0');

const formatCount = (n: number): string => String(Math.max(0, Math.floor(n)));

/** How the HUD looks right now, per world (tests and tools build many). Never part of the sim. */
export interface HudState {
  /** Fill fractions 0..1: on screen, where the ease began, and where it is going. */
  shown: number;
  from: number;
  target: number;
  /** Seconds into the ease. */
  t: number;
  /** `w.time` when the reading began: the title is timed from it. */
  startT: number;
  /** The next `lessonProgress` is where the reading starts (`?t=`): show it at once. */
  snap: boolean;
  /** The title in capitals, rebuilt when the spec changes. */
  titleSpec: LessonSpec | null;
  title: string;
  count: NumberText;
}

const states = new WeakMap<World, HudState>();

/** The HUD's state for a world `hudModule.init` ran on, if any. */
export function hudStateFor(w: World): HudState | undefined {
  return states.get(w);
}

function init(w: World): void {
  const s: HudState = {
    shown: 0,
    from: 0,
    target: 0,
    t: FILL_EASE,
    startT: w.time,
    snap: true,
    titleSpec: null,
    title: '',
    count: new NumberText(formatCount),
  };
  states.set(w, s);
  w.events.on('runStarted', () => {
    s.startT = w.time;
    s.snap = true;
  });
  w.events.on('lessonProgress', (e) => {
    const f = e.total > 0 ? Math.min(1, Math.max(0, e.done / e.total)) : 0;
    if (s.snap) {
      s.snap = false;
      s.shown = s.from = s.target = f;
      s.t = FILL_EASE;
    } else if (f !== s.target) {
      s.from = s.shown;
      s.target = f;
      s.t = 0;
    }
  });
}

const hudSystem: System = {
  name: 'hud',
  update(w, dt) {
    const s = states.get(w);
    if (!s || s.t >= FILL_EASE) return;
    s.t = Math.min(FILL_EASE, s.t + dt);
    const k = 1 - s.t / FILL_EASE;
    s.shown = s.target + (s.from - s.target) * k * k;
  },
};

/** The title's color `t` seconds into the reading, or null once it has gone. */
export function titleColor(t: number): string | null {
  if (t < TITLE_HOLD) return TITLE_COLORS[0] as string;
  const k = (t - TITLE_HOLD) / TITLE_FADE;
  if (k >= 1) return null;
  return TITLE_COLORS[1 + Math.min(2, Math.floor(k * 3))] as string;
}

let layout: HudLayout = computeHudLayout(defaultViewport(WORLD_W, 400, 0));

/** main.ts forwards every display layout here (`display.onResize`). */
export function setHudViewport(l: Layout): void {
  layout = computeHudLayout(viewportFromLayout(l));
}

/** True when a tap at logical buffer (x, y) lands on the pause button's hit area. */
export function hudPauseHit(x: number, y: number): boolean {
  return inRect(layout.pauseHit, x, y);
}

/**
 * Hands the HUD a tap at logical buffer (x, y). On the pause button it emits
 * `pauseRequested` and returns true: the tap is spent.
 */
export function hudTap(w: World, x: number, y: number): boolean {
  if (!hudPauseHit(x, y)) return false;
  w.events.emit('pauseRequested', {});
  return true;
}

/** The layout the HUD is drawing with (for tools, tests and the dev hooks). */
export function hudLayout(): HudLayout {
  return layout;
}

/** The layout for this renderer: one the display didn't describe (gallery, tests) gets the defaults. */
export function hudLayoutFor(r: Renderer): HudLayout {
  if (layout.height !== r.height || layout.pfTop !== r.offsetY || layout.width !== r.width) {
    layout = computeHudLayout(defaultViewport(r.width, r.height, r.offsetY));
  }
  return layout;
}

function drawBand(r: Renderer, b: Rect, edgeY: number): void {
  r.rect(b.x, b.y, b.w, b.h, BAND_COLOR);
  r.rect(b.x, edgeY, b.w, 1, PLUM.dark);
}

function titleOf(s: HudState, spec: LessonSpec): string {
  if (s.titleSpec !== spec) {
    s.titleSpec = spec;
    s.title = spec.title.toUpperCase();
  }
  return s.title;
}

// For a world the module was never started on (a tool drawing the layer by hand).
const looseCount = new NumberText(formatCount);

function draw(w: World, r: Renderer): void {
  const l = hudLayoutFor(r);
  const s = states.get(w);
  const spec = w.lesson.spec;

  // The HUD works in buffer coordinates.
  const oy = r.offsetY;
  const sx = r.shakeX;
  const sy = r.shakeY;
  r.offsetY = 0;
  r.shakeX = 0;
  r.shakeY = 0;

  if (l.topBand) drawBand(r, l.topBandRect, l.pfTop - 1);
  if (l.bottomBand) drawBand(r, l.bottomBandRect, l.pfBottom);

  const b = l.bar;
  if (spec.questions > 0) {
    // A 1 px rim, or the dark track is lost against the top of the sky.
    r.rect(b.x - 1, b.y - 1, b.w + 2, b.h + 2, NIGHT.base);
    r.rect(b.x, b.y, b.w, b.h, NIGHT.dark);
    const fill = Math.round(b.w * (s ? s.shown : 0));
    if (fill > 0) {
      r.rect(b.x, b.y, fill, b.h, TEAL.base);
      r.rect(b.x, b.y, fill, 1, TEAL.light);
    }
  } else {
    // Endless: there is no end to fill toward, so count what was answered right.
    r.sprite('icon_s5', b.x + 3, b.y + 3);
    r.text((s?.count ?? looseCount).get(w.lesson.right), b.x + 9, b.y - 1, COUNT_TEXT);
  }

  if (s) {
    const color = titleColor(w.time - s.startT);
    if (color) {
      TITLE_TEXT.color = color;
      r.text(titleOf(s, spec), b.x, l.titleY, TITLE_TEXT);
    }
  }

  // Lit candles are the misses left; the rightmost lit one is the next to go out.
  const total = spec.strikes;
  for (let i = 0; i < total; i++) {
    r.sprite(i < w.run.lives ? 'icon_candle' : 'icon_candle_out', candleX(l, i, total), l.candleY);
  }

  r.sprite('icon_pause', l.pauseIcon.x + 4, l.pauseIcon.y + 4);

  r.offsetY = oy;
  r.shakeX = sx;
  r.shakeY = sy;
}

export const hudModule: GameModule = {
  name: 'hud',
  init,
  systems: [hudSystem],
  layers: [{ name: 'hud', z: 100, draw }],
};
