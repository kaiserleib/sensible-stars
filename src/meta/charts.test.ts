import { afterEach, describe, expect, it } from 'vitest';
import { castChart, type Birth } from '../astro';
import type { Person } from '../sim/types';
import { castPeople, clearChartCache } from './charts';

const PLACE = { name: 'Helena, MT', lat: 46.59, lon: -112.04, tz: 'America/Denver', offsetMin: 0 };

function birth(over: Partial<Birth> = {}): Birth {
  return { year: 1990, month: 7, day: 4, minute: 615, place: { ...PLACE }, ...over };
}

const juniper: Person = { id: 0, name: 'Juniper', kind: 'friend', birth: birth() };
const sol: Person = { id: 4, name: 'Sol', kind: 'partner', birth: birth({ year: 1988 }) };

afterEach(() => clearChartCache());

describe('castPeople', () => {
  it('casts everyone, in order, with the slot as the index', () => {
    const out = castPeople([juniper, sol]);
    expect(out.map((p) => [p.id, p.name, p.kind, p.slot])).toEqual([
      [0, 'Juniper', 'friend', 0],
      [4, 'Sol', 'partner', 1],
    ]);
    expect(out[0]?.chart).toEqual(castChart(juniper.birth));
    expect(out[1]?.chart).toEqual(castChart(sol.birth));
    expect(castPeople([])).toEqual([]);
  });

  it('hands back the same array for the same people', () => {
    const list = [juniper, sol];
    expect(castPeople(list)).toBe(castPeople(list));
  });

  it('keeps a chart across a rename and a reorder', () => {
    const before = castPeople([juniper, sol]);
    const after = castPeople([{ ...juniper, name: 'June' }, sol]);
    expect(after[0]?.name).toBe('June');
    expect(after[0]?.chart).toBe(before[0]?.chart);
    expect(after[1]?.chart).toBe(before[1]?.chart);
    const moved = castPeople([juniper]);
    expect(moved[0]?.chart).toBe(before[0]?.chart);
  });

  it("casts again when a person's birth changes, and only theirs", () => {
    const before = castPeople([juniper, sol]);
    const edited = { ...sol, birth: birth({ year: 1988, minute: null }) };
    const after = castPeople([juniper, edited]);
    expect(after[0]?.chart).toBe(before[0]?.chart);
    expect(after[1]?.chart).not.toBe(before[1]?.chart);
    expect(after[1]?.chart.timeKnown).toBe(false);
    expect(after[1]?.chart).toEqual(castChart(edited.birth));
  });

  it('forgets a deleted person', () => {
    const before = castPeople([juniper, sol]);
    castPeople([juniper]);
    expect(castPeople([juniper, sol])[1]?.chart).not.toBe(before[1]?.chart);
  });
});
