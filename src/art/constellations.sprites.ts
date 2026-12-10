// The ten constellations a unit earns, as data: the juice ticket draws them star by star
// from CONSTELLATION_STARS and CONSTELLATION_LINES, and the sprites here are rendered from
// the same tables so the two can't drift apart.
import { DUSK, GOLD } from '../gfx/palette';
import { defineSprite } from '../gfx/sprite';

export const CONSTELLATION_SIZE = 24;

export const CONSTELLATION_IDS = [
  'con_u1',
  'con_u2',
  'con_u3',
  'con_u4',
  'con_u5',
  'con_u6',
  'con_u7',
  'con_u8',
  'con_p1',
  'con_p2',
] as const;
export type ConstellationId = (typeof CONSTELLATION_IDS)[number];

/** Sprite pixels from the sprite's top-left. `big` stars are a 3×3 plus, the rest one pixel. */
export interface ConstellationStar {
  x: number;
  y: number;
  big?: true;
}

const s = (x: number, y: number): ConstellationStar => ({ x, y });
const S = (x: number, y: number): ConstellationStar => ({ x, y, big: true });

/** In the order they appear when the constellation is earned. */
export const CONSTELLATION_STARS: Readonly<Record<ConstellationId, readonly ConstellationStar[]>> =
  {
    // The Lamp: a shade, a stem, a foot.
    con_u1: [s(9, 3), s(14, 3), s(18, 11), S(12, 11), s(5, 11), s(12, 18), s(7, 21), s(16, 21)],
    // The Hearth: a mantel on two posts, a flame between them.
    con_u2: [s(3, 5), s(20, 5), s(20, 21), s(3, 21), S(12, 10), s(8, 20), s(16, 20)],
    // The Calendar: a page with a header band and one marked day.
    con_u3: [s(4, 3), s(19, 3), s(19, 8), s(19, 21), s(4, 21), s(4, 8), S(14, 15)],
    // The Letter: an envelope.
    con_u4: [s(2, 6), s(21, 6), s(21, 18), s(2, 18), S(12, 13)],
    // The House: a roof, walls, a door.
    con_u5: [S(12, 3), s(20, 11), s(19, 21), s(12, 21), s(4, 21), s(3, 11), s(12, 15)],
    // The Bridge: a deck over an arch.
    con_u6: [s(1, 8), s(22, 8), s(20, 19), s(16, 13), S(12, 11), s(7, 13), s(3, 19)],
    // The Mountain: two peaks and a star over the lower one.
    con_u7: [s(1, 21), S(8, 6), s(12, 13), s(16, 9), s(22, 21), s(20, 3)],
    // The Weathervane: a pole and an arrow across it.
    con_u8: [s(12, 22), S(12, 9), s(3, 9), s(21, 9), s(17, 5), s(17, 13), s(12, 2)],
    // The Knot: a bow with two tails.
    con_p1: [s(2, 4), s(2, 14), S(12, 9), s(21, 14), s(21, 4), s(6, 21), s(17, 21)],
    // The Two Lanterns, on one line.
    con_p2: [S(6, 6), s(2, 13), s(10, 13), s(6, 20), S(17, 3), s(13, 10), s(21, 10), s(17, 17)],
  };

/** Pairs of indexes into the constellation's stars, in drawing order. */
export const CONSTELLATION_LINES: Readonly<
  Record<ConstellationId, readonly (readonly [number, number])[]>
> = {
  con_u1: [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 4],
    [4, 0],
    [3, 5],
    [5, 6],
    [5, 7],
  ],
  con_u2: [
    [0, 1],
    [1, 2],
    [3, 0],
    [4, 5],
    [5, 6],
    [6, 4],
  ],
  con_u3: [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 4],
    [4, 5],
    [5, 0],
    [5, 2],
  ],
  con_u4: [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 0],
    [0, 4],
    [4, 1],
  ],
  con_u5: [
    [5, 0],
    [0, 1],
    [1, 5],
    [1, 2],
    [2, 3],
    [3, 4],
    [4, 5],
    [3, 6],
  ],
  con_u6: [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 4],
    [4, 5],
    [5, 6],
    [6, 0],
  ],
  con_u7: [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 4],
    [4, 0],
  ],
  con_u8: [
    [0, 1],
    [1, 6],
    [2, 1],
    [1, 3],
    [3, 4],
    [3, 5],
  ],
  con_p1: [
    [0, 1],
    [1, 2],
    [2, 0],
    [2, 3],
    [3, 4],
    [4, 2],
    [2, 5],
    [2, 6],
  ],
  con_p2: [
    [0, 1],
    [1, 3],
    [3, 2],
    [2, 0],
    [0, 4],
    [4, 5],
    [5, 7],
    [7, 6],
    [6, 4],
  ],
};

/** Where an unearned slot's dim dots sit. */
export const EMPTY_STARS: readonly ConstellationStar[] = [
  s(6, 5),
  s(17, 7),
  s(11, 12),
  s(5, 17),
  s(18, 18),
];

type Grid = string[][];

function blank(): Grid {
  return Array.from({ length: CONSTELLATION_SIZE }, () =>
    Array.from({ length: CONSTELLATION_SIZE }, () => '.'),
  );
}

function plot(g: Grid, x: number, y: number, ch: string): void {
  const row = g[y];
  if (row && x >= 0 && x < row.length) row[x] = ch;
}

/** Bresenham, so the sprite matches what a pixel-plotting caller draws from the same data. */
function line(g: Grid, a: ConstellationStar, b: ConstellationStar, ch: string): void {
  let x = a.x;
  let y = a.y;
  const dx = Math.abs(b.x - x);
  const dy = -Math.abs(b.y - y);
  const sx = x < b.x ? 1 : -1;
  const sy = y < b.y ? 1 : -1;
  let err = dx + dy;
  for (;;) {
    plot(g, x, y, ch);
    if (x === b.x && y === b.y) return;
    const e2 = err * 2;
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

function star(g: Grid, st: ConstellationStar, ch: string, core: string): void {
  if (st.big) {
    plot(g, st.x - 1, st.y, ch);
    plot(g, st.x + 1, st.y, ch);
    plot(g, st.x, st.y - 1, ch);
    plot(g, st.x, st.y + 1, ch);
  }
  plot(g, st.x, st.y, st.big ? core : ch);
}

const text = (g: Grid): string => g.map((r) => r.join('')).join('\n');

// An unearned one sits on a window, whose fill is as dark as `DUSK.dark`: a step up reads as a slot.
const PAL = { d: GOLD.dark, l: GOLD.light, h: GOLD.hot, e: DUSK.base };

for (const id of CONSTELLATION_IDS) {
  const g = blank();
  const stars = CONSTELLATION_STARS[id];
  for (const [a, b] of CONSTELLATION_LINES[id]) {
    line(g, stars[a] as ConstellationStar, stars[b] as ConstellationStar, 'd');
  }
  for (const st of stars) star(g, st, 'l', 'h');
  defineSprite(id, { palette: PAL, frames: [text(g)] });
}

{
  const g = blank();
  for (const st of EMPTY_STARS) star(g, st, 'e', 'e');
  defineSprite('con_empty', { palette: PAL, frames: [text(g)] });
}
