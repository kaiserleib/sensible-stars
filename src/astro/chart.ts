// A chart from longitudes (shared by fixtures and real births), and a chart from a birth.
import { SIGN_FACTS } from '../content/zodiac';
import { anglesAt, meanNode } from './angles';
import { natalAspects } from './aspects';
import { norm, signIndex, signOf } from './math';
import { planetLongitudes, retrogrades } from './positions';
import { utcAtLocal, utcOf } from './time';
import {
  BODIES,
  ELEMENTS,
  PLANETS,
  SIGNS,
  type Birth,
  type BodyId,
  type Chart,
  type ElementId,
  type ModeId,
  type Placement,
  type SignId,
} from './types';

export interface ChartOptions {
  /** Default: true when `asc` is given. */
  timeKnown?: boolean;
  utcMs?: number;
  retro?: readonly BodyId[];
}

/** Houses, aspects, balance and ruler from longitudes. `unknown` bodies are placed but not trusted. */
export function buildChart(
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
      // The Sun and Moon never go backwards, and the node is not marked.
      retro: (PLANETS as readonly BodyId[]).includes(body)
        ? body !== 'sun' && body !== 'moon' && (opts.retro?.includes(body) ?? false)
        : false,
      known,
    };
  }

  const elements = { fire: 0, earth: 0, air: 0, water: 0 } as Record<ElementId, number>;
  const modes = { cardinal: 0, fixed: 0, mutable: 0 } as Record<ModeId, number>;
  for (const p of PLANETS) {
    if (!placements[p].known) continue;
    elements[SIGN_FACTS[placements[p].sign].element]++;
    modes[SIGN_FACTS[placements[p].sign].mode]++;
  }
  const most = Math.max(...ELEMENTS.map((e) => elements[e]));
  const tied = ELEMENTS.filter((e) => elements[e] === most);
  // A tie goes to the Sun's element, then the Moon's, when they are known and among the tied.
  const sunEl = placements.sun.known ? SIGN_FACTS[placements.sun.sign].element : null;
  const moonEl = placements.moon.known ? SIGN_FACTS[placements.moon.sign].element : null;
  const dominant =
    sunEl && tied.includes(sunEl)
      ? sunEl
      : moonEl && tied.includes(moonEl)
        ? moonEl
        : (tied[0] as ElementId);

  return {
    utcMs: opts.utcMs ?? 0,
    timeKnown,
    placements,
    aspects: natalAspects(placements),
    elements,
    modes,
    dominant,
    ruler: ascSign >= 0 ? SIGN_FACTS[SIGNS[ascSign] as SignId].ruler : null,
  };
}

/** A chart from bare longitudes (fixtures, tests). A body left out is unknown, at 0° Aries. */
export function chartFromLongitudes(
  lons: Partial<Record<BodyId, number>>,
  opts: ChartOptions = {},
): Chart {
  return buildChart(lons, opts, []);
}

/** The chart of a birth. Without a time it is cast for 12:00 local. */
export function castChart(birth: Birth): Chart {
  const utcMs = utcOf(birth);
  const planets = planetLongitudes(utcMs);
  const lons: Partial<Record<BodyId, number>> = { ...planets, node: meanNode(utcMs) };
  const unknown: BodyId[] = [];
  if (birth.minute !== null) {
    const angles = anglesAt(utcMs, birth.place.lat, birth.place.lon);
    lons.asc = angles.asc;
    lons.mc = angles.mc;
  } else {
    // Anything that changes sign during the local day can't be placed without a time.
    const startMs = utcAtLocal(birth, 0);
    const endMs = utcAtLocal(birth, 1440);
    const start = planetLongitudes(startMs);
    const end = planetLongitudes(endMs);
    for (const p of PLANETS) if (signOf(start[p]) !== signOf(end[p])) unknown.push(p);
    if (signOf(meanNode(startMs)) !== signOf(meanNode(endMs))) unknown.push('node');
  }
  return buildChart(
    lons,
    { timeKnown: birth.minute !== null, utcMs, retro: retrogrades(utcMs, planets) },
    unknown,
  );
}
