import { describe, expect, it } from 'vitest';
import { castChart, chartFromLongitudes } from './chart';
import { BODIES, PLANETS, type Birth, type BodyId, type Place } from './types';

const place = (name: string, lat: number, lon: number, tz: string): Place => ({
  name,
  lat,
  lon,
  tz,
  offsetMin: 0,
});
const denver = place('Denver, CO', 39.74, -104.99, 'America/Denver');

describe('castChart: published charts', () => {
  // Birth data and placements as published by Astro-Databank (astro.com/astro-databank),
  // which rates the source of each time. Positions there are to the minute of arc.
  const cases: {
    who: string;
    birth: Birth;
    sun: [string, number];
    moon: string;
    asc: string;
  }[] = [
    {
      // Barack Obama: 4 Aug 1961, 19:24, Honolulu. Rodden rating AA (birth certificate).
      // Sun 12°33' Leo, Moon in Gemini, Aquarius rising.
      who: 'Obama',
      birth: {
        year: 1961,
        month: 8,
        day: 4,
        minute: 19 * 60 + 24,
        place: place('Honolulu, HI', 21.307, -157.858, 'Pacific/Honolulu'),
      },
      sun: ['leo', 12 + 33 / 60],
      moon: 'gemini',
      asc: 'aquarius',
    },
    {
      // Diana, Princess of Wales: 1 Jul 1961, 19:45, Sandringham. Rodden rating A (from memory,
      // her mother's). Sun 9°40' Cancer, Moon in Aquarius, Sagittarius rising.
      who: 'Diana',
      birth: {
        year: 1961,
        month: 7,
        day: 1,
        minute: 19 * 60 + 45,
        place: place('Sandringham', 52.83, 0.5, 'Europe/London'),
      },
      sun: ['cancer', 9 + 40 / 60],
      moon: 'aquarius',
      asc: 'sagittarius',
    },
    {
      // Steve Jobs: 24 Feb 1955, 19:15, San Francisco. Rodden rating AA (birth certificate).
      // Sun 5°45' Pisces, Moon in Aries, Virgo rising.
      who: 'Jobs',
      birth: {
        year: 1955,
        month: 2,
        day: 24,
        minute: 19 * 60 + 15,
        place: place('San Francisco, CA', 37.775, -122.418, 'America/Los_Angeles'),
      },
      sun: ['pisces', 5 + 45 / 60],
      moon: 'aries',
      asc: 'virgo',
    },
  ];

  for (const c of cases) {
    it(c.who, () => {
      const chart = castChart(c.birth);
      expect(chart.timeKnown).toBe(true);
      expect(chart.placements.sun.sign).toBe(c.sun[0]);
      expect(Math.abs(chart.placements.sun.degree - c.sun[1])).toBeLessThan(1);
      expect(chart.placements.moon.sign).toBe(c.moon);
      expect(chart.placements.asc.sign).toBe(c.asc);
      expect(chart.placements.asc.house).toBe(1);
      for (const b of BODIES) expect(chart.placements[b].known).toBe(true);
    });
  }

  it('Mercury was retrograde when Diana was born, and the luminaries never are', () => {
    const chart = castChart(cases[1]!.birth);
    expect(chart.placements.mercury.retro).toBe(true);
    expect(chart.placements.sun.retro || chart.placements.moon.retro).toBe(false);
    expect(chart.placements.node.retro).toBe(false);
  });
});

describe('castChart: no birth time', () => {
  const day = (d: number) =>
    castChart({ year: 1990, month: 3, day: d, minute: null, place: denver });

  it('is cast for noon, with no angles, houses or ruler', () => {
    const c = day(1);
    expect(new Date(c.utcMs).toISOString()).toBe('1990-03-01T19:00:00.000Z');
    expect(c.timeKnown).toBe(false);
    expect(c.placements.asc.known || c.placements.mc.known).toBe(false);
    for (const b of BODIES) expect(c.placements[b].house).toBe(0);
    expect(c.ruler).toBeNull();
    expect(c.aspects.some((a) => a.a === 'asc' || a.b === 'asc' || a.b === 'mc')).toBe(false);
  });

  it('the Moon is known on a day it stays in one sign', () => {
    // 1 March 1990 in Denver: the Moon is in Taurus from midnight to midnight.
    const c = day(1);
    expect(c.placements.moon).toMatchObject({ sign: 'taurus', known: true });
    for (const p of PLANETS) expect(c.placements[p].known).toBe(true);
  });

  it('the Moon is unknown on a day it changes sign, and left out of the balance', () => {
    // 2 March 1990: the Moon leaves Taurus for Gemini during the local day.
    const c = day(2);
    expect(c.placements.moon.known).toBe(false);
    expect(c.placements.sun.known).toBe(true);
    expect(Object.values(c.elements).reduce((a, b) => a + b, 0)).toBe(9);
    expect(c.aspects.some((a) => a.a === 'moon' || a.b === 'moon')).toBe(false);
  });

  it('so is any other body on the day it changes sign', () => {
    // 3 March 1990: Mercury enters Pisces and Venus enters Aquarius.
    const c = day(3);
    const unknown = PLANETS.filter((p) => !c.placements[p].known);
    expect(unknown).toEqual(['mercury', 'venus']);
  });
});

describe('charts from longitudes', () => {
  it('castChart and chartFromLongitudes run the same code', () => {
    const cast = castChart({ year: 1984, month: 11, day: 9, minute: 400, place: denver });
    const lons: Partial<Record<BodyId, number>> = {};
    for (const b of BODIES) lons[b] = cast.placements[b].lon;
    const retro = BODIES.filter((b) => cast.placements[b].retro);
    expect(chartFromLongitudes(lons, { utcMs: cast.utcMs, retro })).toEqual(cast);
  });

  it('whole-sign houses count from the rising sign', () => {
    const c = chartFromLongitudes({ asc: 359, sun: 1, moon: 329.9, mars: 359.5, venus: 185 });
    expect(c.placements.asc).toMatchObject({ sign: 'pisces', house: 1 });
    expect(c.placements.mars.house).toBe(1);
    expect(c.placements.sun.house).toBe(2);
    expect(c.placements.moon.house).toBe(12);
    expect(c.placements.venus.house).toBe(8);
    expect(c.ruler).toBe('neptune');
  });

  it('a body left out is at 0 Aries and unknown; angles need a known time', () => {
    const c = chartFromLongitudes({ sun: 100 });
    expect(c.timeKnown).toBe(false);
    expect(c.placements.moon).toMatchObject({ lon: 0, sign: 'aries', known: false, house: 0 });
    expect(c.elements).toEqual({ fire: 0, earth: 0, air: 0, water: 1 });
    const noTime = chartFromLongitudes({ sun: 100, asc: 10 }, { timeKnown: false });
    expect(noTime.placements.asc.known).toBe(false);
    expect(noTime.placements.sun.house).toBe(0);
    expect(noTime.ruler).toBeNull();
  });

  it('longitudes are wrapped into 0..360', () => {
    const c = chartFromLongitudes({ sun: -1, moon: 725 });
    expect(c.placements.sun).toMatchObject({ lon: 359, sign: 'pisces', degree: 29 });
    expect(c.placements.moon).toMatchObject({ lon: 5, sign: 'aries', degree: 5 });
  });

  it('counts elements and modes over the ten planets only', () => {
    const c = chartFromLongitudes({
      sun: 5, // aries: fire, cardinal
      moon: 35, // taurus: earth, fixed
      mercury: 65, // gemini: air, mutable
      venus: 95, // cancer: water, cardinal
      mars: 125, // leo: fire, fixed
      jupiter: 155, // virgo: earth, mutable
      saturn: 185, // libra: air, cardinal
      uranus: 215, // scorpio: water, fixed
      neptune: 245, // sagittarius: fire, mutable
      pluto: 275, // capricorn: earth, cardinal
      asc: 305,
      mc: 215,
      node: 5,
    });
    expect(c.elements).toEqual({ fire: 3, earth: 3, air: 2, water: 2 });
    expect(c.modes).toEqual({ cardinal: 4, fixed: 3, mutable: 3 });
    expect(c.dominant).toBe('fire');
  });

  it('a tie for the dominant element goes to the Sun, then the Moon, then the list order', () => {
    // Fire 2, water 2; the Sun is in fire.
    expect(chartFromLongitudes({ sun: 5, mars: 125, moon: 95, venus: 215 }).dominant).toBe('fire');
    // Earth 2, water 2; the Sun is in air, the Moon in water.
    expect(
      chartFromLongitudes({ sun: 65, moon: 95, venus: 215, mars: 35, jupiter: 155 }).dominant,
    ).toBe('water');
    // Earth 2, water 2; the Sun is in air and the Moon in fire: neither is among the tied.
    expect(
      chartFromLongitudes({
        sun: 65,
        moon: 5,
        mercury: 95,
        venus: 215,
        mars: 35,
        jupiter: 155,
      }).dominant,
    ).toBe('earth');
    // No tie: the largest count wins whatever the Sun says.
    expect(chartFromLongitudes({ sun: 5, moon: 35, mars: 40, venus: 45 }).dominant).toBe('earth');
  });

  it('marks retrograde only on planets that can be', () => {
    const c = chartFromLongitudes(
      { sun: 1, moon: 2, mercury: 3, node: 4 },
      { retro: ['sun', 'moon', 'mercury', 'node'] },
    );
    expect(BODIES.filter((b) => c.placements[b].retro)).toEqual(['mercury']);
  });
});

describe('speed', () => {
  it('a chart takes under 5 ms on average', () => {
    castChart({ year: 1950, month: 1, day: 1, minute: 600, place: denver });
    const t0 = performance.now();
    for (let i = 0; i < 100; i++) {
      castChart({
        year: 1901 + i * 2,
        month: 1 + (i % 12),
        day: 1 + (i % 28),
        minute: i % 4 === 0 ? null : i * 14,
        place: denver,
      });
    }
    expect((performance.now() - t0) / 100).toBeLessThan(5);
  });
});
