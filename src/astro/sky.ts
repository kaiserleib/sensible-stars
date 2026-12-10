// The sky at an instant: the ten planets and the Moon's phase.
import { buildChart } from './chart';
import { norm } from './math';
import { planetLongitudes, retrogrades } from './positions';
import { PLANETS, type Chart, type Placement, type PlanetId, type Sky } from './types';

/** The ten planets of a chart as a `Sky`, with the Moon's phase. */
export function skyOf(chart: Chart): Sky {
  const placements = {} as Record<PlanetId, Placement>;
  for (const p of PLANETS) placements[p] = { ...chart.placements[p], house: 0 };
  const elongation = norm(placements.moon.lon - placements.sun.lon);
  return {
    utcMs: chart.utcMs,
    placements,
    // Eight phases of 45°, each centred on its named point.
    phase: Math.floor(norm(elongation + 22.5) / 45) % 8,
    elongation,
  };
}

export function skyAt(utcMs: number): Sky {
  const lons = planetLongitudes(utcMs);
  return skyOf(buildChart(lons, { timeKnown: false, utcMs, retro: retrogrades(utcMs, lons) }, []));
}
