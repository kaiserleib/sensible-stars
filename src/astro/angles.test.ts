import { describe, expect, it } from 'vitest';
import { anglesFromRamc, meanNode } from './angles';
import { separation } from './math';

const OBL = 23.44;

describe('angles', () => {
  it('RAMC 270: 0 Aries rises and 0 Capricorn culminates, at any latitude', () => {
    for (const lat of [0, 40, 60]) {
      const { asc, mc } = anglesFromRamc(270, lat, OBL);
      expect(separation(asc, 0)).toBeLessThan(1e-9);
      expect(separation(mc, 270)).toBeLessThan(1e-9);
    }
  });

  it('RAMC 90: 0 Libra rises and 0 Cancer culminates', () => {
    for (const lat of [0, 40, 60]) {
      const { asc, mc } = anglesFromRamc(90, lat, OBL);
      expect(separation(asc, 180)).toBeLessThan(1e-9);
      expect(separation(mc, 90)).toBeLessThan(1e-9);
    }
  });

  it('at the equator with RAMC 0, 0 Cancer rises', () => {
    const { asc, mc } = anglesFromRamc(0, 0, OBL);
    expect(separation(asc, 90)).toBeLessThan(1e-9);
    expect(separation(mc, 0)).toBeLessThan(1e-9);
  });

  it('holds the latitude at 66 degrees', () => {
    expect(anglesFromRamc(33, 80, OBL)).toEqual(anglesFromRamc(33, 66, OBL));
    expect(anglesFromRamc(33, -89, OBL)).toEqual(anglesFromRamc(33, -66, OBL));
    expect(anglesFromRamc(33, 65, OBL).asc).not.toBe(anglesFromRamc(33, 66, OBL).asc);
  });

  it('the mean node is at 125.04 at J2000 and goes round backwards in 18.6 years', () => {
    const j2000 = Date.UTC(2000, 0, 1, 12);
    expect(separation(meanNode(j2000), 125.04)).toBeLessThan(0.01);
    const year = 365.25 * 86_400_000;
    expect(separation(meanNode(j2000 + 18.6 * year), 125.04)).toBeLessThan(1);
    expect(separation(meanNode(j2000 + year), 125.04 - 19.34)).toBeLessThan(0.05);
  });
});
