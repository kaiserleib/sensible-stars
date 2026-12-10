// Everyone's chart, the player first. Casting is the expensive part, so a chart is cast
// once per birth and kept until that person's birth changes or they are deleted.
import { castChart, type Chart } from '../astro';
import type { Person, PersonChart } from '../sim/types';
import { birthKey } from './schema';

const cast = new Map<number, { key: string; chart: Chart }>();
let lastPeople: readonly Person[] | null = null;
let lastCharts: PersonChart[] = [];

/**
 * The charts of `people`, in order; `slot` is the index in `people`. The same array comes
 * back until the people change, so treat it as read-only.
 */
export function castPeople(people: readonly Person[]): PersonChart[] {
  if (people === lastPeople) return lastCharts;
  const out: PersonChart[] = [];
  for (let slot = 0; slot < people.length; slot++) {
    const p = people[slot] as Person;
    const key = birthKey(p.birth);
    let hit = cast.get(p.id);
    if (!hit || hit.key !== key) {
      hit = { key, chart: castChart(p.birth) };
      cast.set(p.id, hit);
    }
    out.push({ id: p.id, name: p.name, kind: p.kind, slot, chart: hit.chart });
  }
  for (const id of cast.keys()) if (!people.some((p) => p.id === id)) cast.delete(id);
  lastPeople = people;
  lastCharts = out;
  return out;
}

/** Forgets every cast chart (tests). */
export function clearChartCache(): void {
  cast.clear();
  lastPeople = null;
  lastCharts = [];
}
