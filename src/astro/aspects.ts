// Aspects: within a chart, between two charts, and from the sky to a chart.
import { ASPECT_FACTS, ORBS, SYNASTRY_WEIGHT, TRANSIT_WEIGHT } from '../content/zodiac';
import { separation } from './math';
import {
  ASPECTS,
  PLANETS,
  SYNASTRY_BODIES,
  TRANSIT_NATAL,
  TRANSIT_PLANETS,
  type Aspect,
  type AspectId,
  type BodyId,
  type Chart,
  type Placement,
  type Sky,
  type SynAspect,
  type Tone,
  type Transit,
} from './types';

export type OrbTable = Readonly<Record<AspectId, number>>;

/** The aspect two longitudes make within `orbs` (the tightest, if two fit), or null. */
export function aspectBetween(
  lonA: number,
  lonB: number,
  orbs: OrbTable,
): { kind: AspectId; orb: number } | null {
  const sep = separation(lonA, lonB);
  let best: { kind: AspectId; orb: number } | null = null;
  for (const kind of ASPECTS) {
    const orb = Math.abs(sep - ASPECT_FACTS[kind].angle);
    if (orb <= orbs[kind] && (!best || orb < best.orb)) best = { kind, orb };
  }
  return best;
}

/** `natal`: within one chart, where Uranus and Pluto also make a conjunction hard. */
export function toneOf(kind: AspectId, a: BodyId, b: BodyId, natal: boolean): Tone {
  if (kind === 'trine' || kind === 'sextile') return 'easy';
  if (kind === 'square' || kind === 'opposition') return 'hard';
  const hard = (x: BodyId): boolean =>
    x === 'mars' || x === 'saturn' || (natal && (x === 'uranus' || x === 'pluto'));
  return hard(a) || hard(b) ? 'hard' : 'easy';
}

function widened(orbs: OrbTable, by: number): OrbTable {
  const out = {} as Record<AspectId, number>;
  for (const k of ASPECTS) out[k] = orbs[k] + by;
  return out;
}

const NATAL_LUMINARY = widened(ORBS.natal, ORBS.luminaryBonus);
const NATAL_POOL: readonly BodyId[] = [...PLANETS, 'asc', 'mc'];
const isLuminary = (b: BodyId): boolean => b === 'sun' || b === 'moon';

/** Aspects within one chart, tightest first. Unknown placements make none. */
export function natalAspects(placements: Readonly<Record<BodyId, Placement>>): Aspect[] {
  const out: Aspect[] = [];
  for (let i = 0; i < NATAL_POOL.length; i++) {
    for (let j = i + 1; j < NATAL_POOL.length; j++) {
      const a = NATAL_POOL[i] as BodyId;
      const b = NATAL_POOL[j] as BodyId;
      if (a === 'asc' && b === 'mc') continue;
      if (!placements[a].known || !placements[b].known) continue;
      const orbs = isLuminary(a) || isLuminary(b) ? NATAL_LUMINARY : ORBS.natal;
      const hit = aspectBetween(placements[a].lon, placements[b].lon, orbs);
      if (hit) out.push({ a, b, kind: hit.kind, orb: hit.orb, tone: toneOf(hit.kind, a, b, true) });
    }
  }
  return out.sort((x, y) => x.orb - y.orb);
}

// Wider than any separation can be from its nearest aspect (the worst case is 30°).
const ANY_ORB = widened(ORBS.synastry, 45);

function between(a: Chart, b: Chart, orbs: OrbTable, weighted: boolean): SynAspect[] {
  const out: SynAspect[] = [];
  for (const x of SYNASTRY_BODIES) {
    for (const y of SYNASTRY_BODIES) {
      const pa = a.placements[x];
      const pb = b.placements[y];
      if (!pa.known || !pb.known) continue;
      const hit = aspectBetween(pa.lon, pb.lon, orbs);
      if (!hit) continue;
      const w = (SYNASTRY_WEIGHT[x] ?? 0) * (SYNASTRY_WEIGHT[y] ?? 0);
      out.push({
        a: x,
        b: y,
        kind: hit.kind,
        orb: hit.orb,
        tone: toneOf(hit.kind, x, y, false),
        weight: weighted ? Math.max(0, 1 - hit.orb / orbs[hit.kind]) * w : 0,
      });
    }
  }
  return out;
}

/**
 * The aspects between two charts (`a` is a body of the first), heaviest first, at most
 * `ORBS.synastryTop`. Fewer than `synastryMin` in orb widens every orb once; fewer than
 * 2 after that fills up to two with the closest aspects whatever their orb, at weight 0.
 */
export function synastry(a: Chart, b: Chart): SynAspect[] {
  let list = between(a, b, ORBS.synastry, true);
  if (list.length < ORBS.synastryMin) {
    list = between(a, b, widened(ORBS.synastry, ORBS.synastryWiden), true);
  }
  if (list.length < 2) {
    const have = list;
    const rest = between(a, b, ANY_ORB, false)
      .filter((s) => !have.some((h) => h.a === s.a && h.b === s.b))
      .sort((p, q) => p.orb - q.orb);
    list = have.concat(rest.slice(0, 2 - have.length));
  }
  return list.sort((p, q) => q.weight - p.weight || p.orb - q.orb).slice(0, ORBS.synastryTop);
}

const TRANSIT_ORBS: OrbTable = {
  conjunction: ORBS.transit,
  sextile: ORBS.transit,
  square: ORBS.transit,
  trine: ORBS.transit,
  opposition: ORBS.transit,
};

/** Sky planets aspecting natal bodies, heaviest first. Empty is a quiet sky. */
export function transits(sky: Sky, chart: Chart): Transit[] {
  const out: Transit[] = [];
  for (const planet of TRANSIT_PLANETS) {
    if (!sky.placements[planet].known) continue;
    for (const natal of TRANSIT_NATAL) {
      const pn = chart.placements[natal];
      if (!pn.known) continue;
      const hit = aspectBetween(sky.placements[planet].lon, pn.lon, TRANSIT_ORBS);
      if (!hit) continue;
      out.push({
        planet,
        natal,
        kind: hit.kind,
        orb: hit.orb,
        tone: toneOf(hit.kind, planet, natal, false),
        weight: (1 - hit.orb / ORBS.transit) * (TRANSIT_WEIGHT[planet] ?? 0),
      });
    }
  }
  return out.sort((p, q) => q.weight - p.weight || p.orb - q.orb);
}
