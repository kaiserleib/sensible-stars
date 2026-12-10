// The one night sky behind every screen: four flat bands, a fixed field of stars, a few
// of them twinkling, and now and then a slow shooting star. Presentation only: its rng
// is its own and is drawn from once, at load, so the sky is the same every visit.
import { createRng } from '../engine/rng';
import { DUSK, GOLD, mix, NIGHT, PAPER } from '../gfx/palette';
import type { Renderer } from '../gfx/renderer';

export interface NightOpts {
  /** The window frame and candle stub along the bottom edge (the title). */
  sill?: boolean;
}

const W = 240;
/** Stars are placed once over the tallest buffer; a shorter one shows the top of the same sky. */
const SKY_H = 520;
/** About 70 of these are on screen at 400 px tall. */
export const STAR_COUNT = 90;
export const SILL_H = 24;

// [share of the height where the band ends, colour], top band first.
const BANDS: readonly (readonly [number, string])[] = [
  [0.4, NIGHT.outline],
  [0.65, mix(NIGHT.outline, NIGHT.dark, 0.5)],
  [0.85, NIGHT.dark],
  [1, NIGHT.base],
];

// Dim to bright. Most stars sit on the first two steps so text stays the brightest thing.
const TINTS: readonly string[] = [NIGHT.hot, DUSK.base, DUSK.light, DUSK.hot, PAPER.light];

const starX = new Uint8Array(STAR_COUNT);
const starY = new Uint16Array(STAR_COUNT);
const starTint = new Uint8Array(STAR_COUNT);
/** Seconds per twinkle cycle; 0 for a star that holds still. */
const starPeriod = new Float32Array(STAR_COUNT);
const starPhase = new Float32Array(STAR_COUNT);

{
  const rng = createRng('sensible-night');
  for (let i = 0; i < STAR_COUNT; i++) {
    starX[i] = rng.int(1, W - 2);
    starY[i] = rng.int(1, SKY_H - 2);
    const twinkles = i % 10 === 0;
    const roll = rng.next();
    starTint[i] = twinkles ? 3 : roll < 0.5 ? 0 : roll < 0.85 ? 1 : 2;
    starPeriod[i] = twinkles ? rng.range(2, 5) : 0;
    starPhase[i] = rng.next();
  }
}

/** Where star `i` sits in the 240×520 sky (tests and the gallery). */
export function starAt(i: number, out: { x: number; y: number }): void {
  out.x = starX[i] as number;
  out.y = starY[i] as number;
}

/** True for the tenth of the stars that twinkle. */
export function starTwinkles(i: number): boolean {
  return (starPeriod[i] as number) > 0;
}

// --- The shooting star -------------------------------------------------------

export const SHOOT_MIN_GAP = 40;
export const SHOOT_MAX_GAP = 90;
/** Seconds it is visible. */
export const SHOOT_TIME = 1.6;
/** px/s along x; it falls at half that. Well under the 120 px/s limit. */
const SHOOT_SPEED = 80;
const TAIL: readonly string[] = [PAPER.light, DUSK.hot, DUSK.light, DUSK.base, NIGHT.hot];

/** A number in [0, 1) from an integer, the same every time. */
function hash01(n: number): number {
  let h = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 15), 0xc2b2ae35);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}

function gap(k: number): number {
  return SHOOT_MIN_GAP + hash01(k * 3 + 1) * (SHOOT_MAX_GAP - SHOOT_MIN_GAP);
}

// The clock only runs forward, so remember which star we are waiting on.
let shootK = 0;
let shootStart = gap(0);

export interface Shooting {
  /** Which shooting star this is (0 is the first). */
  k: number;
  /** Head position in buffer px. */
  x: number;
  y: number;
  /** -1 moving left, 1 moving right. */
  dir: number;
}

/** Fills `out` and returns true while a shooting star is in the sky at `t` seconds. */
export function shootingAt(t: number, out: Shooting): boolean {
  if (t < shootStart - gap(shootK)) {
    shootK = 0;
    shootStart = gap(0);
  }
  while (t >= shootStart + SHOOT_TIME) {
    shootK++;
    shootStart += gap(shootK);
  }
  const age = t - shootStart;
  if (age < 0) return false;
  const dir = hash01(shootK * 3 + 2) < 0.5 ? -1 : 1;
  const x0 = 60 + Math.floor(hash01(shootK * 3 + 3) * 120);
  const y0 = 16 + Math.floor(hash01(shootK * 3 + 4) * 110);
  const d = Math.floor(age * SHOOT_SPEED);
  out.k = shootK;
  out.dir = dir;
  out.x = x0 + dir * d;
  out.y = y0 + (d >> 1);
  return true;
}

/** When shooting star `k` appears, in seconds (the gallery jumps its clock to it). */
export function shootingTime(k: number): number {
  let t = 0;
  for (let i = 0; i <= k; i++) t += gap(i);
  return t;
}

const shot: Shooting = { k: 0, x: 0, y: 0, dir: 1 };

// --- Drawing -----------------------------------------------------------------

function drawStars(r: Renderer, t: number): void {
  const h = r.height;
  for (let i = 0; i < STAR_COUNT; i++) {
    const y = starY[i] as number;
    if (y >= h) continue;
    const x = starX[i] as number;
    const period = starPeriod[i] as number;
    if (period === 0) {
      r.rect(x, y, 1, 1, TINTS[starTint[i] as number] as string);
      continue;
    }
    // A triangle wave stepped into four levels: dim, plain, bright, and a small cross.
    const u = (t / period + (starPhase[i] as number)) % 1;
    const level = Math.min(3, Math.floor((u < 0.5 ? u * 2 : 2 - u * 2) * 4));
    if (level === 3) {
      r.rect(x - 1, y, 3, 1, TINTS[2] as string);
      r.rect(x, y - 1, 1, 3, TINTS[2] as string);
    }
    r.rect(x, y, 1, 1, TINTS[level + 1] as string);
  }
}

function drawShooting(r: Renderer, t: number): void {
  if (!shootingAt(t, shot)) return;
  for (let i = TAIL.length - 1; i >= 0; i--) {
    // Two px of tail per step, trailing up and behind the head.
    const x = shot.x - shot.dir * i * 2;
    const y = shot.y - i;
    if (i === 0) r.rect(x, y, 1, 1, TAIL[0] as string);
    else r.rect(shot.dir > 0 ? x : x - 1, y, 2, 1, TAIL[i] as string);
  }
}

const WOOD = PAPER.outline;
const WOOD_LIT = PAPER.dark;
const WOOD_FACE = mix(PAPER.outline, PAPER.dark, 0.25);
const WOOD_SHADE = mix(PAPER.outline, NIGHT.outline, 0.5);

/** The bottom of a window frame and a candle stub, over the last 24 px of the buffer. */
export function drawSill(r: Renderer, t: number): void {
  const oy = r.offsetY;
  const sx = r.shakeX;
  const sy = r.shakeY;
  r.offsetY = 0;
  r.shakeX = 0;
  r.shakeY = 0;
  const w = r.width;
  const top = r.height - SILL_H;
  // The frame's corners and bottom rail.
  r.rect(0, top, 5, 14, WOOD);
  r.rect(4, top, 1, 9, WOOD_SHADE);
  r.rect(w - 5, top, 5, 14, WOOD);
  r.rect(w - 5, top, 1, 9, WOOD_LIT);
  r.rect(0, top + 8, w, 1, WOOD_LIT);
  r.rect(0, top + 9, w, 4, WOOD);
  // The sill board stands proud of the rail: a lit top edge, then its face.
  r.rect(0, top + 13, w, 1, PAPER.base);
  r.rect(0, top + 14, w, 10, WOOD_FACE);
  r.rect(0, top + 15, w, 1, WOOD_LIT);
  r.rect(0, r.height - 1, w, 1, WOOD_SHADE);

  // The candle stub, right of centre: wax, a wick, and a flame that leans now and then.
  const cx = w - 40;
  const base = top + 13;
  r.rect(cx - 5, base - 1, 11, 1, PAPER.dark);
  r.rect(cx - 3, base - 7, 7, 6, PAPER.base);
  r.rect(cx - 3, base - 7, 2, 6, PAPER.light);
  r.rect(cx + 3, base - 7, 1, 6, PAPER.dark);
  r.rect(cx - 2, base - 8, 5, 1, PAPER.light);
  r.rect(cx, base - 9, 1, 1, PAPER.outline);
  const lean = Math.floor(t / 0.9) % 4 === 3 ? 1 : 0;
  r.rect(cx - 1, base - 12, 3, 3, GOLD.base);
  r.rect(cx, base - 12, 1, 2, GOLD.hot);
  r.rect(cx + lean, base - 13, 1, 1, GOLD.light);
  r.offsetY = oy;
  r.shakeX = sx;
  r.shakeY = sy;
}

/** Fills the whole buffer with the night sky. `t` in seconds. */
export function drawNight(r: Renderer, t: number, opts?: NightOpts): void {
  const oy = r.offsetY;
  const sx = r.shakeX;
  const sy = r.shakeY;
  r.offsetY = 0;
  r.shakeX = 0;
  r.shakeY = 0;
  const h = r.height;
  let y = 0;
  for (let i = 0; i < BANDS.length; i++) {
    const band = BANDS[i] as readonly [number, string];
    const end = i === BANDS.length - 1 ? h : Math.round(h * band[0]);
    r.rect(0, y, r.width, end - y, band[1]);
    y = end;
  }
  drawStars(r, t);
  drawShooting(r, t);
  r.offsetY = oy;
  r.shakeX = sx;
  r.shakeY = sy;
  if (opts?.sill) drawSill(r, t);
}
