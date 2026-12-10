// The charts the long sim tests run on: the fixture pair with birth times, and the same
// two people as they would be with no birth time (no rising sign, no houses, and for the
// player a Moon that changed sign that day, so it is unknown too).
import { chartFromLongitudes } from '../../src/astro';
import type { BodyId } from '../../src/astro/types';
import { fixturePeople } from '../../src/sim/fixtures';
import type { PersonChart } from '../../src/sim/types';

export function timedPeople(): PersonChart[] {
  return fixturePeople();
}

function untimed(p: PersonChart, drop: readonly BodyId[]): PersonChart {
  const lons: Partial<Record<BodyId, number>> = {};
  const retro: BodyId[] = [];
  for (const pl of Object.values(p.chart.placements)) {
    if (pl.body === 'asc' || pl.body === 'mc' || drop.includes(pl.body)) continue;
    lons[pl.body] = pl.lon;
    if (pl.retro) retro.push(pl.body);
  }
  const chart = chartFromLongitudes(lons, { timeKnown: false, utcMs: p.chart.utcMs, retro });
  return { ...p, chart };
}

export function untimedPeople(): PersonChart[] {
  const [you, other] = fixturePeople() as [PersonChart, PersonChart];
  return [untimed(you, ['moon']), untimed(other, [])];
}

export const CHARTS = { timed: timedPeople, untimed: untimedPeople } as const;
export type ChartKind = keyof typeof CHARTS;
