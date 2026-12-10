// STUB (T01): the chart calculator. `chartFromLongitudes`, `signOf`, `signIndex`,
// `aspectBetween`, `toneOf`, `synastry` and `transits` follow docs/design.md → "The chart
// calculator" and are simple but real. `castChart`, `skyAt` and `utcOf` are plausible and
// WRONG: positions come from arithmetic on the date, not from astronomy-engine, and time
// zones are ignored. T01 replaces them. Code against the signatures, not the numbers.
import { ASPECT_FACTS, ORBS, SIGN_FACTS, SYNASTRY_WEIGHT, TRANSIT_WEIGHT } from '../content/zodiac';
import {
  ASPECTS,
  BODIES,
  ELEMENTS,
  PLANETS,
  SIGNS,
  SYNASTRY_BODIES,
  TRANSIT_NATAL,
  TRANSIT_PLANETS,
  type Aspect,
  type AspectId,
  type Birth,
  type BodyId,
  type Chart,
  type ElementId,
  type ModeId,
  type Placement,
  type PlanetId,
  type SignId,
  type Sky,
  type SynAspect,
  type Tone,
  type Transit,
} from './types';

export * from './types';

const HOUR_MS = 3_600_000;
const DAY_MS = 86_400_000;

export type OrbTable = Readonly<Record<AspectId, number>>;

function norm(lon: number): number {
  return ((lon % 360) + 360) % 360;
}

export function signOf(lon: number): SignId {
  return SIGNS[Math.floor(norm(lon) / 30) % 12] as SignId;
}

/** 0 = Aries .. 11 = Pisces. */
export function signIndex(sign: SignId): number {
  return SIGNS.indexOf(sign);
}

/** Degrees between two longitudes, 0..180. */
function separation(lonA: number, lonB: number): number {
  const d = Math.abs(norm(lonA) - norm(lonB));
  return d > 180 ? 360 - d : d;
}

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

export interface ChartOptions {
  /** Default: true when `asc` is given. */
  timeKnown?: boolean;
  utcMs?: number;
  retro?: readonly BodyId[];
}

function widened(orbs: OrbTable, by: number): OrbTable {
  const out = {} as Record<AspectId, number>;
  for (const k of ASPECTS) out[k] = orbs[k] + by;
  return out;
}

const NATAL_LUMINARY = widened(ORBS.natal, ORBS.luminaryBonus);
const isLuminary = (b: BodyId): boolean => b === 'sun' || b === 'moon';

function build(
  lons: Partial<Record<BodyId, number>>,
  opts: ChartOptions,
  unknown: readonly BodyId[],
): Chart {
  const timeKnown = opts.timeKnown ?? lons.asc !== undefined;
  const ascSign = timeKnown && lons.asc !== undefined ? signIndex(signOf(lons.asc)) : -1;
  const placements = {} as Record<BodyId, Placement>;
  for (const body of BODIES) {
    const given = lons[body];
    const lon = norm(given ?? 0);
    const sign = signOf(lon);
    const angle = body === 'asc' || body === 'mc';
    const known = given !== undefined && !unknown.includes(body) && (!angle || timeKnown);
    placements[body] = {
      body,
      lon,
      sign,
      degree: lon % 30,
      house: known && ascSign >= 0 ? ((signIndex(sign) - ascSign + 12) % 12) + 1 : 0,
      retro: opts.retro?.includes(body) ?? false,
      known,
    };
  }

  const pool: BodyId[] = [...PLANETS, 'asc', 'mc'];
  const aspects: Aspect[] = [];
  for (let i = 0; i < pool.length; i++) {
    for (let j = i + 1; j < pool.length; j++) {
      const a = pool[i] as BodyId;
      const b = pool[j] as BodyId;
      if (a === 'asc' && b === 'mc') continue;
      if (!placements[a].known || !placements[b].known) continue;
      const orbs = isLuminary(a) || isLuminary(b) ? NATAL_LUMINARY : ORBS.natal;
      const hit = aspectBetween(placements[a].lon, placements[b].lon, orbs);
      if (hit)
        aspects.push({ a, b, kind: hit.kind, orb: hit.orb, tone: toneOf(hit.kind, a, b, true) });
    }
  }
  aspects.sort((x, y) => x.orb - y.orb);

  const elements = { fire: 0, earth: 0, air: 0, water: 0 } as Record<ElementId, number>;
  const modes = { cardinal: 0, fixed: 0, mutable: 0 } as Record<ModeId, number>;
  for (const p of PLANETS) {
    if (!placements[p].known) continue;
    elements[SIGN_FACTS[placements[p].sign].element]++;
    modes[SIGN_FACTS[placements[p].sign].mode]++;
  }
  const most = Math.max(...ELEMENTS.map((e) => elements[e]));
  const tied = ELEMENTS.filter((e) => elements[e] === most);
  const sunEl = SIGN_FACTS[placements.sun.sign].element;
  const moonEl = SIGN_FACTS[placements.moon.sign].element;
  const dominant = tied.includes(sunEl)
    ? sunEl
    : tied.includes(moonEl)
      ? moonEl
      : (tied[0] as ElementId);

  return {
    utcMs: opts.utcMs ?? 0,
    timeKnown,
    placements,
    aspects,
    elements,
    modes,
    dominant,
    ruler: ascSign >= 0 ? SIGN_FACTS[SIGNS[ascSign] as SignId].ruler : null,
  };
}

/** A chart from bare longitudes (fixtures, tests). A body left out is unknown. */
export function chartFromLongitudes(
  lons: Partial<Record<BodyId, number>>,
  opts: ChartOptions = {},
): Chart {
  return build(lons, opts, []);
}

/** STUB: ignores `place.tz` and uses `place.offsetMin`. An unknown time is 12:00 local. */
export function utcOf(birth: Birth): number {
  return (
    Date.UTC(birth.year, birth.month - 1, birth.day) +
    ((birth.minute ?? 720) - birth.place.offsetMin) * 60_000
  );
}

/** STUB: made-up mean motions. Deterministic, roughly the right speeds, wrong positions. */
function fakeLons(utcMs: number): Record<PlanetId, number> {
  const d = utcMs / DAY_MS;
  const sun = norm(280.46 + 0.98565 * d);
  return {
    sun,
    moon: norm(100 + 13.1764 * d),
    mercury: norm(sun + 22 * Math.sin(d / 18.4)),
    venus: norm(sun + 44 * Math.sin(d / 92.9)),
    mars: norm(50 + 0.52403 * d + 12 * Math.sin(d / 124)),
    jupiter: norm(200 + 0.08309 * d + 6 * Math.sin(d / 63)),
    saturn: norm(300 + 0.03346 * d + 4 * Math.sin(d / 60)),
    uranus: norm(5 + 0.01173 * d),
    neptune: norm(238 + 0.00598 * d),
    pluto: norm(182 + 0.00397 * d),
  };
}

function fakeRetro(utcMs: number): PlanetId[] {
  const now = fakeLons(utcMs);
  const soon = fakeLons(utcMs + HOUR_MS);
  return PLANETS.filter(
    (p) => p !== 'sun' && p !== 'moon' && norm(soon[p] - now[p] + 180) - 180 < 0,
  );
}

/** STUB: see the file header. */
export function castChart(birth: Birth): Chart {
  const utcMs = utcOf(birth);
  const lons: Partial<Record<BodyId, number>> = { ...fakeLons(utcMs) };
  lons.node = norm(125 - 0.05295 * (utcMs / DAY_MS));
  const unknown: BodyId[] = [];
  if (birth.minute !== null) {
    lons.asc = norm((lons.sun as number) + ((birth.minute - 360) / 1440) * 360);
    lons.mc = norm(lons.asc - 90);
  } else {
    // Anything that changes sign during the local day can't be placed without a time.
    const from = fakeLons(utcMs - DAY_MS / 2);
    const to = fakeLons(utcMs + DAY_MS / 2);
    for (const p of PLANETS) if (signOf(from[p]) !== signOf(to[p])) unknown.push(p);
  }
  return build(lons, { timeKnown: birth.minute !== null, utcMs, retro: fakeRetro(utcMs) }, unknown);
}

/** STUB: see the file header. */
export function skyAt(utcMs: number): Sky {
  const chart = build(fakeLons(utcMs), { timeKnown: false, utcMs, retro: fakeRetro(utcMs) }, []);
  return skyOf(chart);
}

/** The ten planets of a chart as a `Sky`, with the Moon's phase. */
export function skyOf(chart: Chart): Sky {
  const placements = {} as Record<PlanetId, Placement>;
  for (const p of PLANETS) placements[p] = { ...chart.placements[p], house: 0 };
  const elongation = norm(placements.moon.lon - placements.sun.lon);
  return {
    utcMs: chart.utcMs,
    placements,
    phase: Math.floor(norm(elongation + 22.5) / 45) % 8,
    elongation,
  };
}

/**
 * The aspects between two charts (`a` is a body of the first), heaviest first, at most
 * `ORBS.synastryTop`. Fewer than `synastryMin` in orb widens every orb once; fewer than
 * 2 after that takes the closest aspects whatever their orb.
 */
export function synastry(a: Chart, b: Chart): SynAspect[] {
  const within = (orbs: OrbTable): SynAspect[] => {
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
          weight: Math.max(0, 1 - hit.orb / orbs[hit.kind]) * w,
        });
      }
    }
    return out;
  };
  let list = within(ORBS.synastry);
  if (list.length < ORBS.synastryMin) list = within(widened(ORBS.synastry, ORBS.synastryWiden));
  if (list.length < 2) {
    // An orb nothing can miss: every pair has a nearest aspect within 45°.
    list = within(widened(ORBS.synastry, 45))
      .sort((p, q) => p.orb - q.orb)
      .slice(0, 2);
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
