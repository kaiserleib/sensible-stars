import { describe, expect, it } from 'vitest';
import {
  CONSTELLATION_IDS,
  CONSTELLATION_LINES,
  CONSTELLATION_SIZE,
  CONSTELLATION_STARS,
} from '../src/art';
import { ASPECTS, BODIES, SIGNS } from '../src/astro/types';
import { BRANCH, UNITS } from '../src/content/course';
import { SIGN_FACTS } from '../src/content/zodiac';
import { isSnesColor } from '../src/gfx/palette';
import { getSpriteEntry, type GridSpriteEntry } from '../src/gfx/sprite';

const range = (prefix: string, n: number) => Array.from({ length: n }, (_, i) => `${prefix}${i}`);

const SIGN_IDS = SIGNS.map((s) => `gl_${s}`);
const BODY_IDS = BODIES.map((b) => `gp_${b}`);
const ASPECT_IDS = ASPECTS.map((a) => `ga_${a}`);

// docs/art-direction.md → "Sprite list", without Vesper (T07) and ui_cursor (gfx/ui.ts).
const LIST: readonly [ids: string[], w: number, h: number, frames: number][] = [
  [SIGN_IDS, 9, 9, 1],
  [BODY_IDS, 9, 9, 1],
  [ASPECT_IDS, 7, 7, 1],
  [[...CONSTELLATION_IDS, 'con_empty'], 24, 24, 1],
  [['icon_candle', 'icon_candle_out'], 7, 11, 1],
  [['icon_pause'], 7, 7, 1],
  [range('icon_s', 6), 5, 5, 1],
  [range('icon_moon', 8), 11, 11, 1],
  [['icon_fire', 'icon_earth', 'icon_air', 'icon_water'], 9, 9, 1],
  [['icon_partner', 'icon_friend', 'icon_family', 'icon_colleague'], 9, 9, 1],
  [['icon_retro'], 5, 5, 1],
  [['icon_lock', 'icon_check', 'icon_dot', 'icon_new', 'icon_plus', 'icon_minus'], 7, 7, 1],
  [range('icon_w', 5), 9, 9, 1],
  [['icon_quill'], 9, 9, 1],
  [['fx_glint'], 5, 5, 3],
  [['fx_mote'], 3, 3, 2],
];

const grid = (id: string) => getSpriteEntry(id) as GridSpriteEntry;

/** The colors a sprite uses, across every frame. */
function colors(id: string): Set<string> {
  const out = new Set<string>();
  for (const b of grid(id).pixels) {
    for (let i = 0; i < b.data.length; i += 4) {
      if (b.data[i + 3] === 0) continue;
      out.add('#' + [0, 1, 2].map((c) => b.data[i + c]!.toString(16).padStart(2, '0')).join(''));
    }
  }
  return out;
}

function px(id: string, x: number, y: number): boolean {
  const b = grid(id).pixels[0]!;
  return b.data[(y * b.w + x) * 4 + 3] !== 0;
}

/** Rows as a string, so two glyphs can be compared. */
function shape(id: string): string {
  const b = grid(id).pixels[0]!;
  let s = '';
  for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) s += px(id, x, y) ? '#' : '.';
  return s;
}

describe('art kit', () => {
  it('defines every listed sprite at its size and frame count', () => {
    for (const [ids, w, h, frames] of LIST)
      for (const id of ids) {
        const e = getSpriteEntry(id);
        expect(e, id).toBeDefined();
        expect([id, e!.w, e!.h, e!.frameCount]).toEqual([id, w, h, frames]);
        expect(e!.outline, id).toBeNull();
      }
  });

  it('has four background stars from 1×1 to 5×5 that twinkle', () => {
    const sizes = range('sky_star', 4).map((id) => {
      const e = getSpriteEntry(id);
      expect(e, id).toBeDefined();
      expect(e!.frameCount).toBe(2);
      expect(e!.w).toBe(e!.h);
      return e!.w;
    });
    expect(Math.min(...sizes)).toBe(1);
    expect(Math.max(...sizes)).toBe(5);
  });

  it('draws every glyph in one color, so it can be tinted', () => {
    for (const id of [...SIGN_IDS, ...BODY_IDS, ...ASPECT_IDS]) {
      expect([...colors(id)], id).toHaveLength(1);
    }
  });

  it('gives every glyph its own shape', () => {
    const ids = [...SIGN_IDS, ...BODY_IDS, ...ASPECT_IDS];
    expect(new Set(ids.map(shape)).size).toBe(ids.length);
    for (const id of ids) {
      const { w } = grid(id);
      // No two glyphs differ by only a pixel or two.
      for (const other of ids) {
        if (other === id || grid(other).w !== w) continue;
        const a = shape(id);
        const b = shape(other);
        let diff = 0;
        for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) diff++;
        expect(diff, `${id} vs ${other}`).toBeGreaterThanOrEqual(6);
      }
    }
  });

  it('matches the ids the content tables name', () => {
    for (const s of SIGNS) expect(getSpriteEntry(SIGN_FACTS[s].glyph), s).toBeDefined();
    const named = [...UNITS, ...BRANCH].map((u) => u.sprite).sort();
    expect(named).toEqual([...CONSTELLATION_IDS].sort());
  });

  it('keeps every color in the 15-bit palette, with no red', () => {
    for (const [ids] of LIST)
      for (const id of [...ids, ...range('sky_star', 4)])
        for (const c of colors(id)) {
          expect(isSnesColor(c), `${id} ${c}`).toBe(true);
          const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) as [
            number,
            number,
            number,
          ];
          // Alarm red: strong red with little green or blue. ROSE stays well clear of it.
          expect(r > 200 && g < 96 && b < 96, `${id} ${c}`).toBe(false);
        }
  });

  it('constellations: 5 to 8 stars inside the sprite, every line joining two of them', () => {
    for (const id of CONSTELLATION_IDS) {
      const stars = CONSTELLATION_STARS[id];
      expect(stars.length, id).toBeGreaterThanOrEqual(5);
      expect(stars.length, id).toBeLessThanOrEqual(8);
      const seen = new Set<string>();
      for (const s of stars) {
        const m = s.big ? 1 : 0;
        expect(Number.isInteger(s.x) && Number.isInteger(s.y), id).toBe(true);
        expect(s.x - m >= 0 && s.x + m < CONSTELLATION_SIZE, `${id} x ${s.x}`).toBe(true);
        expect(s.y - m >= 0 && s.y + m < CONSTELLATION_SIZE, `${id} y ${s.y}`).toBe(true);
        seen.add(`${s.x},${s.y}`);
        // The sprite is rendered from this table.
        expect(px(id, s.x, s.y), `${id} star at ${s.x},${s.y}`).toBe(true);
      }
      expect(seen.size, `${id} has two stars in one place`).toBe(stars.length);
      const lines = CONSTELLATION_LINES[id];
      expect(lines.length, id).toBeGreaterThan(0);
      const pairs = new Set<string>();
      for (const [a, b] of lines) {
        expect(a, id).not.toBe(b);
        expect(stars[a], `${id} line from ${a}`).toBeDefined();
        expect(stars[b], `${id} line to ${b}`).toBeDefined();
        pairs.add(a < b ? `${a}-${b}` : `${b}-${a}`);
      }
      expect(pairs.size, `${id} repeats a line`).toBe(lines.length);
    }
  });
});
