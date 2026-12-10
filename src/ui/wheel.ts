// The chart wheel (docs/art-direction.md → "The wheel"): one chart or two, at any radius
// from 40 to 100, plotted pixel by pixel. The rings, spokes, signs and house numbers of a
// wheel are painted once into an offscreen canvas; a frame is that blit plus the glyphs.
import { BODIES, SIGNS, type Aspect, type BodyId, type Chart, type SignId } from '../astro/types';
import { ORBS, SIGN_FACTS } from '../content/zodiac';
import { CanvasRenderer } from '../gfx/canvasRenderer';
import {
  DUSK,
  ELEMENT_RAMPS,
  GOLD,
  mix,
  NIGHT,
  PAPER,
  ROSE,
  SLOT_TINTS,
  TEAL,
} from '../gfx/palette';
import type { Renderer } from '../gfx/renderer';
import {
  bodyIndex,
  COMPACT_BELOW,
  createRadii,
  glyphDistance2,
  HIT_RADIUS,
  houseAngle,
  layoutRing,
  lonAt,
  nearestGlyph,
  ringX,
  ringY,
  screenAngle,
  signAngle,
  signAt,
  sweepAt,
  trimmedLine,
  wheelBase,
  wheelRadii,
  type RingLayout,
  type WheelRadii,
} from './wheelGeometry';

export type WheelTints = Partial<Record<BodyId, string>>;

export interface WheelFocus {
  /** Bodies of `chart` to ring. */
  bodies?: readonly BodyId[] | null;
  /** Bodies of `other` to ring. */
  otherBodies?: readonly BodyId[] | null;
  sign?: SignId | null;
  /** The aspect to keep bright. It is drawn even when `aspects` does not list it. */
  aspect?: Aspect | null;
}

export interface WheelSpec {
  /** The centre, playfield px. */
  cx: number;
  cy: number;
  /** 40..100. */
  radius: number;
  /** The chart that orients the wheel; `null` draws the bare zodiac, Aries at 9 o'clock. */
  chart: Chart | null;
  /** A second chart makes a bi-wheel: `chart` on the inner ring, this one outside it. */
  other?: Chart | null;
  /** A color per body of a single wheel (palette colors only: each new one bakes a sheet). Default `PAPER.light`. */
  tints?: WheelTints | null;
  /** On a bi-wheel, the two people's slots (`SLOT_TINTS`). Default 0 and 1. */
  slot?: number;
  otherSlot?: number;
  /** Lines to draw, at most 8: natal aspects of `chart`, or with `other` the aspects between the two. */
  aspects?: readonly Aspect[] | null;
  focus?: WheelFocus | null;
  /** No house numbers and no retrograde marks. Default: true under radius 60. */
  mini?: boolean;
  /**
   * Which sign glyphs the band holds: `all`, `near` (the focused sign and its two
   * neighbours) or `none`. Default: `all`, or on a mini wheel with a chart `near`.
   */
  signs?: 'all' | 'near' | 'none';
  /** Draw only these bodies (and of `other`, `otherOnly`). Default: every known placement. */
  only?: readonly BodyId[] | null;
  otherOnly?: readonly BodyId[] | null;
  /** Seconds, for the focus pulse. */
  t: number;
  /** The cast: 0..0.5 the rings sweep in, 0.5..1 the planets arrive. Default 1. */
  progress?: number;
}

export type WheelHit = { body: BodyId; of: 'chart' | 'other' } | { sign: SignId } | null;

export const MAX_ASPECT_LINES = 8;
export const FOCUS_PERIOD = 1.6;
/** What everything out of focus is mixed down to. */
export const DIM = 0.6;

const DISC = NIGHT.dark;
const BODY_SPRITES: readonly string[] = BODIES.map((b) => `gp_${b}`);
const SIGN_SPRITES: readonly string[] = SIGNS.map((s) => SIGN_FACTS[s].glyph);
const SIGN_COLORS: readonly string[] = SIGNS.map((s) => ELEMENT_RAMPS[SIGN_FACTS[s].element].light);
const SIGN_HOT: readonly string[] = SIGNS.map((s) => ELEMENT_RAMPS[SIGN_FACTS[s].element].hot);
const HOUSE_LABELS: readonly string[] = Array.from({ length: 12 }, (_, i) => String(i + 1));

const dims = new Map<string, string>();

/** A color at 60% over the disc. Cached, so a palette color maps to one dim color for good. */
export function dimmed(color: string): string {
  let d = dims.get(color);
  if (!d) dims.set(color, (d = mix(color, DISC, 1 - DIM)));
  return d;
}

// Scratch: reused by every call, so a frame allocates nothing.
const radii = createRadii();
const tintOpts = { tint: '' };
const houseText = { font: 'small', align: 'center', shadow: false, color: '' } as {
  font: 'small';
  align: 'center';
  shadow: boolean;
  color: string;
};
const ends = new Int16Array(4);

// ---------------------------------------------------------------------------
// Plotting

function plot(
  r: Renderer,
  cx: number,
  cy: number,
  dx: number,
  dy: number,
  color: string,
  sweep: number,
): void {
  if (sweep < 1 && sweepAt(dx, dy) > sweep) return;
  r.rect(cx + dx, cy + dy, 1, 1, color);
}

/** Midpoint circle, one pixel at a time. */
function plotRing(
  r: Renderer,
  cx: number,
  cy: number,
  radius: number,
  color: string,
  sweep: number,
): void {
  let dx = Math.round(radius);
  let dy = 0;
  let err = 1 - dx;
  while (dx >= dy) {
    plot(r, cx, cy, dx, dy, color, sweep);
    plot(r, cx, cy, -dx, dy, color, sweep);
    plot(r, cx, cy, dx, -dy, color, sweep);
    plot(r, cx, cy, -dx, -dy, color, sweep);
    plot(r, cx, cy, dy, dx, color, sweep);
    plot(r, cx, cy, -dy, dx, color, sweep);
    plot(r, cx, cy, dy, -dx, color, sweep);
    plot(r, cx, cy, -dy, -dx, color, sweep);
    dy++;
    if (err < 0) {
      err += 2 * dy + 1;
    } else {
      dx--;
      err += 2 * (dy - dx) + 1;
    }
  }
}

/** Bresenham. Dotted: two pixels on, two off. */
function plotLine(
  r: Renderer,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: string,
  dotted: boolean,
): void {
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  let x = x0;
  let y = y0;
  for (let i = 0; ; i++) {
    if (!dotted || (i & 3) < 2) r.rect(x, y, 1, 1, color);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y += sy;
    }
  }
}

/** Part of a ring, anticlockwise from screen angle `a0` over `span` degrees. */
function plotArc(
  r: Renderer,
  cx: number,
  cy: number,
  radius: number,
  a0: number,
  span: number,
  color: string,
  dotted: boolean,
): void {
  const step = 40 / radius;
  let lastX = 0x7fff;
  let lastY = 0x7fff;
  let n = 0;
  for (let a = 0; a <= span; a += step) {
    const x = ringX(radius, a0 + a);
    const y = ringY(radius, a0 + a);
    if (x === lastX && y === lastY) continue;
    lastX = x;
    lastY = y;
    if (!dotted || (n & 3) < 2) r.rect(cx + x, cy + y, 1, 1, color);
    n++;
  }
}

// ---------------------------------------------------------------------------
// The static part

const SIGNS_ALL = 0;
const SIGNS_NONE = 1;
const SIGNS_NEAR = 2;

function near(sign: number, focus: number): boolean {
  const d = (sign - focus + 12) % 12;
  return d === 0 || d === 1 || d === 11;
}

/**
 * Disc, rings, spokes and sign glyphs. `sweep` under 1 draws only what
 * lies within that share of a clockwise turn from 9 o'clock (the cast).
 */
function paintStatic(
  r: Renderer,
  cx: number,
  cy: number,
  m: WheelRadii,
  base: number,
  signMode: number,
  focusSign: number,
  dim: boolean,
  sweep: number,
): void {
  const R = m.radius;
  r.circle(cx, cy, R, DISC, true);
  const line = dim ? dimmed(NIGHT.light) : NIGHT.light;
  plotRing(r, cx, cy, m.edge, line, sweep);
  for (let i = 0; i < 12; i++) {
    const a = screenAngle(i * 30, base);
    const x1 = ringX(R - 1, a);
    const y1 = ringY(R - 1, a);
    if (sweep < 1 && sweepAt(x1, y1) > sweep) continue;
    plotLine(
      r,
      cx + ringX(m.edge + 1, a),
      cy + ringY(m.edge + 1, a),
      cx + x1,
      cy + y1,
      line,
      false,
    );
  }
  plotRing(r, cx, cy, R, dim ? dimmed(PAPER.base) : PAPER.base, sweep);

  if (signMode !== SIGNS_NONE) {
    for (let i = 0; i < 12; i++) {
      if (signMode === SIGNS_NEAR && (focusSign < 0 || !near(i, focusSign))) continue;
      const a = signAngle(i, base);
      const x = ringX(m.sign, a);
      const y = ringY(m.sign, a);
      if (sweep < 1 && sweepAt(x, y) > sweep) continue;
      const lit = i === focusSign;
      const c = lit ? (SIGN_HOT[i] as string) : (SIGN_COLORS[i] as string);
      tintOpts.tint = dim && !lit ? dimmed(c) : c;
      r.sprite(SIGN_SPRITES[i] as string, cx + x, cy + y, tintOpts);
    }
  }
}

const MAX_STATIC = 48;
const statics = new Map<number, HTMLCanvasElement>();
// Sign glyphs overhang the rim by a pixel or two on the diagonals.
const MARGIN = 3;

function canCache(r: Renderer): boolean {
  return typeof document !== 'undefined' && !!r.ctx && typeof r.ctx.drawImage === 'function';
}

function staticCanvas(
  key: number,
  m: WheelRadii,
  base: number,
  signMode: number,
  focusSign: number,
  dim: boolean,
): HTMLCanvasElement {
  let c = statics.get(key);
  if (c) return c;
  if (statics.size >= MAX_STATIC) statics.clear();
  const half = m.radius + MARGIN;
  c = document.createElement('canvas');
  c.width = c.height = half * 2 + 1;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D unavailable');
  paintStatic(new CanvasRenderer(ctx), half, half, m, base, signMode, focusSign, dim, 1);
  statics.set(key, c);
  return c;
}

/** How many wheels' static parts are cached (for tests and the gallery). */
export function wheelCacheSize(): number {
  return statics.size;
}

// ---------------------------------------------------------------------------
// Layouts, cached per chart

interface CachedRing {
  key: number;
  /** Which bodies were asked for, a bit per `BODIES` index; 0 for all. */
  mask: number;
  layout: RingLayout;
}
const rings = new WeakMap<Chart, CachedRing[]>();

function ringOf(
  chart: Chart,
  base: number,
  ring: number,
  tick: number,
  aspect: number,
  retro: number,
  stub: number,
  only: readonly BodyId[] | null,
): RingLayout {
  const key =
    ring | (tick << 7) | (aspect << 14) | (retro << 21) | ((base / 30) << 25) | (stub << 29);
  // By content, not by reference: a caller may refill one array card after card.
  let mask = 0;
  if (only) for (let k = 0; k < only.length; k++) mask |= 1 << bodyIndex(only[k] as BodyId);
  let list = rings.get(chart);
  if (!list) rings.set(chart, (list = []));
  for (let i = 0; i < list.length; i++) {
    const c = list[i] as CachedRing;
    if (c.key === key && c.mask === mask) return c.layout;
  }
  if (list.length >= 32) list.length = 0;
  const layout = layoutRing(chart, { base, ring, tick, aspect, retro, stub, only });
  list.push({ key, mask, layout });
  return layout;
}

function innerRing(spec: WheelSpec, m: WheelRadii, base: number): RingLayout | null {
  if (!spec.chart) return null;
  // On a bi-wheel the inner ring's ticks stop in the gap between the two rings.
  const tick = spec.other ? m.ring + (m.compact ? 7 : 8) : m.edge - 1;
  const stub = spec.other || m.compact ? 0 : 3;
  return ringOf(spec.chart, base, m.ring, tick, m.aspect, m.retro, stub, spec.only ?? null);
}

function outerRing(spec: WheelSpec, m: WheelRadii, base: number): RingLayout | null {
  if (!spec.chart || !spec.other) return null;
  const stub = m.compact ? 0 : 3;
  return ringOf(
    spec.other,
    base,
    m.outer,
    m.edge - 1,
    m.aspect,
    m.retro,
    stub,
    spec.otherOnly ?? null,
  );
}

function measure(spec: WheelSpec): WheelRadii {
  const compact = spec.mini ?? spec.radius < COMPACT_BELOW;
  return wheelRadii(spec.radius, compact, !!(spec.chart && spec.other), radii);
}

// ---------------------------------------------------------------------------
// Drawing

function focused(f: WheelFocus | null | undefined): boolean {
  return (
    !!f &&
    ((f.bodies?.length ?? 0) > 0 || (f.otherBodies?.length ?? 0) > 0 || !!f.sign || !!f.aspect)
  );
}

function sameAspect(a: Aspect, b: Aspect): boolean {
  return a.kind === b.kind && a.a === b.a && a.b === b.b;
}

function aspectColor(a: Aspect): string {
  return a.kind === 'conjunction' ? GOLD.base : a.tone === 'easy' ? TEAL.base : ROSE.base;
}

function wideOrb(a: Aspect, bi: boolean): boolean {
  let allowed: number;
  if (bi) allowed = ORBS.synastry[a.kind];
  else {
    allowed = ORBS.natal[a.kind];
    if (a.a === 'sun' || a.a === 'moon' || a.b === 'sun' || a.b === 'moon') {
      allowed += ORBS.luminaryBonus;
    }
  }
  return a.orb > allowed / 2;
}

function drawAspect(
  r: Renderer,
  cx: number,
  cy: number,
  m: WheelRadii,
  a: Aspect,
  inner: RingLayout,
  outer: RingLayout | null,
  color: string,
): void {
  const i = bodyIndex(a.a);
  const j = bodyIndex(a.b);
  const to = outer ?? inner;
  if (!inner.shown[i] || !to.shown[j]) return;
  const dotted = wideOrb(a, !!outer);
  if (outer) {
    // Glyph to glyph, stopping short of both.
    const ok = trimmedLine(
      inner.x[i] as number,
      inner.y[i] as number,
      outer.x[j] as number,
      outer.y[j] as number,
      6,
      ends,
    );
    if (!ok) return;
    plotLine(
      r,
      cx + (ends[0] as number),
      cy + (ends[1] as number),
      cx + (ends[2] as number),
      cy + (ends[3] as number),
      color,
      dotted,
    );
    return;
  }
  if (a.kind === 'conjunction') {
    // A chord between two bodies this close is a dot: a conjunction is an arc instead.
    const ta = inner.trueAngle[i] as number;
    const tb = inner.trueAngle[j] as number;
    let span = (((tb - ta) % 360) + 360) % 360;
    let from = ta;
    if (span > 180) {
      span = 360 - span;
      from = tb;
    }
    plotArc(r, cx, cy, m.aspect, from - 2, span + 4, color, dotted);
    return;
  }
  plotLine(
    r,
    cx + (inner.ax[i] as number),
    cy + (inner.ay[i] as number),
    cx + (inner.ax[j] as number),
    cy + (inner.ay[j] as number),
    color,
    dotted,
  );
}

function drawAspects(
  r: Renderer,
  spec: WheelSpec,
  cx: number,
  cy: number,
  m: WheelRadii,
  inner: RingLayout,
  outer: RingLayout | null,
  dim: boolean,
): void {
  const list = spec.aspects ?? null;
  const lit = spec.focus?.aspect ?? null;
  let n = list ? Math.min(list.length, MAX_ASPECT_LINES) : 0;
  if (lit) {
    let listed = false;
    for (let k = 0; k < n; k++) {
      if (sameAspect((list as readonly Aspect[])[k] as Aspect, lit)) listed = true;
    }
    // A focused line from outside the list takes the last place.
    if (!listed && n === MAX_ASPECT_LINES) n--;
  }
  for (let k = 0; k < n; k++) {
    const a = (list as readonly Aspect[])[k] as Aspect;
    if (lit && sameAspect(a, lit)) continue;
    const c = aspectColor(a);
    drawAspect(r, cx, cy, m, a, inner, outer, dim ? dimmed(c) : c);
  }
  // The focused line last, so it lies over the others.
  if (lit) drawAspect(r, cx, cy, m, lit, inner, outer, aspectColor(lit));
}

/** How many of `total` planets the cast has brought in at `progress`. */
export function castCount(progress: number | undefined, total: number): number {
  if (progress === undefined || progress >= 1) return total;
  if (progress <= 0.5) return 0;
  return Math.min(total, Math.floor((progress - 0.5) * 2 * total + 1e-6));
}

function drawTicks(
  r: Renderer,
  cx: number,
  cy: number,
  l: RingLayout,
  dim: boolean,
  count: number,
): void {
  // Not a glyph color, so a tick is never read as part of the glyph it leads to.
  const tick = dim ? dimmed(NIGHT.hot) : NIGHT.hot;
  let seen = 0;
  for (let i = 0; i < BODIES.length && seen < count; i++) {
    if (!l.shown[i]) continue;
    seen++;
    if (!l.tick[i]) continue;
    plotLine(
      r,
      cx + (l.tx[i] as number),
      cy + (l.ty[i] as number),
      cx + (l.ex[i] as number),
      cy + (l.ey[i] as number),
      tick,
      false,
    );
  }
}

/** The numbers sit on a patch of disc, so a tick passes behind them. */
function drawHouses(
  r: Renderer,
  cx: number,
  cy: number,
  m: WheelRadii,
  dim: boolean,
  sweep: number,
): void {
  houseText.color = dim ? dimmed(DUSK.base) : DUSK.base;
  for (let h = 1; h <= 12; h++) {
    const a = houseAngle(h);
    const x = ringX(m.house, a);
    const y = ringY(m.house, a);
    if (sweep < 1 && sweepAt(x, y) > sweep) continue;
    r.rect(cx + x - (h > 9 ? 4 : 2), cy + y - 3, h > 9 ? 9 : 5, 7, DISC);
    r.text(HOUSE_LABELS[h - 1] as string, cx + x + 1, cy + y - 2, houseText);
  }
}

function drawGlyphs(
  r: Renderer,
  cx: number,
  cy: number,
  chart: Chart,
  l: RingLayout,
  compact: boolean,
  tints: WheelTints | null,
  flat: string,
  lit: readonly BodyId[] | null,
  dim: boolean,
  count: number,
): void {
  const n = BODIES.length;
  // Every backing before any glyph, so a neighbour's backing never clips one.
  let seen = 0;
  for (let i = 0; i < n && seen < count; i++) {
    if (!l.shown[i]) continue;
    seen++;
    const x = cx + (l.x[i] as number);
    const y = cy + (l.y[i] as number);
    r.rect(x - 5, y - 3, 11, 7, DISC);
    r.rect(x - 3, y - 5, 7, 11, DISC);
    r.rect(x - 4, y - 4, 9, 9, DISC);
  }
  seen = 0;
  for (let i = 0; i < n && seen < count; i++) {
    if (!l.shown[i]) continue;
    seen++;
    const body = BODIES[i] as BodyId;
    const on = !!lit && lit.includes(body);
    const c = tints?.[body] ?? flat;
    tintOpts.tint = dim && !on ? dimmed(c) : c;
    r.sprite(BODY_SPRITES[i] as string, cx + (l.x[i] as number), cy + (l.y[i] as number), tintOpts);
    if (!compact && chart.placements[body].retro) {
      tintOpts.tint = dim && !on ? dimmed(DUSK.hot) : DUSK.hot;
      r.sprite('icon_retro', cx + (l.rx[i] as number), cy + (l.ry[i] as number), tintOpts);
    }
  }
}

function drawFocusRings(
  r: Renderer,
  cx: number,
  cy: number,
  l: RingLayout,
  lit: readonly BodyId[] | null | undefined,
  color: string,
): void {
  if (!lit) return;
  for (let k = 0; k < lit.length; k++) {
    const i = bodyIndex(lit[k] as BodyId);
    if (!l.shown[i]) continue;
    r.circle(cx + (l.x[i] as number), cy + (l.y[i] as number), 6, color, false);
  }
}

/** The focus ring's color at `t`: three steps of gold, round and back every 1.6 s. */
export function focusColor(t: number): string {
  const s = Math.sin((t / FOCUS_PERIOD) * Math.PI * 2);
  return s > 0.5 ? GOLD.hot : s < -0.5 ? GOLD.base : GOLD.light;
}

export function drawWheel(r: Renderer, spec: WheelSpec): void {
  const progress = spec.progress ?? 1;
  if (progress <= 0) return;
  const cx = Math.round(spec.cx);
  const cy = Math.round(spec.cy);
  const m = measure(spec);
  const chart = spec.chart;
  const base = wheelBase(chart);
  const casting = progress < 1;
  const focus = casting ? null : spec.focus;
  const dim = focused(focus);
  const houses = !m.compact && !!chart && chart.timeKnown;
  const mode = spec.signs ?? (m.compact && chart ? 'near' : 'all');
  const signMode = mode === 'all' ? SIGNS_ALL : mode === 'none' ? SIGNS_NONE : SIGNS_NEAR;
  const focusSign = focus?.sign ? SIGNS.indexOf(focus.sign) : -1;

  const sweep = progress < 0.5 ? progress * 2 : 1;
  if (sweep < 1 || !canCache(r)) {
    paintStatic(r, cx, cy, m, base, signMode, focusSign, dim, sweep);
  } else {
    const key =
      m.radius |
      ((base / 30) << 7) |
      ((dim ? 1 : 0) << 12) |
      (signMode << 13) |
      ((focusSign + 1) << 15);
    const c = staticCanvas(key, m, base, signMode, focusSign, dim);
    const half = m.radius + MARGIN;
    r.ctx.drawImage(
      c,
      Math.round(cx + r.shakeX) - half,
      Math.round(cy + r.offsetY + r.shakeY) - half,
    );
  }
  if (sweep < 1) {
    if (houses) drawHouses(r, cx, cy, m, false, sweep);
    return;
  }

  const pulse = focusColor(spec.t);
  if (focusSign >= 0) {
    // The focused sign's segment of the band, outlined.
    const a = screenAngle(focusSign * 30, base);
    plotArc(r, cx, cy, m.radius, a, 30, pulse, false);
    plotArc(r, cx, cy, m.edge, a, 30, pulse, false);
    for (let k = 0; k < 2; k++) {
      const b = a + k * 30;
      plotLine(
        r,
        cx + ringX(m.edge, b),
        cy + ringY(m.edge, b),
        cx + ringX(m.radius, b),
        cy + ringY(m.radius, b),
        pulse,
        false,
      );
    }
  }
  if (!chart) return;

  const inner = innerRing(spec, m, base) as RingLayout;
  const outer = spec.other ? outerRing(spec, m, base) : null;
  if (!casting) drawAspects(r, spec, cx, cy, m, inner, outer, dim);

  const total = BODIES.length;
  const count = castCount(spec.progress, outer ? total * 2 : total);
  drawTicks(r, cx, cy, inner, dim, count);
  if (outer) drawTicks(r, cx, cy, outer, dim, count - total);
  if (houses) drawHouses(r, cx, cy, m, dim, 1);
  const lit = focus?.bodies ?? null;
  if (outer && spec.other) {
    const a = SLOT_TINTS[spec.slot ?? 0] ?? PAPER.light;
    const b = SLOT_TINTS[spec.otherSlot ?? 1] ?? PAPER.light;
    drawGlyphs(r, cx, cy, chart, inner, m.compact, null, a, lit, dim, count);
    const litOther = focus?.otherBodies ?? null;
    drawGlyphs(r, cx, cy, spec.other, outer, m.compact, null, b, litOther, dim, count - total);
  } else {
    const tints = spec.tints ?? null;
    drawGlyphs(r, cx, cy, chart, inner, m.compact, tints, PAPER.light, lit, dim, count);
  }
  if (focus) {
    drawFocusRings(r, cx, cy, inner, focus.bodies, pulse);
    if (outer) drawFocusRings(r, cx, cy, outer, focus.otherBodies, pulse);
  }
}

/**
 * What a tap at (x, y), in the spec's own coordinates, lands on: the nearest glyph within
 * 14 px, else the sign whose band segment is under the point, else null.
 */
export function wheelHit(spec: WheelSpec, x: number, y: number): WheelHit {
  const dx = Math.round(x) - Math.round(spec.cx);
  const dy = Math.round(y) - Math.round(spec.cy);
  const m = measure(spec);
  const base = wheelBase(spec.chart);
  const inner = innerRing(spec, m, base);
  const outer = outerRing(spec, m, base);
  const i = inner ? nearestGlyph(inner, dx, dy, HIT_RADIUS) : -1;
  const j = outer ? nearestGlyph(outer, dx, dy, HIT_RADIUS) : -1;
  if (
    j >= 0 &&
    (i < 0 ||
      glyphDistance2(outer as RingLayout, j, dx, dy) <
        glyphDistance2(inner as RingLayout, i, dx, dy))
  ) {
    return { body: BODIES[j] as BodyId, of: 'other' };
  }
  if (i >= 0) return { body: BODIES[i] as BodyId, of: 'chart' };
  const d2 = dx * dx + dy * dy;
  const out = m.radius + 0.5;
  if (d2 > out * out || d2 < m.edge * m.edge) return null;
  return { sign: signAt(lonAt(dx, dy, base)) };
}
