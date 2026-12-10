// The points that depend on the place and the hour, and the Moon's mean node.
import { MakeTime, SiderealTime, e_tilt } from 'astronomy-engine';
import { RAD, norm } from './math';

/** Beyond the polar circles the Ascendant formula breaks down; the latitude is held here. */
export const MAX_LAT = 66;

export interface Angles {
  asc: number;
  mc: number;
}

/**
 * Ascendant and Midheaven from the right ascension of the meridian (local apparent
 * sidereal time, in degrees), the latitude and the obliquity, all in degrees.
 */
export function anglesFromRamc(ramcDeg: number, latDeg: number, oblDeg: number): Angles {
  // Latitudes beyond ±66° are clamped to ±66° before the Ascendant formula.
  const lat = Math.max(-MAX_LAT, Math.min(MAX_LAT, latDeg)) * RAD;
  const ramc = ramcDeg * RAD;
  const obl = oblDeg * RAD;
  const sin = Math.sin(ramc);
  const cos = Math.cos(ramc);
  const mc = Math.atan2(sin, cos * Math.cos(obl));
  const asc = Math.atan2(cos, -(sin * Math.cos(obl) + Math.tan(lat) * Math.sin(obl)));
  return { asc: norm(asc / RAD), mc: norm(mc / RAD) };
}

/** `latDeg` + north, `lonDeg` + east. */
export function anglesAt(utcMs: number, latDeg: number, lonDeg: number): Angles {
  const time = MakeTime(new Date(utcMs));
  // SiderealTime is Greenwich *apparent* sidereal time in hours; tobl is the true obliquity.
  const ramc = SiderealTime(time) * 15 + lonDeg;
  return anglesFromRamc(ramc, latDeg, e_tilt(time).tobl);
}

/** The Moon's mean ascending node (Meeus, Astronomical Algorithms, ch. 47). */
export function meanNode(utcMs: number): number {
  const t = MakeTime(new Date(utcMs)).tt / 36525;
  return norm(125.0445479 - 1934.1362891 * t + 0.0020754 * t * t + (t * t * t) / 467441);
}
