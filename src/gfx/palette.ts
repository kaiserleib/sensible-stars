// SNES BGR555: 5 bits per channel, so every channel is a multiple of 8 (0..248).
// Material ramps run outline → dark → base → light → hot with the light source at the top-left.
// The outline is a dark shade of the ramp's own hue, never pure black.
// These values are a starting kit: the art ticket replaces them per docs/art-direction.md.

function q(v: number): number {
  const c = Math.round(v / 8) * 8;
  return c < 0 ? 0 : c > 248 ? 248 : c;
}

/** One channel quantized to BGR555 (a multiple of 8 in 0..248), for code that works in numbers. */
export const snesChannel = q;

function hex2(v: number): string {
  return v.toString(16).padStart(2, '0');
}

/** Quantizes to 15-bit color: `snes('#2244a3')` or `snes(34, 68, 163)` → `'#2040a0'`. */
export function snes(hexOrR: string | number, g?: number, b?: number): string {
  let r: number;
  if (typeof hexOrR === 'string') {
    const m = /^#?([0-9a-f]{6})$/i.exec(hexOrR.trim());
    if (!m) throw new Error(`snes(): bad color "${hexOrR}"`);
    const n = parseInt(m[1] as string, 16);
    r = (n >> 16) & 255;
    g = (n >> 8) & 255;
    b = n & 255;
  } else {
    r = hexOrR;
  }
  return `#${hex2(q(r))}${hex2(q(g ?? 0))}${hex2(q(b ?? 0))}`;
}

/** True if `hex` is `#rrggbb` with every channel a multiple of 8. */
export function isSnesColor(hex: string): boolean {
  const m = /^#([0-9a-f]{6})$/.exec(hex);
  if (!m) return false;
  const n = parseInt(m[1] as string, 16);
  return ((n >> 16) & 7) === 0 && ((n >> 8) & 7) === 0 && (n & 7) === 0;
}

/** Linear blend of two colors, re-quantized. For building in-between ramp steps and gradients. */
export function mix(a: string, b: string, t: number): string {
  const x = parseInt(a.slice(1), 16);
  const y = parseInt(b.slice(1), 16);
  const ch = (s: number) => ((x >> s) & 255) + (((y >> s) & 255) - ((x >> s) & 255)) * t;
  return snes(ch(16), ch(8), ch(0));
}

type Ramp = Readonly<Record<string, string>>;

function ramp<T extends Record<string, string>>(r: T): Readonly<T> {
  const out: Record<string, string> = {};
  for (const k in r) out[k] = snes(r[k] as string);
  return Object.freeze(out) as Readonly<T>;
}

/** Default sprite outline: a near-black violet, never pure black. */
export const OUTLINE = snes('#100818');
export const WHITE = snes('#f8f8f8');
export const BLACK = snes('#000000');
export const TRANSPARENT = 'transparent';

/** Key layout shared by every material ramp, so one sprite grid can be re-skinned by swapping ramps. */
export type ColorRamp = Readonly<{
  outline: string;
  dark: string;
  base: string;
  light: string;
  hot: string;
}>;

function ramp5(outline: string, dark: string, base: string, light: string, hot: string): ColorRamp {
  return ramp({ outline, dark, base, light, hot });
}

// Six hues around the wheel.
export const PINK = ramp5('#58083c', '#b01070', '#ff2a9d', '#ff80c8', '#ffd0ec');
export const ORANGE = ramp5('#581808', '#b84008', '#ff6c11', '#ffa858', '#ffe0b0');
export const YELLOW = ramp5('#583800', '#b88800', '#f9c80e', '#ffe870', '#fff8c8');
export const MINT = ramp5('#064830', '#10a068', '#3dffb0', '#98ffd8', '#e0fff0');
export const CYAN = ramp5('#063c58', '#1090b0', '#2de2e6', '#90f4f8', '#e0ffff');
export const VIOLET = ramp5('#281060', '#6028b8', '#9d4dff', '#c498ff', '#ecdcff');

// Accents.
export const MAGENTA = ramp5('#40085c', '#8800b0', '#d400ff', '#e878ff', '#f8d0ff');
export const BLUE = ramp5('#0c1860', '#1c38b0', '#3a6bff', '#88a8ff', '#d8e0ff');

/** Polished metal. */
export const CHROME = ramp5('#20244c', '#4a5078', '#9aa6c8', '#ccd4ec', '#f0f4ff');
/** Dull, unlit metal. */
export const STEEL = ramp5('#18182c', '#343850', '#585e78', '#8088a0', '#b0b8c8');

// --- Sensible Stars (docs/art-direction.md → Palette) ---
/** The sky, window bodies, the wheel's disc. */
export const NIGHT = ramp5('#080818', '#101030', '#181848', '#283070', '#4050a0');
/** Panels, buttons, Vesper's cardigan. */
export const PLUM = ramp5('#180820', '#301040', '#502060', '#783890', '#a868c0');
/** Earned things, the right answer, candle flames, focus rings. */
export const GOLD = ramp5('#402808', '#805018', '#d09030', '#f0c860', '#fff0b0');
/** Cards, text on dark, Vesper's mug. */
export const PAPER = ramp5('#383028', '#807060', '#d0c0a0', '#e8e0c8', '#f8f8e8');
/** Water, links, the progress bar, easy aspects. */
export const TEAL = ramp5('#082828', '#104848', '#208080', '#50b0a8', '#a0e0d8');
/** Fire, hearts, hard aspects. Never an error color. */
export const ROSE = ramp5('#301020', '#602040', '#b04870', '#e080a0', '#f8c0d0');
/** Vesper's wings and body, earth. */
export const MOTH = ramp5('#183020', '#306040', '#70a878', '#a8d8a0', '#e0f8d0');
/** Dimmed and disabled things, wrong answers, air. */
export const DUSK = ramp5('#101018', '#282838', '#484860', '#787898', '#a8a8c8');

/** One ramp per element. */
export const ELEMENT_RAMPS = { fire: ROSE, earth: MOTH, air: DUSK, water: TEAL } as const;

/** A person's color by slot (0 = the player). */
export const SLOT_TINTS: readonly string[] = [
  GOLD.light,
  TEAL.light,
  ROSE.light,
  MOTH.light,
  PLUM.hot,
  DUSK.hot,
];

/** A glyph's tint by strength, 0 (new) to 5 (mastered). */
export const STRENGTH_TINTS: readonly string[] = [
  DUSK.base,
  DUSK.light,
  PAPER.base,
  PAPER.light,
  GOLD.base,
  GOLD.light,
];

/** Background darks. Backgrounds stay under ~35% brightness so sprites pop. */
export const VOID = ramp({
  void: '#0d0221',
  indigo: '#261447',
  grid: '#541388',
  haze: '#8a2ab0',
});

/** The flat base hues by name, for code that just needs "the cyan". */
export const HUES = ramp({
  pink: '#ff2a9d',
  magenta: '#d400ff',
  orange: '#ff6c11',
  yellow: '#f9c80e',
  mint: '#3dffb0',
  cyan: '#2de2e6',
  blue: '#3a6bff',
  violet: '#9d4dff',
  white: '#ffffff',
});

/** Menu windows and HUD: roles pointed at the ramps above (docs/art-direction.md → UI). */
export const UI = ramp({
  // Windows are flat: both ends of the old gradient are the same color.
  windowTop: NIGHT.dark,
  windowBottom: NIGHT.dark,
  border: PLUM.light,
  borderOuter: NIGHT.outline,
  borderShade: PLUM.dark,
  text: PAPER.light,
  textDim: DUSK.light,
  textGold: GOLD.light,
  textDebug: MOTH.light,
  textPink: ROSE.light,
  textCyan: TEAL.light,
  cursor: PAPER.light,
  select: PLUM.base,
  barBack: NIGHT.dark,
  barFill: TEAL.base,
  barHigh: TEAL.light,
  // Nothing in this app is an alarm: a bar that runs low turns gold, not red.
  barWarn: GOLD.base,
  shadow: NIGHT.outline,
});

/** Every named ramp, for the gallery and the quantization test. Append new ramps here. */
export const RAMPS: Readonly<Record<string, Ramp>> = {
  PINK,
  ORANGE,
  YELLOW,
  MINT,
  CYAN,
  VIOLET,
  MAGENTA,
  BLUE,
  CHROME,
  STEEL,
  VOID,
  HUES,
  UI,
  NIGHT,
  PLUM,
  GOLD,
  PAPER,
  TEAL,
  ROSE,
  MOTH,
  DUSK,
  MISC: { OUTLINE, WHITE, BLACK },
};
