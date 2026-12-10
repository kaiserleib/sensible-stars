import { describe, expect, it } from 'vitest';
import { DUSK, GOLD, MOTH, NIGHT, PAPER, PLUM, ROSE, TEAL } from '../gfx/palette';
import { getSpriteEntry, type GridSpriteEntry } from '../gfx/sprite';
import { VESPER_SPRITES } from './vesper.sprites';

const SIZES: Record<(typeof VESPER_SPRITES)[number], readonly [number, number]> = {
  vesper_calm: [32, 32],
  vesper_pleased: [32, 32],
  vesper_thinking: [32, 32],
  vesper_sleepy: [32, 32],
  vesper_full: [48, 56],
};

// The eight ramps of docs/art-direction.md → Palette.
const ALLOWED = new Set(
  [NIGHT, PLUM, GOLD, PAPER, TEAL, ROSE, MOTH, DUSK].flatMap((r) =>
    Object.values(r).map((hex) => parseInt(hex.slice(1), 16)),
  ),
);

function entry(id: string): GridSpriteEntry {
  const e = getSpriteEntry(id);
  if (!e || e.kind !== 'grid') throw new Error(`no grid sprite "${id}"`);
  return e;
}

function same(a: Uint8ClampedArray, b: Uint8ClampedArray): boolean {
  return a.every((v, i) => v === b[i]);
}

describe('Vesper sprites', () => {
  it.each(VESPER_SPRITES)('%s has its size and two frames', (id) => {
    const e = entry(id);
    expect([e.w, e.h]).toEqual(SIZES[id]);
    expect(e.frameCount).toBe(2);
    expect(e.outline).toBeNull();
    expect(same(e.pixels[0]!.data, e.pixels[1]!.data)).toBe(false);
  });

  it.each(VESPER_SPRITES)('%s uses only palette colors', (id) => {
    const odd = new Set<string>();
    for (const { data } of entry(id).pixels) {
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] === 0) continue;
        const c = (data[i]! << 16) | (data[i + 1]! << 8) | data[i + 2]!;
        if (!ALLOWED.has(c)) odd.add(`#${c.toString(16).padStart(6, '0')}`);
      }
    }
    expect([...odd]).toEqual([]);
  });

  it('no two moods share a frame', () => {
    const frames = VESPER_SPRITES.filter((id) => id !== 'vesper_full').flatMap(
      (id) => entry(id).pixels,
    );
    for (let i = 0; i < frames.length; i++) {
      for (let j = i + 1; j < frames.length; j++) {
        expect(same(frames[i]!.data, frames[j]!.data)).toBe(false);
      }
    }
  });
});
