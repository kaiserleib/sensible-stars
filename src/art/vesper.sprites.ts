// Vesper: a luna moth in a plum cardigan with round reading glasses and a cream mug
// (docs/art-direction.md → `vesper_*`). She faces left in three-quarter view, toward the card.
// Her shapes are plotted rather than typed: each part is a mask that gets a 1 px rim in
// its own material's outline and top-left lighting, so every pose shares one silhouette
// and a mood is only eyes, antennae and a prop.
import { DUSK, MOTH, NIGHT, PAPER, PLUM } from '../gfx/palette';
import { defineSprite } from '../gfx/sprite';

const PALETTE = {
  // wings and fuzz
  o: MOTH.outline,
  d: MOTH.dark,
  b: MOTH.base,
  l: MOTH.light,
  h: MOTH.hot,
  // cardigan, the wings' leading edge, the eyespots' rings
  '1': PLUM.outline,
  '2': PLUM.dark,
  '3': PLUM.base,
  '4': PLUM.light,
  '5': PLUM.hot,
  // mug, antennae, buttons
  K: PAPER.outline,
  k: PAPER.dark,
  c: PAPER.base,
  C: PAPER.light,
  W: PAPER.hot,
  // glasses and pupils
  N: NIGHT.outline,
  n: NIGHT.light,
  // steam
  s: DUSK.hot,
};

/** outline, shade, body, lit: four steps of one material. */
type Mat = readonly [string, string, string, string];
const WING: Mat = ['o', 'd', 'b', 'l'];
const FUZZ: Mat = ['o', 'l', 'h', 'h'];
const WOOL: Mat = ['1', '2', '3', '4'];

const CUP: Mat = ['K', 'c', 'C', 'W'];

type Shape = (x: number, y: number) => boolean;
type Pt = readonly [number, number];

class Grid {
  readonly px: string[][];
  constructor(
    readonly w: number,
    readonly h: number,
  ) {
    this.px = [];
    for (let y = 0; y < h; y++) this.px.push(new Array<string>(w).fill('.'));
  }

  set(x: number, y: number, ch: string): void {
    const row = this.px[y];
    if (row && x >= 0 && x < this.w) row[x] = ch;
  }

  get(x: number, y: number): string {
    return this.px[y]?.[x] ?? '.';
  }

  /** Space-separated "x,y" pairs, all in one char. */
  dots(ch: string, pts: string, ox = 0, oy = 0): void {
    for (const p of pts.trim().split(/\s+/)) {
      const [x, y] = p.split(',').map(Number) as [number, number];
      this.set(ox + x, oy + y, ch);
    }
  }

  /**
   * Fills a shape. The rim is the outline; inside, pixels near the top-left edge are lit
   * and those near the bottom-right are shaded. The shape is asked about pixels beyond the
   * canvas too, so a part the frame crops gets no rim along the crop.
   */
  fill(s: Shape, m: Mat): void {
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (!s(x, y)) continue;
        let ch = m[2];
        if (!s(x - 1, y) || !s(x + 1, y) || !s(x, y - 1) || !s(x, y + 1)) ch = m[0];
        else if (!s(x - 2, y) || !s(x, y - 2) || !s(x - 1, y - 1)) ch = m[3];
        else if (!s(x + 2, y) || !s(x, y + 2) || !s(x + 1, y + 1)) ch = m[1];
        this.set(x, y, ch);
      }
    }
  }

  toString(): string {
    return this.px.map((r) => r.join('')).join('\n');
  }
}

function ellipse(cx: number, cy: number, rx: number, ry: number): Shape {
  return (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
}

function poly(pts: readonly Pt[]): Shape {
  return (x, y) => {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i] as Pt;
      const [xj, yj] = pts[j] as Pt;
      // Sampled a hair off the pixel centre so a vertex never sits exactly on the ray.
      const py = y + 0.01;
      if (yi > py !== yj > py && x + 0.01 < ((xj - xi) * (py - yi)) / (yj - yi) + xi) {
        inside = !inside;
      }
    }
    return inside;
  };
}

/** Everything within `r` of the segment: an arm. */
function capsule(x1: number, y1: number, x2: number, y2: number, r: number): Shape {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len2 = dx * dx + dy * dy;
  return (x, y) => {
    const t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / len2));
    return (x - x1 - t * dx) ** 2 + (y - y1 - t * dy) ** 2 <= r * r;
  };
}

/**
 * A sleeve lying over the cardigan, which is the same wool: a full rim would read as
 * stripes, so it is lit along the side that (nx, ny) points to and shadowed along the other.
 */
function sleeve(g: Grid, s: Shape, nx: number, ny: number): void {
  for (let y = 0; y < g.h; y++) {
    for (let x = 0; x < g.w; x++) {
      if (!s(x, y)) continue;
      if (!s(x + nx * 1.3, y + ny * 1.3)) g.set(x, y, '4');
      else if (!s(x - nx * 1.3, y - ny * 1.3)) g.set(x, y, '1');
      else g.set(x, y, '3');
    }
  }
}

function flip(pts: readonly Pt[], axis2: number): Pt[] {
  return pts.map(([x, y]) => [axis2 - x, y] as Pt);
}

type Eyes = 'level' | 'smile' | 'up' | 'upMid' | 'half' | 'shut';
type Antennae = 'level' | 'cocked' | 'up' | 'upHigh' | 'droop' | 'droopLow';

interface Pose {
  eyes: Eyes;
  antennae: Antennae;
  /** 1 lets the wing tips sink a pixel. */
  settle: 0 | 1;
  /** A hand at her chin. */
  chin?: boolean;
  /** Steam off the mug: which of its two shapes. */
  steam?: 1 | 2;
}

/** A forewing: green, with the luna moth's plum leading edge traced inside its top rim. */
function forewing(g: Grid, s: Shape): void {
  g.fill(s, WING);
  for (let y = 0; y < g.h; y++) {
    for (let x = 0; x < g.w; x++) {
      if (s(x, y) && s(x, y - 1) && !s(x, y - 2) && s(x - 1, y) && s(x + 1, y)) g.set(x, y, '3');
    }
  }
}

/** An eyespot: a dark centre with a catchlight in a plum ring, the ring lit from the top-left. */
function eyespot(g: Grid, x: number, y: number, small = false): void {
  if (small) {
    g.dots('4', '1,0 0,1', x, y);
    g.dots('2', '2,1 1,2', x, y);
    g.dots('W', '1,1', x, y);
    return;
  }
  g.dots('4', '1,0 2,0 0,1 0,2', x, y);
  g.dots('2', '3,1 3,2 1,3 2,3', x, y);
  g.dots('N', '2,1 1,2 2,2', x, y);
  g.dots('W', '1,1', x, y);
}

/**
 * One feathery antenna from its root: a stem that walks `steps` ("dx,dy" pairs), with comb
 * teeth standing square to it on every other pixel, two long and shorter toward the tip.
 */
function antenna(g: Grid, x: number, y: number, steps: string): void {
  const path = steps
    .trim()
    .split(/\s+/)
    .map((p) => p.split(',').map(Number) as [number, number]);
  let cx = x;
  let cy = y;
  path.forEach(([dx, dy], i) => {
    cx += dx;
    cy += dy;
    if (i % 2 === 1) {
      // On a diagonal stem, square to it is the other diagonal.
      const tx = dy === 0 ? 0 : dx === 0 ? 1 : -dx;
      const ty = dy === 0 ? 1 : dx === 0 ? 0 : dy;
      const reach = i >= path.length - 2 ? 1 : 2;
      for (let r = 1; r <= reach; r++) {
        g.set(cx + tx * r, cy + ty * r, 'k');
        g.set(cx - tx * r, cy - ty * r, 'k');
      }
    }
    g.set(cx, cy, 'c');
  });
}

const ANTENNAE: Record<Antennae, readonly [string, string]> = {
  // [the far one, on the left; the near one, on the right]
  level: ['-1,-1 -1,-1 -1,0 -1,-1 -1,0 -1,-1', '1,-1 1,-1 1,-1 1,0 1,-1 1,0 1,-1'],
  cocked: ['-1,-1 0,-1 -1,-1 0,-1 -1,-1 0,-1', '1,-1 1,-1 1,-1 1,0 1,-1 1,0 1,-1'],
  up: ['-1,-1 0,-1 -1,-1 0,-1 -1,-1 0,-1', '1,-1 0,-1 1,-1 0,-1 1,-1 0,-1 0,-1'],
  upHigh: ['0,-1 -1,-1 0,-1 0,-1 -1,-1 0,-1', '0,-1 1,-1 0,-1 0,-1 1,-1 0,-1 0,-1'],
  droop: ['-1,-1 -1,0 -1,0 -1,1 -1,0 -1,1', '1,-1 1,0 1,0 1,0 1,1 1,0 1,1'],
  droopLow: ['-1,-1 -1,0 -1,1 -1,0 -1,1 -1,1', '1,-1 1,0 1,0 1,1 1,0 1,1 1,1'],
};

/** Head, glasses, eyes and antennae. (hx, hy) is the middle of her face. */
function head(g: Grid, hx: number, hy: number, pose: Pose): void {
  const [far, near] = ANTENNAE[pose.antennae];
  antenna(g, hx - 2, hy - 5, far);
  antenna(g, hx + 3, hy - 5, near);

  g.fill(ellipse(hx, hy, 7.4, 6.9), FUZZ);
  // A tuft between the antennae and fuzz at the cheek, so she is fur and not skin.
  g.dots('o', '0,-7 1,-7', hx, hy);
  g.dots('l', '0,-6 1,-6 5,2 6,1 5,4 4,5 6,-1', hx, hy);

  // Glasses: the far lens is narrower, as a round lens is when turned away, and stands
  // a pixel proud of her cheek.
  const fx = hx - 8;
  const nx = hx - 2;
  const ty = hy - 3;
  g.dots('n', '1,0 2,0 3,0 0,1 0,2 0,3 0,4 1,5 2,5 3,5 4,1 4,2 4,3 4,4', fx, ty);
  g.dots('n', '1,0 2,0 3,0 4,0 0,1 0,2 0,3 0,4 1,5 2,5 3,5 4,5 5,1 5,2 5,3 5,4', nx, ty);
  g.dots('n', '5,2', fx, ty);
  g.dots('n', '6,2 7,2 8,1', nx, ty);
  for (let j = 1; j <= 4; j++) {
    for (let i = 1; i <= 3; i++) g.set(fx + i, ty + j, 'W');
    for (let i = 1; i <= 4; i++) g.set(nx + i, ty + j, 'W');
  }
  // The glint: a short bright stroke across the top corner of the near frame.
  g.dots('s', '4,0 5,1', nx, ty);
  g.dots('s', '3,0', fx, ty);

  switch (pose.eyes) {
    case 'level':
      g.dots('N', '2,2 2,3', fx, ty);
      g.dots('N', '2,2 3,2 2,3 3,3', nx, ty);
      break;
    case 'smile':
      g.dots('N', '1,3 2,2 3,3', fx, ty);
      g.dots('N', '1,3 2,2 3,2 4,3', nx, ty);
      break;
    case 'up':
      g.dots('N', '3,1 3,2', fx, ty);
      g.dots('N', '3,1 4,1 3,2 4,2', nx, ty);
      break;
    case 'upMid':
      g.dots('N', '2,1 2,2', fx, ty);
      g.dots('N', '2,1 3,1 2,2 3,2', nx, ty);
      break;
    case 'half':
      g.dots('l', '1,1 2,1 3,1 1,2 2,2 3,2', fx, ty);
      g.dots('l', '1,1 2,1 3,1 4,1 1,2 2,2 3,2 4,2', nx, ty);
      g.dots('N', '2,3', fx, ty);
      g.dots('N', '2,3 3,3', nx, ty);
      break;
    case 'shut':
      g.dots('l', '1,1 2,1 3,1 1,2 2,2 3,2 1,3 2,3 3,3', fx, ty);
      g.dots('l', '1,1 2,1 3,1 4,1 1,2 2,2 3,2 4,2 1,3 2,3 3,3 4,3', nx, ty);
      g.dots('d', '1,4 2,4 3,4', fx, ty);
      g.dots('d', '1,4 2,4 3,4 4,4', nx, ty);
      break;
  }

  // The mouth: small, low and to the left, since she is turned that way.
  if (pose.eyes === 'smile') g.dots('d', '-5,3 -4,4 -3,4 -2,3', hx, hy);
  else if (pose.eyes === 'half' || pose.eyes === 'shut') g.dots('d', '-3,4', hx, hy);
  else if (pose.chin) g.dots('d', '-4,4 -3,4', hx, hy);
  else g.dots('d', '-5,4 -4,4 -3,4', hx, hy);
}

/**
 * Cardigan, the fuzz in its V, both arms and the mug. (tx, ty) is the top-left of the
 * shoulders; the cardigan runs down to `hem`, or off the frame if that is below it.
 */
function torso(g: Grid, tx: number, ty: number, hem: number, pose: Pose): void {
  const at = (pts: readonly Pt[]): Pt[] => pts.map(([x, y]) => [tx + x, ty + y] as Pt);
  const body = poly(
    at([
      [0, 3],
      [3, 0],
      [10, 0],
      [13, 3],
      [15, hem - ty + 1],
      [-2, hem - ty + 1],
    ]),
  );
  g.fill(body, WOOL);

  // The V of the neck, its lapels, and the buttons down the front.
  const neck = poly(
    at([
      [2, 0],
      [10, 0],
      [5.5, 7],
    ]),
  );
  for (let y = ty; y < ty + 7; y++) {
    for (let x = tx; x < tx + 12; x++) {
      if (!neck(x, y) || !body(x, y)) continue;
      const edge = !neck(x - 1, y) || !neck(x + 1, y);
      g.set(x, y, edge ? '5' : !neck(x - 2, y) ? 'h' : 'l');
    }
  }
  for (let y = ty + 7; y <= Math.min(hem - 1, g.h - 1); y++) g.set(tx + 5, y, '2');
  for (let y = ty + 8; y <= hem - 2; y += 3) g.set(tx + 5, y, 'c');

  // The mug, held out in front on the left, and the far arm that holds it.
  const mx = tx - 8;
  const my = ty + 4;
  g.fill((x, y) => x >= mx && x <= mx + 5 && y >= my && y <= my + 6, CUP);
  g.dots('k', '1,1 2,1 3,1 4,1', mx, my);
  g.dots('c', '4,2 4,3 4,4 4,5 1,5 2,5 3,5', mx, my);
  sleeve(g, capsule(tx + 1, ty + 4, tx - 1.5, ty + 7.5, 1.9), -0.8, -0.6);
  g.fill(ellipse(tx - 2.5, ty + 7.5, 1.6, 2.1), FUZZ);

  if (pose.steam === 1) g.dots('W', '2,-2 3,-3 3,-4 2,-5 2,-7 3,-8', mx, my);
  if (pose.steam === 2) g.dots('W', '3,-2 3,-3 2,-4 2,-5 3,-6 3,-8 2,-9', mx, my);

  // The near arm hangs at her side: a seam for the sleeve is enough.
  if (!pose.chin) {
    for (let y = ty + 5; y <= Math.min(hem - 2, g.h - 1); y++) g.set(tx + 11, y, '2');
  }
}

/** The near arm brought up across her front, the hand under her chin. Drawn over the head. */
function chinArm(g: Grid, tx: number, ty: number): void {
  sleeve(g, capsule(tx + 13, ty + 10, tx + 9.5, ty + 3, 2.1), -0.9, 0.42);
  g.fill(ellipse(tx + 7.4, ty - 1.8, 2.6, 2.4), FUZZ);
}

function bust(pose: Pose): string {
  const g = new Grid(32, 32);
  const s = pose.settle;

  // Hindwings and their tails, which run on below the frame.
  const hind: Pt[] = [
    [21, 19],
    [28, 20],
    [31, 23],
    [31, 27],
    [29, 29],
    [30, 36],
    [26, 36],
    [26, 29],
    [23, 27],
    [21, 24],
  ];
  g.fill(poly(flip(hind, 31)), WING);
  g.fill(poly(hind), WING);
  // Forewings: the far one is foreshortened.
  forewing(
    g,
    poly([
      [12, 21],
      [10, 10],
      [6, 7 + s],
      [0, 5 + s],
      [1, 10 + s],
      [1, 17 + s],
      [4, 21],
      [8, 22],
    ]),
  );
  forewing(
    g,
    poly([
      [17, 21],
      [20, 9],
      [25, 6 + s],
      [31, 3 + s],
      [30, 9 + s],
      [31, 16 + s],
      [27, 21],
      [22, 22],
    ]),
  );
  eyespot(g, 1, 13 + s, true);
  eyespot(g, 25, 11 + s);

  torso(g, 9, 20, 40, pose);
  head(g, 14, 13, pose);
  if (pose.chin) chinArm(g, 9, 20);
  return g.toString();
}

function full(pose: Pose): string {
  const g = new Grid(48, 56);
  const s = pose.settle;

  const hind: Pt[] = [
    [18, 26],
    [8, 26],
    [3, 31],
    [4, 37],
    [6, 42],
    [5, 48],
    [2 + s, 54],
    [2 + s, 58],
    [6 + s, 58],
    [8, 51],
    [9, 46],
    [12, 41],
    [17, 37],
  ];
  g.fill(poly(hind), WING);
  g.fill(poly(flip(hind, 47)), WING);

  const fore: Pt[] = [
    [20, 27],
    [17, 15],
    [11, 8 + s],
    [0, 3 + s],
    [3, 12 + s],
    [2, 21 + s],
    [9, 27],
  ];
  forewing(g, poly(fore));
  forewing(g, poly(flip(fore, 47)));
  eyespot(g, 7, 14 + s);
  eyespot(g, 37, 14 + s);
  eyespot(g, 8, 31, true);
  eyespot(g, 37, 31, true);

  // Her abdomen shows under the hem, and two thin legs under that.
  g.fill(ellipse(24.5, 41, 5.2, 5.4), FUZZ);
  g.dots('o', '22,47 22,48 21,49 20,49 27,47 27,48 28,49 29,49');
  torso(g, 18, 20, 39, pose);
  head(g, 23, 13, pose);
  if (pose.chin) chinArm(g, 18, 20);
  return g.toString();
}

const CALM: Pose = { eyes: 'level', antennae: 'level', settle: 0 };

function define(id: string, a: Pose, b: Pose, draw: (p: Pose) => string): void {
  defineSprite(id, { palette: PALETTE, frames: [draw(a), draw(b)] });
}

// Two frames each, meant to turn over slowly (1.2 s a frame). A blink that long would read
// as dozing, so only the sleepy pose closes her eyes; the others settle their wings.
define('vesper_calm', CALM, { ...CALM, settle: 1 }, bust);
define(
  'vesper_pleased',
  { eyes: 'smile', antennae: 'up', settle: 0 },
  { eyes: 'smile', antennae: 'upHigh', settle: 1 },
  bust,
);
define(
  'vesper_thinking',
  { eyes: 'up', antennae: 'cocked', settle: 0, chin: true },
  { eyes: 'upMid', antennae: 'cocked', settle: 1, chin: true },
  bust,
);
define(
  'vesper_sleepy',
  { eyes: 'half', antennae: 'droop', settle: 0, steam: 1 },
  { eyes: 'shut', antennae: 'droopLow', settle: 1, steam: 2 },
  bust,
);
define('vesper_full', CALM, { ...CALM, settle: 1 }, full);

export const VESPER_SPRITES = [
  'vesper_calm',
  'vesper_pleased',
  'vesper_thinking',
  'vesper_sleepy',
  'vesper_full',
] as const;
