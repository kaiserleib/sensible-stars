// Where the planets are. The only file (with angles.ts) that touches astronomy-engine.
import {
  Body,
  Ecliptic,
  EclipticGeoMoon,
  GeoVector,
  MakeTime,
  SunPosition,
} from 'astronomy-engine';
import { HOUR_MS, norm } from './math';
import { PLANETS, type PlanetId } from './types';

const BODY: Readonly<Record<Exclude<PlanetId, 'sun' | 'moon'>, Body>> = {
  mercury: Body.Mercury,
  venus: Body.Venus,
  mars: Body.Mars,
  jupiter: Body.Jupiter,
  saturn: Body.Saturn,
  uranus: Body.Uranus,
  neptune: Body.Neptune,
  pluto: Body.Pluto,
};

/**
 * Geocentric apparent ecliptic longitude of date (true equinox of date), in degrees.
 * - `SunPosition` is documented as apparent and of date.
 * - `EclipticGeoMoon` is documented as true ecliptic of date (ECT).
 * - `GeoVector(…, true)` is a J2000 equatorial vector corrected for light time and
 *   aberration; `Ecliptic` turns it into true ecliptic of date at the vector's own time.
 */
export function longitudeOf(planet: PlanetId, utcMs: number): number {
  const time = MakeTime(new Date(utcMs));
  if (planet === 'sun') return norm(SunPosition(time).elon);
  if (planet === 'moon') return norm(EclipticGeoMoon(time).lon);
  return norm(Ecliptic(GeoVector(BODY[planet], time, true)).elon);
}

export function planetLongitudes(utcMs: number): Record<PlanetId, number> {
  const out = {} as Record<PlanetId, number>;
  for (const p of PLANETS) out[p] = longitudeOf(p, utcMs);
  return out;
}

/** The planets going backwards at an instant: smaller longitude an hour later. */
export function retrogrades(utcMs: number, now: Readonly<Record<PlanetId, number>>): PlanetId[] {
  const out: PlanetId[] = [];
  for (const p of PLANETS) {
    if (p === 'sun' || p === 'moon') continue;
    const step = norm(longitudeOf(p, utcMs + HOUR_MS) - now[p] + 180) - 180;
    if (step < 0) out.push(p);
  }
  return out;
}
