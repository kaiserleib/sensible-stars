import { SearchMoonPhase } from 'astronomy-engine';
import { describe, expect, it } from 'vitest';
import { chartFromLongitudes } from './chart';
import { skyAt, skyOf } from './sky';
import { PLANETS } from './types';

describe('the Moon’s phase', () => {
  const phase = (elongation: number): number =>
    skyOf(chartFromLongitudes({ sun: 350, moon: 350 + elongation })).phase;

  it('all eight, each centred on its named point', () => {
    for (let k = 0; k < 8; k++) {
      expect(phase(k * 45)).toBe(k);
      expect(phase(k * 45 + 22.4)).toBe(k);
      expect(phase(k * 45 - 22.4)).toBe(k);
    }
    expect(phase(22.5)).toBe(1);
    expect(phase(337.5)).toBe(0);
  });

  it('a real full moon and a real last quarter', () => {
    const start = new Date(Date.UTC(2024, 0, 1));
    const full = skyAt(SearchMoonPhase(180, start, 40)!.date.getTime());
    expect(full.phase).toBe(4);
    expect(Math.abs(full.elongation - 180)).toBeLessThan(0.5);
    expect(skyAt(SearchMoonPhase(270, start, 40)!.date.getTime()).phase).toBe(6);
  });
});

describe('skyAt', () => {
  it('ten known planets, no houses, the instant kept', () => {
    const ms = Date.UTC(2023, 4, 1, 12);
    const sky = skyAt(ms);
    expect(sky.utcMs).toBe(ms);
    expect(Object.keys(sky.placements)).toEqual([...PLANETS]);
    for (const p of PLANETS) {
      expect(sky.placements[p]).toMatchObject({ body: p, known: true, house: 0 });
    }
    // 1 May 2023: the Sun is in Taurus, and Mercury is retrograde (21 April to 15 May).
    expect(sky.placements.sun.sign).toBe('taurus');
    expect(sky.placements.mercury.retro).toBe(true);
    expect(sky.placements.venus.retro).toBe(false);
    expect(skyAt(ms)).toEqual(sky);
  });
});
