// What the chart screen lists and reads out, with no drawing: ChartScene lays these out.
import { BODIES, ELEMENTS, PLANETS, type Aspect, type BodyId, type Tone } from '../astro/types';
import { INNER_BODIES } from '../content/types';
import { ASPECT_FACTS, BODY_FACTS, ELEMENT_NAMES, ORDINALS, SIGN_FACTS } from '../content/zodiac';
import { itemBody, personItems } from '../game/quiz';
import { averageStrength } from '../game/srs';
import { STRENGTH_TINTS } from '../gfx/palette';
import {
  aspectLine,
  placementLine,
  readAspect,
  readElement,
  readHouse,
  readPlacement,
  readRuler,
  type Reading,
  type Viewer,
} from '../lore';
import type { Memory, PersonChart } from '../sim/types';

/** What a tap on the wheel or a row picks. */
export type ChartSelection =
  | { kind: 'body'; body: BodyId }
  | { kind: 'house'; house: number }
  | { kind: 'aspect'; aspect: Aspect }
  | { kind: 'element' }
  | { kind: 'ruler' };

/** One row of either list. */
export interface ChartRow {
  /** Stable within a list: `body.moon`, `aspect.sun-saturn`, `element`, `ruler`, `house.4`. */
  id: string;
  /** null for a row that can't be picked (a placement that needs a birth time). */
  sel: ChartSelection | null;
  /** A sprite id, or null. */
  glyph: string | null;
  /** The glyph's color, and the color of the row's marker when there is no glyph. */
  tint: string;
  title: string;
  /** The dim second line. */
  line: string;
  /** Whether picking the row shows a three-part card (some rows only focus the wheel). */
  card: boolean;
  /** Aspect rows only. */
  tone?: Tone;
}

export const NEEDS_TIME = 'needs a birth time';

const isInner = (b: BodyId): boolean => (INNER_BODIES as readonly string[]).includes(b);

export function viewerOf(p: PersonChart): Viewer {
  return p.id === 0 ? 'self' : 'other';
}

/** The screen's heading: "MY CHART" for the player, the person's name for anyone else. */
export function chartHeading(p: PersonChart): string {
  return p.id === 0 ? 'MY CHART' : p.name.toUpperCase();
}

function tintAt(strength: number): string {
  const top = STRENGTH_TINTS.length - 1;
  const i = Math.min(top, Math.max(0, Math.round(strength)));
  return STRENGTH_TINTS[i] as string;
}

/**
 * A color for every body from how well its items are known (pale to gold). A body with no
 * items of its own (the Midheaven, the node, another person's slow planets) takes the
 * average of the whole chart, so it doesn't sit apart from the rest.
 */
export function bodyTints(p: PersonChart, memory: Memory): Record<BodyId, string> {
  const items = personItems(p);
  const overall = tintAt(averageStrength(memory, items));
  const out = {} as Record<BodyId, string>;
  for (const body of BODIES) {
    const own = items.filter((it) => itemBody(it) === body);
    out[body] = own.length > 0 ? tintAt(averageStrength(memory, own)) : overall;
  }
  return out;
}

/** Whether a selection has a card for this person (see `readingFor`). */
function hasCard(p: PersonChart, body: BodyId): boolean {
  return p.chart.placements[body].known && (p.id === 0 || isInner(body));
}

/** Every placement, in the wheel's order; the ones that need a birth time come last. */
export function placementRows(p: PersonChart, memory: Memory): ChartRow[] {
  const tints = bodyTints(p, memory);
  const known: ChartRow[] = [];
  const unknown: ChartRow[] = [];
  for (const body of BODIES) {
    const pl = p.chart.placements[body];
    const facts = BODY_FACTS[body];
    if (pl.known) {
      known.push({
        id: `body.${body}`,
        sel: { kind: 'body', body },
        glyph: facts.glyph,
        tint: tints[body],
        title: facts.name,
        line: placementLine(pl),
        card: hasCard(p, body),
      });
    } else {
      unknown.push({
        id: `body.${body}`,
        sel: null,
        glyph: facts.glyph,
        tint: STRENGTH_TINTS[0] as string,
        title: facts.name,
        line: NEEDS_TIME,
        card: false,
      });
    }
  }
  return [...known, ...unknown];
}

/** "Fire 4, Earth 2, Air 3, Water 1": how many of the ten planets are in each element. */
export function balanceLine(p: PersonChart): string {
  return ELEMENTS.map((e) => `${ELEMENT_NAMES[e]} ${p.chart.elements[e]}`).join(', ');
}

/** The planets in a house, in the wheel's order. */
function planetsIn(p: PersonChart, house: number): BodyId[] {
  return PLANETS.filter((b) => {
    const pl = p.chart.placements[b];
    return pl.known && pl.house === house;
  });
}

/**
 * The rows under the placements: the balance of elements for anyone; for the player also
 * the chart ruler and each house that holds a planet (their cards speak to "you").
 */
export function summaryRows(p: PersonChart): ChartRow[] {
  const chart = p.chart;
  const pale = STRENGTH_TINTS[3] as string;
  const out: ChartRow[] = [
    {
      id: 'element',
      sel: { kind: 'element' },
      glyph: `icon_${chart.dominant}`,
      tint: '',
      title: `Mostly ${chart.dominant}`,
      line: balanceLine(p),
      card: true,
    },
  ];
  if (p.id !== 0) return out;
  const asc = chart.placements.asc;
  if (chart.ruler && asc.known) {
    const facts = BODY_FACTS[chart.ruler];
    out.push({
      id: 'ruler',
      sel: { kind: 'ruler' },
      glyph: facts.glyph,
      tint: pale,
      title: 'Chart ruler',
      line: `${facts.name}, for ${SIGN_FACTS[asc.sign].name} rising`,
      card: true,
    });
  }
  for (let house = 1; house <= 12; house++) {
    const inside = planetsIn(p, house);
    if (inside.length === 0) continue;
    out.push({
      id: `house.${house}`,
      sel: { kind: 'house', house },
      glyph: null,
      tint: pale,
      title: `${ORDINALS[house - 1]} house`,
      line: inside.map((b) => BODY_FACTS[b].name).join(', '),
      card: true,
    });
  }
  return out;
}

/** The natal aspects, tightest first. Only the player's have cards. */
export function aspectRows(p: PersonChart): ChartRow[] {
  return p.chart.aspects.map((aspect) => {
    const facts = ASPECT_FACTS[aspect.kind];
    return {
      id: `aspect.${aspect.a}-${aspect.b}`,
      sel: { kind: 'aspect', aspect },
      glyph: facts.glyph,
      tint: '',
      title: aspectLine(aspect),
      line: `${facts.name}: ${facts.feel}`,
      card: p.id === 0,
      tone: aspect.tone,
    };
  });
}

/**
 * The three-part card for a selection, or null when there is none to show. Someone else's
 * chart has cards only where the text is written about them by name: the six inner
 * bodies and the element. Everything else in the tables says "you".
 */
export function readingFor(p: PersonChart, sel: ChartSelection): Reading | null {
  const viewer = viewerOf(p);
  switch (sel.kind) {
    case 'body':
      return hasCard(p, sel.body) ? readPlacement(p, sel.body, viewer) : null;
    case 'element':
      return readElement(p, viewer);
    case 'house':
      return viewer === 'self' ? readHouse(p, sel.house) : null;
    case 'aspect':
      return viewer === 'self' ? readAspect(p, sel.aspect) : null;
    case 'ruler':
      return viewer === 'self' ? readRuler(p) : null;
  }
}

/** The glyphs a selection lights on the wheel. */
export function focusBodies(p: PersonChart, sel: ChartSelection): BodyId[] {
  const pl = p.chart.placements;
  switch (sel.kind) {
    case 'body':
      return [sel.body];
    case 'aspect':
      return [sel.aspect.a, sel.aspect.b];
    case 'house':
      return planetsIn(p, sel.house);
    case 'ruler':
      return p.chart.ruler ? [p.chart.ruler, 'asc'] : [];
    case 'element':
      return PLANETS.filter(
        (b) => pl[b].known && SIGN_FACTS[pl[b].sign].element === p.chart.dominant,
      );
  }
}

/** The sprite at the head of a selection's card, or null. */
export function cardGlyph(p: PersonChart, sel: ChartSelection): string | null {
  switch (sel.kind) {
    case 'body':
      return BODY_FACTS[sel.body].glyph;
    case 'aspect':
      return ASPECT_FACTS[sel.aspect.kind].glyph;
    case 'ruler':
      return p.chart.ruler ? BODY_FACTS[p.chart.ruler].glyph : null;
    case 'element':
    case 'house':
      return null;
  }
}

export function sameSelection(a: ChartSelection | null, b: ChartSelection | null): boolean {
  if (!a || !b || a.kind !== b.kind) return a === b;
  if (a.kind === 'body') return a.body === (b as typeof a).body;
  if (a.kind === 'house') return a.house === (b as typeof a).house;
  if (a.kind === 'aspect') {
    const o = (b as typeof a).aspect;
    return a.aspect.a === o.a && a.aspect.b === o.b && a.aspect.kind === o.kind;
  }
  return true;
}

/**
 * The row an arrow key lands on: the next one that can be picked, `dir` rows on from the
 * current selection, wrapping. With nothing selected it is the first (or the last, going
 * back). -1 when no row can be picked.
 */
export function stepRow(
  rows: readonly ChartRow[],
  current: ChartSelection | null,
  dir: number,
): number {
  const n = rows.length;
  const step = dir < 0 ? -1 : 1;
  const at = current ? rows.findIndex((r) => sameSelection(r.sel, current)) : -1;
  let i = at < 0 ? (step > 0 ? -1 : n) : at;
  for (let k = 0; k < n; k++) {
    i = (i + step + n) % n;
    if (rows[i]?.sel) return i;
  }
  return -1;
}
