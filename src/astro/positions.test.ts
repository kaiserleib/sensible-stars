import { SearchMoonPhase, Seasons } from 'astronomy-engine';
import { describe, expect, it } from 'vitest';
import { separation } from './math';
import { longitudeOf, planetLongitudes, retrogrades } from './positions';

describe('positions: frame and accuracy', () => {
  it('the Sun reads 0, 90, 180, 270 at the equinoxes and solstices (ecliptic of date)', () => {
    // If the frame were J2000, 1900 and 2100 would each be off by about 1.4 degrees.
    for (const year of [1900, 1987, 2100]) {
      const s = Seasons(year);
      const at = [s.mar_equinox, s.jun_solstice, s.sep_equinox, s.dec_solstice];
      at.forEach((t, i) => {
        expect(separation(longitudeOf('sun', t.date.getTime()), i * 90)).toBeLessThan(0.01);
      });
    }
  });

  it('the Moon is with the Sun at new moon and opposite it at full', () => {
    for (const year of [1905, 1969, 2077]) {
      const start = new Date(Date.UTC(year, 0, 1));
      const newMoon = SearchMoonPhase(0, start, 40)!.date.getTime();
      const fullMoon = SearchMoonPhase(180, start, 40)!.date.getTime();
      expect(separation(longitudeOf('sun', newMoon), longitudeOf('moon', newMoon))).toBeLessThan(
        0.5,
      );
      expect(
        Math.abs(separation(longitudeOf('sun', fullMoon), longitudeOf('moon', fullMoon)) - 180),
      ).toBeLessThan(0.5);
    }
  });

  it('Mercury is retrograde during its April-May 2023 retrograde, and not either side', () => {
    // Stations: retrograde 21 April 2023, direct 15 May 2023.
    const retro = (iso: string): string[] => {
      const ms = Date.parse(iso);
      return retrogrades(ms, planetLongitudes(ms));
    };
    expect(retro('2023-04-15T12:00:00Z')).not.toContain('mercury');
    expect(retro('2023-05-01T12:00:00Z')).toContain('mercury');
    expect(retro('2023-06-01T12:00:00Z')).not.toContain('mercury');
    expect(retro('2023-05-01T12:00:00Z')).not.toContain('sun');
    expect(retro('2023-05-01T12:00:00Z')).not.toContain('moon');
  });
});
