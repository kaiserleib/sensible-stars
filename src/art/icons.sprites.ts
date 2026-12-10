// HUD, list, course-path and journal icons.
import {
  DUSK,
  GOLD,
  MOTH,
  NIGHT,
  PAPER,
  PINK,
  PLUM,
  ROSE,
  TEAL,
  WHITE,
  type ColorRamp,
} from '../gfx/palette';
import { defineSprite } from '../gfx/sprite';
import { paint, rampPal } from './grid';

/** Two materials in one sprite: `a` as o d b l h, `b` as O D B L H. */
function twoPal(a: ColorRamp, b: ColorRamp): Record<string, string> {
  return {
    o: a.outline,
    d: a.dark,
    b: a.base,
    l: a.light,
    h: a.hot,
    O: b.outline,
    D: b.dark,
    B: b.base,
    L: b.light,
    H: b.hot,
  };
}

function icon(id: string, palette: Record<string, string>, ...frames: string[]): void {
  defineSprite(id, { palette, frames });
}

// The scaffold's HUD still draws this until T28 replaces it. Not in the sprite list.
icon(
  'icon_life',
  rampPal(PINK, WHITE),
  `
  .oo.oo.
  olhobbo
  ohlbbbo
  obbbbdo
  .obbdo.
  ..odo..
  ...o...`,
);

icon(
  'icon_pause',
  rampPal(PAPER),
  `
  ooo.ooo
  ohl.ohl
  olb.olb
  olb.olb
  olb.olb
  obd.obd
  ooo.ooo`,
);

// ---------------------------------------------------------------------------
// Candles: a Checkpoint's misses left. Flame in GOLD, wax in PAPER.

const CANDLE_BODY = `
  .OOOOO.
  .OHLBO.
  .OLLBO.
  .OLBBO.
  .OLBDO.
  .OOOOO.`;

icon(
  'icon_candle',
  twoPal(GOLD, PAPER),
  `
  ...l...
  ..lhl..
  ..lhl..
  ..bhb..
  ...O...${CANDLE_BODY}`,
);

// Snuffed: a wisp of smoke where the flame was.
icon(
  'icon_candle_out',
  twoPal(DUSK, PAPER),
  `
  ....b..
  ...l...
  ....l..
  ...b...
  ...O...${CANDLE_BODY}`,
);

// ---------------------------------------------------------------------------
// Strength, 0 to 5: an empty dot growing to a full gold star, in the strength tints.

const STRENGTH = { a: DUSK.base, b: DUSK.light, c: PAPER.base, d: PAPER.light, g: GOLD.base };
icon(
  'icon_s0',
  STRENGTH,
  `
  .....
  ..a..
  .a.a.
  ..a..
  .....`,
);
icon(
  'icon_s1',
  STRENGTH,
  `
  .....
  ..b..
  .bbb.
  ..b..
  .....`,
);
icon(
  'icon_s2',
  STRENGTH,
  `
  .....
  .ccc.
  .ccc.
  .ccc.
  .....`,
);
icon(
  'icon_s3',
  STRENGTH,
  `
  ..d..
  .ddd.
  ddddd
  .ddd.
  ..d..`,
);
icon(
  'icon_s4',
  STRENGTH,
  `
  ..g..
  ggggg
  .ggg.
  gg.gg
  g...g`,
);
icon(
  'icon_s5',
  rampPal(GOLD),
  `
  ..l..
  llhll
  .lhl.
  ll.ll
  l...l`,
);

// ---------------------------------------------------------------------------
// The Moon's eight phases, new to waning crescent. Lit from the right while waxing.

const MOON_PAL = { o: DUSK.dark, n: NIGHT.base, l: PAPER.light, b: PAPER.base, h: PAPER.hot };

function moon(phase: number): string {
  const c = 5;
  // Half-pixel radius rounds the 11 px disc.
  const r = 5.4;
  const waxing = phase <= 4;
  const k = Math.cos(((waxing ? phase : 8 - phase) * Math.PI) / 4);
  return paint(11, 11, (x, y) => {
    const dx = x - c;
    const dy = y - c;
    const d2 = dx * dx + dy * dy;
    if (d2 > r * r) return '.';
    const half = Math.sqrt(Math.max(0, r * r - dy * dy));
    const side = waxing ? dx : -dx;
    const lit = phase === 4 || (phase !== 0 && side > half * k + 0.01);
    if (d2 > (r - 1) * (r - 1)) return lit ? 'b' : 'o';
    if (!lit) return 'n';
    // A few quiet seas, and a highlight toward the top-left light.
    if ((x === 6 && y === 3) || (x === 4 && y === 6) || (x === 7 && y === 7)) return 'b';
    return dx + dy < -3 ? 'h' : 'l';
  });
}

for (let p = 0; p < 8; p++) icon(`icon_moon${p}`, MOON_PAL, moon(p));

// ---------------------------------------------------------------------------
// Elements, each in its own ramp.

icon(
  'icon_fire',
  rampPal(ROSE),
  `
  ....l....
  ...ll....
  ...lb.l..
  ..lbb.b..
  ..bhbbb..
  .bbhhlbb.
  .bdlhhdb.
  .ddblbdd.
  ..ddddd..`,
);

// A sprout.
icon(
  'icon_earth',
  rampPal(MOTH),
  `
  .ll...bb.
  lhll.bbbd
  llbb.bbdd
  .bbbdbdd.
  ...bdd...
  ....d....
  ....d....
  .ddddddd.
  ..ooooo..`,
);

icon(
  'icon_air',
  rampPal(DUSK),
  `
  .....hh..
  ....h..h.
  .......h.
  hhhhhhh..
  .........
  lllllllll
  ........l
  .....l..l
  ......ll.`,
);

icon(
  'icon_water',
  rampPal(TEAL),
  `
  ....l....
  ....l....
  ...lbl...
  ...lbb...
  ..lhbbb..
  .lhbbbbd.
  .lbbbbdd.
  .bbbbddd.
  ..bdddd..`,
);

// ---------------------------------------------------------------------------
// Kinds of people.

icon(
  'icon_partner',
  rampPal(ROSE),
  `
  .........
  .ll...bb.
  lhll.bbbb
  lllbbbbbd
  lbbbbbbbd
  .bbbbbdd.
  ..bbbdd..
  ...bdd...
  ....d....`,
);

// Two dots, joined.
icon(
  'icon_friend',
  rampPal(TEAL),
  `
  .........
  .........
  .ll...ll.
  lhll.lhll
  lllbbbllb
  lbbb.lbbb
  .bb...bb.
  .........
  .........`,
);

icon(
  'icon_family',
  rampPal(GOLD),
  `
  ....l....
  ...lll...
  ..lllbb..
  .lllbbbb.
  lllbbbbbb
  .lb...bd.
  .lb.d.bd.
  .lb.d.bd.
  .bb.d.dd.`,
);

icon(
  'icon_colleague',
  rampPal(PAPER),
  `
  ..d..d...
  ...d..d..
  ..d..d...
  .........
  lllllll..
  hllllbbbb
  lllllb..b
  lllllbbb.
  .lllbb...`,
);

// ---------------------------------------------------------------------------
// Small marks. Flat, no outline: they sit on panels and are too small to carry one.

// Rx.
icon(
  'icon_retro',
  { '#': DUSK.hot },
  `
  ###..
  #..#.
  ###.#
  #.##.
  #.#.#`,
);

icon(
  'icon_lock',
  rampPal(DUSK),
  `
  ..lll..
  .l...l.
  .l...l.
  bbbbbbb
  bbbobbb
  bbbobbb
  ddddddd`,
);

icon(
  'icon_check',
  rampPal(GOLD),
  `
  .......
  ......l
  .....ll
  l...ll.
  ll.ll..
  .lll...
  ..l....`,
);

icon(
  'icon_dot',
  rampPal(DUSK),
  `
  .......
  .......
  ..lll..
  ..lll..
  ..lll..
  .......
  .......`,
);

// Unread.
icon(
  'icon_new',
  rampPal(GOLD),
  `
  .......
  ..lll..
  .lhhll.
  .lhlll.
  .llllb.
  ..lbb..
  .......`,
);

icon(
  'icon_plus',
  rampPal(PAPER),
  `
  .......
  ...l...
  ...l...
  .lllll.
  ...l...
  ...l...
  .......`,
);

icon(
  'icon_minus',
  rampPal(PAPER),
  `
  .......
  .......
  .......
  .lllll.
  .......
  .......
  .......`,
);

// ---------------------------------------------------------------------------
// The weather inside (the journal): clear, breezy, cloudy, rain, storm.

icon(
  'icon_w0',
  rampPal(GOLD),
  `
  ....l....
  .l.....l.
  ...lll...
  ..lhhll..
  l.lhlll.l
  ..llllb..
  ...lbb...
  .l.....l.
  ....l....`,
);

icon(
  'icon_w1',
  rampPal(DUSK),
  `
  .........
  ....hh...
  ......h..
  hhhhhh...
  .........
  lllllllll
  .........
  hhhh.....
  .........`,
);

const CLOUD = `
  .........
  ...ll....
  ..lhhlll.
  .lhhhhhhl
  lhhhhhhll
  lllllllbb
  .bbbbbbb.`;

icon('icon_w2', twoPal(PAPER, TEAL), `${CLOUD}\n.........\n.........`);

icon('icon_w3', twoPal(PAPER, TEAL), `${CLOUD}\n.L..L..L.\nL..L..L..`);

// One small gold bolt under the same soft cloud: weather, not a warning.
icon('icon_w4', twoPal(PAPER, GOLD), `${CLOUD}\n....LL...\n...L.....`);

icon(
  'icon_quill',
  twoPal(PAPER, PLUM),
  `
  ......lhh
  .....lhhl
  ....lhhl.
  ...lhhl..
  ..blhl...
  ..bbl....
  .Lb......
  L........
  .........`,
);
