// The mini wheel in a reading (docs/art-direction.md → "The wheel"), drawn at z 20 from
// `world.card.card.focus`. Presentation only: it reads the world and never writes it.
import { toneOf } from '../../astro';
import {
  BODIES,
  type Aspect,
  type AspectId,
  type BodyId,
  type Chart,
  type SignId,
} from '../../astro/types';
import { ASPECT_FACTS } from '../../content/zodiac';
import { mix, STRENGTH_TINTS } from '../../gfx/palette';
import type { Renderer } from '../../gfx/renderer';
import type { Card, CardFocus, PersonChart } from '../../sim/types';
import type { System, World } from '../../sim/world';
import { drawWheel, type WheelSpec, type WheelTints } from '../../ui/wheel';
import type { GameModule } from '../module';
import { itemBody, personItems } from '../quiz';
import { averageStrength } from '../srs';

/** The reading layout: 88 px across, centred at (50, 66). */
export const MINI_CX = 50;
export const MINI_CY = 66;
export const MINI_RADIUS = 44;
/** How long a glyph takes to step up a tint after a right answer. */
export const STEP_SECONDS = 0.4;

const TOP = STRENGTH_TINTS.length - 1;
// The one in-between color per step, so the step up bakes five sheets at most, ever.
const HALF_STEPS: readonly string[] = STRENGTH_TINTS.slice(0, TOP).map((c, i) =>
  mix(c, STRENGTH_TINTS[i + 1] as string, 0.5),
);
const NO_FOCUS: CardFocus = { person: 0, other: -1, bodies: [], sign: null, aspect: null };
/** What a pair's wheel shows when its card picks out no body. */
const PAIR_BODIES: readonly BodyId[] = ['sun', 'moon', 'asc'];

interface Focus {
  bodies: BodyId[];
  otherBodies: BodyId[];
  sign: SignId | null;
  aspect: Aspect | null;
}

interface View {
  /** The card the wheel was last built for. */
  card: Card | null;
  dirty: boolean;
  /** False until there is anything to draw. */
  has: boolean;
  spec: WheelSpec & { focus: Focus; tints: WheelTints };
  /** Each body's strength 0..5 by `BODIES` index, or -1 when no item is about it. */
  level: Int8Array;
  /** `world.time` of a right answer whose step up is showing, or -1. */
  gradedAt: number;
  /** That step up has not had its sound yet. */
  starDue: boolean;
}

// Per world: tests and tools build many.
const views = new WeakMap<World, View>();

function createView(): View {
  return {
    card: null,
    dirty: false,
    has: false,
    spec: {
      cx: MINI_CX,
      cy: MINI_CY,
      radius: MINI_RADIUS,
      mini: true,
      chart: null,
      other: null,
      tints: {},
      slot: 0,
      otherSlot: 1,
      aspects: null,
      focus: { bodies: [], otherBodies: [], sign: null, aspect: null },
      signs: 'all',
      only: null,
      otherOnly: null,
      t: 0,
    },
    level: new Int8Array(BODIES.length).fill(-1),
    gradedAt: -1,
    starDue: false,
  };
}

function personOf(w: World, id: number): PersonChart | null {
  for (let i = 0; i < w.people.length; i++) {
    const p = w.people[i] as PersonChart;
    if (p.id === id) return p;
  }
  return null;
}

function orbOf(kind: AspectId, lonA: number, lonB: number): number {
  let sep = Math.abs(lonA - lonB) % 360;
  if (sep > 180) sep = 360 - sep;
  return Math.abs(sep - ASPECT_FACTS[kind].angle);
}

/** The aspect a card is about, as a line the wheel can draw. */
function aspectOf(kind: AspectId, a: BodyId, b: BodyId, chart: Chart, other: Chart | null): Aspect {
  if (!other) {
    for (const x of chart.aspects) {
      if (x.kind === kind && ((x.a === a && x.b === b) || (x.a === b && x.b === a))) return x;
    }
  }
  const to = other ?? chart;
  return {
    a,
    b,
    kind,
    orb: orbOf(kind, chart.placements[a].lon, to.placements[b].lon),
    tone: toneOf(kind, a, b, !other),
  };
}

function readTints(v: View, w: World, person: PersonChart): void {
  const items = personItems(person);
  const mine: string[] = [];
  for (let i = 0; i < BODIES.length; i++) {
    const body = BODIES[i] as BodyId;
    mine.length = 0;
    for (const it of items) if (itemBody(it) === body) mine.push(it);
    if (mine.length === 0) {
      v.level[i] = -1;
      delete v.spec.tints[body];
      continue;
    }
    const s = Math.round(averageStrength(w.memory, mine));
    v.level[i] = s < 0 ? 0 : s > TOP ? TOP : s;
    v.spec.tints[body] = STRENGTH_TINTS[v.level[i] as number] as string;
  }
}

function rebuild(v: View, w: World, card: Card | null, f: CardFocus): void {
  const s = v.spec;
  const person = f.person >= 0 ? personOf(w, f.person) : null;
  const other = person && f.other >= 0 ? personOf(w, f.other) : null;
  v.card = card;
  v.dirty = false;
  v.has = true;
  v.gradedAt = -1;
  v.starDue = false;
  s.chart = person ? person.chart : null;
  s.other = other ? other.chart : null;
  s.slot = person ? person.slot : 0;
  s.otherSlot = other ? other.slot : 1;
  // The bare zodiac is all signs; on a chart only the sign in question and its neighbours.
  s.signs = person ? 'near' : 'all';

  const focus = s.focus;
  focus.bodies.length = 0;
  focus.otherBodies.length = 0;
  focus.sign = f.sign;
  focus.aspect = null;
  s.only = null;
  s.otherOnly = null;
  if (person && other) {
    // A synastry card: [the first person's body, the other's].
    if (f.bodies[0]) focus.bodies.push(f.bodies[0]);
    if (f.bodies[1]) focus.otherBodies.push(f.bodies[1]);
    // Two full rings are a tangle at 88 px: a pair's wheel is the two bodies in question.
    s.only = focus.bodies.length > 0 ? focus.bodies : PAIR_BODIES;
    s.otherOnly = focus.otherBodies.length > 0 ? focus.otherBodies : PAIR_BODIES;
  } else if (person) {
    for (const b of f.bodies) focus.bodies.push(b);
  }
  const a = f.bodies[0];
  const b = f.bodies[1];
  if (person && f.aspect && a && b) {
    const to = other ? other.chart : person.chart;
    if (person.chart.placements[a].known && to.placements[b].known) {
      focus.aspect = aspectOf(f.aspect, a, b, person.chart, other ? other.chart : null);
    }
  }

  for (const k of BODIES) delete s.tints[k];
  v.level.fill(-1);
  if (person && !other) readTints(v, w, person);
}

/** After a right answer the focused glyphs go one tint brighter, by way of one half step. */
function stepUp(v: View, now: number): void {
  const dt = now - v.gradedAt;
  const bodies = v.spec.focus.bodies;
  for (let k = 0; k < bodies.length; k++) {
    const body = bodies[k] as BodyId;
    const level = v.level[BODIES.indexOf(body)] as number;
    if (level < 0 || level >= TOP) continue;
    v.spec.tints[body] =
      dt < STEP_SECONDS / 2
        ? (STRENGTH_TINTS[level] as string)
        : dt < STEP_SECONDS
          ? (HALF_STEPS[level] as string)
          : (STRENGTH_TINTS[level + 1] as string);
  }
}

function init(w: World): void {
  const v = createView();
  views.set(w, v);
  // Until the first card, the player's own wheel with nothing picked out.
  if (personOf(w, 0)) rebuild(v, w, null, NO_FOCUS);
  w.events.on('cardShown', () => {
    v.dirty = true;
  });
  w.events.on('cardGraded', (e) => {
    if (e.right && !v.spec.other) {
      v.gradedAt = w.time;
      v.starDue = true;
    }
  });
}

/** Whether a right answer now would brighten a glyph: a focused body below the top tint. */
function brightens(v: View): boolean {
  const bodies = v.spec.focus.bodies;
  for (let k = 0; k < bodies.length; k++) {
    const level = v.level[BODIES.indexOf(bodies[k] as BodyId)] as number;
    if (level >= 0 && level < TOP) return true;
  }
  return false;
}

/** One small bell as the glyph changes color, a moment after the answer's own chime. */
const starSystem: System = {
  name: 'wheelview',
  update(w) {
    const v = views.get(w);
    if (!v || !v.starDue || w.time - v.gradedAt < STEP_SECONDS / 2) return;
    v.starDue = false;
    if (v.gradedAt >= 0 && brightens(v)) w.events.emit('sfx', { id: 'star', x: MINI_CX });
  },
};

function draw(w: World, r: Renderer): void {
  const v = views.get(w);
  if (!v) return;
  const card = w.card.card;
  // Between cards (`card` null) the last wheel stays.
  if (card && (card !== v.card || v.dirty)) rebuild(v, w, card, card.focus);
  if (!v.has) return;
  if (v.gradedAt >= 0) stepUp(v, w.time);
  v.spec.t = w.time;
  drawWheel(r, v.spec);
}

/** What the mini wheel is showing for this world, or null before there is anything (for tests and tools). */
export function wheelviewSpec(w: World): Readonly<WheelSpec> | null {
  const v = views.get(w);
  return v && v.has ? v.spec : null;
}

export const wheelviewModule: GameModule = {
  name: 'wheelview',
  init,
  systems: [starSystem],
  layers: [{ name: 'wheelview', z: 20, draw }],
};
