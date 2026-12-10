import { SIGNS, type SignId } from './types';

export const HOUR_MS = 3_600_000;
export const DAY_MS = 86_400_000;
export const RAD = Math.PI / 180;

/** Any angle in degrees to 0 <= x < 360. */
export function norm(lon: number): number {
  const x = ((lon % 360) + 360) % 360;
  // -1e-17 % 360 + 360 rounds to exactly 360.
  return x >= 360 ? 0 : x;
}

export function signOf(lon: number): SignId {
  return SIGNS[Math.floor(norm(lon) / 30) % 12] as SignId;
}

/** 0 = Aries .. 11 = Pisces. */
export function signIndex(sign: SignId): number {
  return SIGNS.indexOf(sign);
}

/** Degrees between two longitudes, 0..180. */
export function separation(lonA: number, lonB: number): number {
  const d = Math.abs(norm(lonA) - norm(lonB));
  return d > 180 ? 360 - d : d;
}
