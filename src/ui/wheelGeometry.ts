// Where everything on the chart wheel goes (docs/art-direction.md → "The wheel"). Pure:
// no canvas, no renderer. Positions are whole pixels, as offsets from the wheel's centre
// (+x right, +y down), so one layout serves a wheel wherever it is drawn.
import { BODIES, SIGNS, type BodyId, type Chart, type SignId } from '../astro/types';

const RAD = Math.PI / 180;

/** Glyphs closer than this along their ring are fanned apart. */
export const GLYPH_GAP = 11;
/** A tap picks the nearest glyph within this many px. */
export const HIT_RADIUS = 14;
/** Below this radius a wheel is laid out as the mini wheel is: no house numbers, no retrograde marks. */
export const COMPACT_BELOW = 60;
export const MIN_RADIUS = 40;
export const MAX_RADIUS = 100;

function norm(deg: number): number {
  const x = ((deg % 360) + 360) % 360;
  return x >= 360 ? 0 : x;
}

/**
 * The longitude drawn at 9 o'clock: the first degree of the rising sign, or 0° Aries for
 * a chart without a birth time (and for the bare zodiac, `null`).
 */
export function wheelBase(chart: Chart | null): number {
  if (!chart || !chart.timeKnown || !chart.placements.asc.known) return 0;
  return Math.floor(norm(chart.placements.asc.lon) / 30) * 30;
}

/** A longitude's angle on screen: degrees anticlockwise from 3 o'clock, 0 <= a < 360. */
export function screenAngle(lon: number, base: number): number {
  return norm(180 + lon - base);
}

/** The x offset from the centre of a point at `angle` (as `screenAngle` gives it) on a ring. */
export function ringX(radius: number, angle: number): number {
  // + 0: never -0, which typed arrays and tests tell apart from 0.
  return Math.round(radius * Math.cos(angle * RAD)) + 0;
}

/** The y offset (down is positive: screen angles run anticlockwise as you look at them). */
export function ringY(radius: number, angle: number): number {
  return Math.round(-radius * Math.sin(angle * RAD)) + 0;
}

/** The longitude under an offset from the centre: the inverse of `screenAngle`. */
export function lonAt(dx: number, dy: number, base: number): number {
  return norm(Math.atan2(-dy, dx) / RAD - 180 + base);
}

/** How far clockwise from 9 o'clock an offset is, 0..1: what the cast's sweep compares against. */
export function sweepAt(dx: number, dy: number): number {
  const a = Math.atan2(-dy, -dx) / RAD;
  return (a < 0 ? a + 360 : a) / 360 + 0;
}

/** The sign under a longitude. */
export function signAt(lon: number): SignId {
  return SIGNS[Math.floor(norm(lon) / 30) % 12] as SignId;
}

// ---------------------------------------------------------------------------
// Radii

export interface WheelRadii {
  /** The outer ring. */
  radius: number;
  /** Width of the sign band between the outer ring and `edge`. */
  band: number;
  /** The band's inner ring. */
  edge: number;
  /** Where the sign glyphs' centres sit. */
  sign: number;
  /** Where the house numbers' centres sit; 0 on a compact wheel. */
  house: number;
  /** The planet ring of the chart (the inner one on a bi-wheel). */
  ring: number;
  /** The other person's ring on a bi-wheel, else 0. */
  outer: number;
  /** Where a single chart's aspect lines end. */
  aspect: number;
  /** How far inside its glyph a retrograde mark sits; 0 on a compact wheel. */
  retro: number;
  compact: boolean;
}

/** 9 px at radius 44, 11 px at radius 100. */
export function bandWidth(radius: number): number {
  const w = Math.round(9 + (radius - 44) / 28);
  return w < 9 ? 9 : w > 11 ? 11 : w;
}

/** Fills `out` (so a frame allocates nothing) and returns it. */
export function wheelRadii(
  radius: number,
  compact: boolean,
  bi: boolean,
  out: WheelRadii,
): WheelRadii {
  const R = Math.round(
    radius < MIN_RADIUS ? MIN_RADIUS : radius > MAX_RADIUS ? MAX_RADIUS : radius,
  );
  const band = bandWidth(R);
  const edge = R - band - 1;
  out.radius = R;
  out.band = band;
  out.edge = edge;
  out.sign = R - 1 - (band - 1) / 2;
  out.compact = compact;
  if (compact) {
    out.house = 0;
    out.retro = 0;
    out.outer = bi ? edge - 7 : 0;
    out.ring = bi ? edge - 19 : edge - 7;
    out.aspect = out.ring - 7;
  } else {
    out.house = edge - 7;
    out.retro = 8;
    out.outer = bi ? edge - 16 : 0;
    out.ring = bi ? edge - 33 : edge - 16;
    out.aspect = out.ring - 12;
  }
  return out;
}

export function createRadii(): WheelRadii {
  return {
    radius: 0,
    band: 0,
    edge: 0,
    sign: 0,
    house: 0,
    ring: 0,
    outer: 0,
    aspect: 0,
    retro: 0,
    compact: false,
  };
}

// ---------------------------------------------------------------------------
// The fan-out

/**
 * Spreads angles (degrees) so that neighbours are at least `minGap` apart: a run of
 * angles closer than that is laid out `minGap` apart, centred on the run's mean, in its
 * original order. An angle with room around it does not move. `skip[i]` leaves `i` out
 * (its result is its own angle). When there are more than fit round the whole ring, the
 * gap shrinks to what does fit.
 */
export function fanOut(
  angles: ArrayLike<number>,
  minGap: number,
  skip?: ArrayLike<number | boolean>,
): number[] {
  const out: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i < angles.length; i++) {
    out.push(norm(angles[i] as number));
    if (!skip?.[i]) idx.push(i);
  }
  const n = idx.length;
  if (n < 2) return out;
  const gap = Math.min(minGap, 360 / n);
  idx.sort((a, b) => (out[a] as number) - (out[b] as number) || a - b);

  // Cut the circle at its widest empty stretch, so no run crosses the cut.
  let cut = 0;
  let widest = -1;
  for (let k = 0; k < n; k++) {
    const a = out[idx[k] as number] as number;
    const b = out[idx[(k + 1) % n] as number] as number;
    const d = k === n - 1 ? b + 360 - a : b - a;
    if (d > widest) {
      widest = d;
      cut = (k + 1) % n;
    }
  }
  const order: number[] = [];
  const at: number[] = [];
  for (let k = 0; k < n; k++) {
    const i = idx[(cut + k) % n] as number;
    order.push(i);
    at.push((out[i] as number) + (cut + k >= n ? 360 : 0));
  }

  // Pool neighbours: each run is [first, count, sum of true angles].
  const first: number[] = [];
  const count: number[] = [];
  const sum: number[] = [];
  const lo = (c: number): number =>
    (sum[c] as number) / (count[c] as number) - (((count[c] as number) - 1) * gap) / 2;
  const hi = (c: number): number => lo(c) + ((count[c] as number) - 1) * gap;
  for (let k = 0; k < n; k++) {
    first.push(k);
    count.push(1);
    sum.push(at[k] as number);
    while (first.length > 1 && lo(first.length - 1) - hi(first.length - 2) < gap - 1e-9) {
      const c = count.pop() as number;
      const s = sum.pop() as number;
      first.pop();
      (count[count.length - 1] as number) += c;
      (sum[sum.length - 1] as number) += s;
    }
  }
  // Two runs that would meet across the cut: only when the ring is all but full.
  if (first.length > 1 && lo(0) + 360 - hi(first.length - 1) < gap - 1e-9) {
    let total = 0;
    for (let k = 0; k < n; k++) total += at[k] as number;
    first.length = count.length = sum.length = 0;
    first.push(0);
    count.push(n);
    sum.push(total);
  }
  for (let c = 0; c < first.length; c++) {
    const start = lo(c);
    for (let j = 0; j < (count[c] as number); j++) {
      out[order[(first[c] as number) + j] as number] = norm(start + j * gap);
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// One chart's glyphs on a ring

/** Indexed as `BODIES`. Offsets from the wheel's centre. */
export interface RingLayout {
  /** 1 where the body is drawn: its placement is known and it is not filtered out. */
  shown: Uint8Array;
  /** The glyph's centre. */
  x: Int16Array;
  y: Int16Array;
  /** 1 where the glyph has a tick. */
  tick: Uint8Array;
  /** The tick: from the true position (`tx`, `ty`) toward the glyph (`ex`, `ey`). */
  tx: Int16Array;
  ty: Int16Array;
  ex: Int16Array;
  ey: Int16Array;
  /** The true position on the aspect circle. */
  ax: Int16Array;
  ay: Int16Array;
  /** Where a retrograde mark goes. */
  rx: Int16Array;
  ry: Int16Array;
  /** Screen angles, degrees: where the glyph is, and where the body really is. */
  angle: Float32Array;
  trueAngle: Float32Array;
}

export interface RingOptions {
  /** The longitude at 9 o'clock (`wheelBase` of the chart that orients the wheel). */
  base: number;
  /** The ring the glyphs sit on. */
  ring: number;
  /** Where a tick starts: the band's inner edge, or the gap between a bi-wheel's rings. */
  tick: number;
  /** Radius for aspect line ends. */
  aspect: number;
  /** How far inside the glyph its retrograde mark sits. */
  retro: number;
  /**
   * The length of the tick a glyph keeps when it sits at its true position; 0 for none.
   * A glyph that was fanned aside is always joined to its true position by a line.
   */
  stub: number;
  /** Draw only these bodies. Default: every known one. */
  only?: readonly BodyId[] | null;
}

const BODY_INDEX: Readonly<Record<BodyId, number>> = Object.fromEntries(
  BODIES.map((b, i) => [b, i]),
) as Record<BodyId, number>;

/** A body's index in `BODIES`, which is how a `RingLayout` is indexed. */
export function bodyIndex(body: BodyId): number {
  return BODY_INDEX[body];
}

/** Places every known body of `chart` on a ring, fanned where they crowd. */
export function layoutRing(chart: Chart, o: RingOptions): RingLayout {
  const n = BODIES.length;
  const l: RingLayout = {
    shown: new Uint8Array(n),
    tick: new Uint8Array(n),
    x: new Int16Array(n),
    y: new Int16Array(n),
    tx: new Int16Array(n),
    ty: new Int16Array(n),
    ex: new Int16Array(n),
    ey: new Int16Array(n),
    ax: new Int16Array(n),
    ay: new Int16Array(n),
    rx: new Int16Array(n),
    ry: new Int16Array(n),
    angle: new Float32Array(n),
    trueAngle: new Float32Array(n),
  };
  const angles: number[] = [];
  const skip: boolean[] = [];
  for (let i = 0; i < n; i++) {
    const body = BODIES[i] as BodyId;
    const p = chart.placements[body];
    const on = p.known && (!o.only || o.only.includes(body));
    l.shown[i] = on ? 1 : 0;
    skip.push(!on);
    angles.push(screenAngle(p.lon, o.base));
  }
  const gapDeg = GLYPH_GAP / o.ring / RAD;
  const placed = fanOut(angles, gapDeg, skip);
  for (let i = 0; i < n; i++) {
    const t = angles[i] as number;
    const a = placed[i] as number;
    l.trueAngle[i] = t;
    l.angle[i] = a;
    l.x[i] = ringX(o.ring, a);
    l.y[i] = ringY(o.ring, a);
    l.tx[i] = ringX(o.tick, t);
    l.ty[i] = ringY(o.tick, t);
    let moved = Math.abs(a - t);
    if (moved > 180) moved = 360 - moved;
    if (moved * RAD * o.ring > 1.5) {
      const end = Math.min(o.ring + 7, o.tick - 1);
      l.ex[i] = ringX(end, a);
      l.ey[i] = ringY(end, a);
      l.tick[i] = l.shown[i] as number;
    } else {
      l.ex[i] = ringX(o.tick - o.stub + 1, t);
      l.ey[i] = ringY(o.tick - o.stub + 1, t);
      l.tick[i] = o.stub > 0 ? (l.shown[i] as number) : 0;
    }
    l.ax[i] = ringX(o.aspect, t);
    l.ay[i] = ringY(o.aspect, t);
    l.rx[i] = ringX(o.ring - o.retro, a);
    l.ry[i] = ringY(o.ring - o.retro, a);
  }
  return l;
}

/** The shown glyph nearest to an offset from the centre: its `BODIES` index, or -1 beyond `within` px. */
export function nearestGlyph(l: RingLayout, dx: number, dy: number, within = HIT_RADIUS): number {
  let best = -1;
  let bestD = within * within;
  for (let i = 0; i < l.shown.length; i++) {
    if (!l.shown[i]) continue;
    const ex = (l.x[i] as number) - dx;
    const ey = (l.y[i] as number) - dy;
    const d = ex * ex + ey * ey;
    if (d <= bestD) {
      bestD = d;
      best = i;
    }
  }
  return best;
}

/** The squared distance from an offset to glyph `i`. */
export function glyphDistance2(l: RingLayout, i: number, dx: number, dy: number): number {
  const ex = (l.x[i] as number) - dx;
  const ey = (l.y[i] as number) - dy;
  return ex * ex + ey * ey;
}

// ---------------------------------------------------------------------------
// House numbers, sign glyphs, aspect lines

/** The screen angle of the middle of sign `index` (0 = Aries). */
export function signAngle(index: number, base: number): number {
  return screenAngle(index * 30 + 15, base);
}

/** The screen angle of the middle of house 1..12: whole-sign houses, counted from the rising sign. */
export function houseAngle(house: number): number {
  return norm(180 + (house - 1) * 30 + 15);
}

/** Line ends, written as x0, y0, x1, y1. */
export type Ends = Int16Array;

/**
 * A line between two glyphs, stopping `trim` px short of each centre, written into
 * `out`. False when the glyphs are too close for any line to be left.
 */
export function trimmedLine(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  trim: number,
  out: Ends,
): boolean {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.sqrt(dx * dx + dy * dy);
  if (len <= trim * 2 + 1) return false;
  const ux = (dx / len) * trim;
  const uy = (dy / len) * trim;
  out[0] = Math.round(x0 + ux);
  out[1] = Math.round(y0 + uy);
  out[2] = Math.round(x1 - ux);
  out[3] = Math.round(y1 - uy);
  return true;
}
