// App icons composed from the game's own sprites and palette, so the PWA carries no
// hand-made image files. Pure: returns RGBA buffers.
import '../../src/art';
import { DUSK, GOLD, NIGHT, PAPER } from '../../src/gfx/palette';
import { getSpriteEntry, parseHex, type PixelBuffer } from '../../src/gfx/sprite';

export type IconStyle =
  /** Full-bleed square (PWA "any", apple-touch-icon, favicon). */
  | 'square'
  /** Same art inside the 80% maskable safe zone, the backdrop running to the edges. */
  | 'maskable';

// The unquantized background color, so the icon's edge matches the manifest's theme and
// background color (game.config.json → themeColor, index.html, capacitor.config.ts).
export const ICON_BG = '#080818';

/** The scene is drawn on a 64×64 "art pixel" grid; maskable icons add a margin around it. */
const ART = 64;
const MARGIN: Record<IconStyle, number> = { square: 0, maskable: 8 };

type Rgb = readonly [number, number, number];

function rgb(hex: string): Rgb {
  const c = parseHex('icon', hex);
  return [(c >> 16) & 255, (c >> 8) & 255, c & 255];
}

function spritePixels(id: string): PixelBuffer {
  const e = getSpriteEntry(id);
  if (!e || e.kind !== 'grid') throw new Error(`pwa icon: sprite "${id}" missing`);
  return e.pixels[0] as PixelBuffer;
}

function put(dst: PixelBuffer, x: number, y: number, c: Rgb): void {
  if (x < 0 || y < 0 || x >= dst.w || y >= dst.h) return;
  const i = (y * dst.w + x) * 4;
  dst.data[i] = c[0];
  dst.data[i + 1] = c[1];
  dst.data[i + 2] = c[2];
  dst.data[i + 3] = 255;
}

/** Copies `src` onto `dst` at (ox, oy), each source pixel `k`×`k` art pixels. */
function blit(dst: PixelBuffer, src: PixelBuffer, ox: number, oy: number, k = 1): void {
  for (let y = 0; y < src.h * k; y++) {
    for (let x = 0; x < src.w * k; x++) {
      const j = (Math.floor(y / k) * src.w + Math.floor(x / k)) * 4;
      if ((src.data[j + 3] ?? 0) === 0) continue;
      put(dst, ox + x, oy + y, [src.data[j] ?? 0, src.data[j + 1] ?? 0, src.data[j + 2] ?? 0]);
    }
  }
}

// The icon (docs/art-direction.md → "App icon"): the wheel's rim as a gold band with a
// tick at each quarter, and Vesper from her own sprite looking out of the middle.
const C = ART / 2;
/** Radii in art pixels, from the centre: the window, the inner ring, the band, the rim. */
const WINDOW_R = 23.5;
const INNER_R = 25;
const BAND_R = 29;
const RIM_R = 31;
/** Her sprite is drawn at two art pixels a pixel, placed so her glasses sit on the centre. */
const VESPER_K = 2;
const VESPER_AT = [5, 8] as const;

// [x, y, color]: in the corners outside the rim, and in the window behind her.
const STARS: readonly (readonly [number, number, string])[] = [
  [3, 4, PAPER.hot],
  [8, 1, DUSK.light],
  [59, 3, DUSK.hot],
  [62, 9, NIGHT.hot],
  [2, 57, NIGHT.hot],
  [6, 61, DUSK.hot],
  [60, 59, PAPER.hot],
  [56, 62, DUSK.light],
  [31, 11, DUSK.light],
  [46, 16, NIGHT.hot],
  [15, 20, NIGHT.hot],
  [50, 44, DUSK.light],
  [13, 45, NIGHT.hot],
];
// Stars in a maskable icon's margin, as fractions of the whole picture, clear of the corners.
const MARGIN_STARS: readonly (readonly [number, number])[] = [
  [0.3, 0.04],
  [0.72, 0.06],
  [0.04, 0.38],
  [0.95, 0.6],
  [0.2, 0.95],
  [0.64, 0.96],
];

/** Scene pixels that are art, and one that is bare backdrop: what the tests sample. */
export const ICON_ART_AT: readonly (readonly [number, number])[] = [
  // The rim's top, a quarter tick, the inner ring, her face.
  [32, 1],
  [59, 32],
  [32, 7],
  [32, 32],
];
export const ICON_BACKDROP_AT = [0, 0] as const;

/** The 64×64 scene (plus `margin` art pixels of backdrop on every side) at 1 px per art pixel. */
export function renderScene(margin = 0): PixelBuffer {
  const size = ART + margin * 2;
  const img: PixelBuffer = { w: size, h: size, data: new Uint8ClampedArray(size * size * 4) };
  const bg = rgb(ICON_BG);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) put(img, x, y, bg);
  if (margin > 0) {
    for (const [fx, fy] of MARGIN_STARS)
      put(img, Math.floor(fx * size), Math.floor(fy * size), rgb(NIGHT.hot));
  }
  const sky = rgb(NIGHT.dark);
  const band = rgb(NIGHT.base);
  const rim = rgb(GOLD.light);
  const inner = rgb(GOLD.base);
  for (let y = 0; y < ART; y++) {
    for (let x = 0; x < ART; x++) {
      const dx = x + 0.5 - C;
      const dy = y + 0.5 - C;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d >= RIM_R) continue;
      const tick = Math.abs(dx) < 1 || Math.abs(dy) < 1;
      put(
        img,
        margin + x,
        margin + y,
        d < WINDOW_R ? sky : d < INNER_R ? inner : d < BAND_R ? (tick ? rim : band) : rim,
      );
    }
  }
  for (const [x, y, color] of STARS) put(img, margin + x, margin + y, rgb(color));
  // Vesper, cut to the window so the rim frames her.
  const v = spritePixels('vesper_calm');
  for (let y = 0; y < v.h * VESPER_K; y++) {
    for (let x = 0; x < v.w * VESPER_K; x++) {
      const ax = VESPER_AT[0] + x;
      const ay = VESPER_AT[1] + y;
      if (Math.hypot(ax + 0.5 - C, ay + 0.5 - C) >= WINDOW_R) continue;
      const j = (Math.floor(y / VESPER_K) * v.w + Math.floor(x / VESPER_K)) * 4;
      if ((v.data[j + 3] ?? 0) === 0) continue;
      put(img, margin + ax, margin + ay, [v.data[j] ?? 0, v.data[j + 1] ?? 0, v.data[j + 2] ?? 0]);
    }
  }
  return img;
}

/** Nearest-neighbor upscale by an integer factor: keeps the pixel art crisp. */
function upscale(src: PixelBuffer, k: number): PixelBuffer {
  const w = src.w * k;
  const h = src.h * k;
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const j = (Math.floor(y / k) * src.w + Math.floor(x / k)) * 4;
      data.set(src.data.subarray(j, j + 4), (y * w + x) * 4);
    }
  }
  return { w, h, data };
}

/** Area-average downscale, for sizes that are not an integer multiple of the art grid. */
function downscale(src: PixelBuffer, size: number): PixelBuffer {
  const data = new Uint8ClampedArray(size * size * 4);
  const f = src.w / size;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const x0 = x * f;
      const y0 = y * f;
      const acc = [0, 0, 0, 0];
      let total = 0;
      for (let sy = Math.floor(y0); sy < Math.min(src.h, Math.ceil(y0 + f)); sy++) {
        const wy = Math.min(sy + 1, y0 + f) - Math.max(sy, y0);
        for (let sx = Math.floor(x0); sx < Math.min(src.w, Math.ceil(x0 + f)); sx++) {
          const wgt = wy * (Math.min(sx + 1, x0 + f) - Math.max(sx, x0));
          const j = (sy * src.w + sx) * 4;
          for (let c = 0; c < 4; c++) acc[c] = (acc[c] ?? 0) + (src.data[j + c] ?? 0) * wgt;
          total += wgt;
        }
      }
      const i = (y * size + x) * 4;
      for (let c = 0; c < 4; c++) data[i + c] = Math.round((acc[c] ?? 0) / total);
    }
  }
  return { w: size, h: size, data };
}

/** Renders a `size`×`size` opaque RGBA icon. */
export function renderIcon(size: number, style: IconStyle): PixelBuffer {
  const scene = renderScene(MARGIN[style]);
  const big = upscale(scene, Math.max(1, Math.ceil(size / scene.w)));
  return big.w === size ? big : downscale(big, size);
}

/** Launcher and splash art for the native shells, besides the plain `square` icon. */
export type NativeStyle =
  | 'square'
  /** Android legacy round launcher: the maskable art cut to a circle. */
  | 'round'
  /** Android adaptive foreground: the scene inside the 66% safe zone, transparent around it. */
  | 'foreground'
  /** Launch screen, any aspect: the scene small and centred on the background color. */
  | 'splash';

const NATIVE_FILL: Record<'foreground' | 'splash', number> = { foreground: 0.6, splash: 0.4 };

/** Renders a `w`×`h` RGBA launcher icon or splash for the iOS and Android projects. */
export function renderNativeAsset(w: number, h: number, style: NativeStyle): PixelBuffer {
  if (style === 'square') return renderIcon(Math.min(w, h), 'square');
  if (style === 'round') {
    const img = renderIcon(Math.min(w, h), 'maskable');
    const r2 = (img.w / 2) ** 2;
    for (let y = 0; y < img.h; y++) {
      for (let x = 0; x < img.w; x++) {
        if ((x + 0.5 - img.w / 2) ** 2 + (y + 0.5 - img.h / 2) ** 2 > r2)
          img.data[(y * img.w + x) * 4 + 3] = 0;
      }
    }
    return img;
  }
  const out: PixelBuffer = { w, h, data: new Uint8ClampedArray(w * h * 4) };
  if (style === 'splash') {
    const bg = rgb(ICON_BG);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) put(out, x, y, bg);
  }
  const target = Math.min(w, h) * NATIVE_FILL[style];
  // Whole multiples of the art grid stay crisp; tiny densities fall back to averaging.
  const size = target >= ART ? Math.floor(target / ART) * ART : Math.round(target);
  blit(out, renderIcon(size, 'square'), Math.floor((w - size) / 2), Math.floor((h - size) / 2));
  return out;
}
