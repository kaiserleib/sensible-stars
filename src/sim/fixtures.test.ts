import { describe, expect, it } from 'vitest';
import { synastry, transits } from '../astro';
import { SIGNS } from '../astro/types';
import { fixtureCheckpoint, fixturePeople, fixtureSky, fixtureSpec } from './fixtures';

describe('fixtures', () => {
  it('two people with full charts and several natal aspects each', () => {
    const [juniper, sol] = fixturePeople();
    expect([juniper?.id, juniper?.name, juniper?.slot]).toEqual([0, 'Juniper', 0]);
    expect([sol?.id, sol?.name, sol?.kind, sol?.slot]).toEqual([1, 'Sol', 'partner', 1]);
    for (const p of [juniper!, sol!]) {
      expect(p.chart.timeKnown).toBe(true);
      expect(Object.values(p.chart.placements).every((pl) => pl.known)).toBe(true);
      expect(p.chart.aspects.length).toBeGreaterThanOrEqual(4);
      expect(p.chart.ruler).not.toBeNull();
    }
    expect(juniper!.chart.placements.sun.sign).toBe('cancer');
    expect(juniper!.chart.placements.asc.sign).toBe('virgo');
    expect(juniper!.chart.placements.sun.house).toBe(11);
  });

  it('the pair has five synastry aspects in orb', () => {
    const [juniper, sol] = fixturePeople();
    const list = synastry(juniper!.chart, sol!.chart);
    expect(list).toHaveLength(5);
    expect(list.every((a) => a.orb <= 6 && a.weight > 0)).toBe(true);
    expect(list.some((a) => a.tone === 'hard') && list.some((a) => a.tone === 'easy')).toBe(true);
  });

  it('the sky has a transit to the player, a phase and a retrograde', () => {
    const sky = fixtureSky();
    expect(sky.phase).toBe(3);
    expect(sky.placements.mercury.retro).toBe(true);
    expect(transits(sky, fixturePeople()[0]!.chart)[0]).toMatchObject({
      planet: 'sun',
      natal: 'sun',
      kind: 'conjunction',
    });
  });

  it('a lesson and a Checkpoint over the twelve element items', () => {
    const lesson = fixtureSpec();
    expect(lesson).toMatchObject({ kind: 'lesson', questions: 10, strikes: 0, review: [] });
    expect(lesson.pool).toEqual(SIGNS.map((s) => `z.element.${s}`));
    expect(lesson.groups).toHaveLength(4);
    const cp = fixtureCheckpoint();
    expect(cp).toMatchObject({ kind: 'checkpoint', questions: 12, strikes: 3, groups: [] });
    expect(cp.pool).toEqual(lesson.pool);
  });
});
