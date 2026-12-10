import { describe, expect, it } from 'vitest';
import { chartFromLongitudes } from '../astro';
import { fixturePeople } from '../sim/fixtures';
import { MAX_PEOPLE, PERSON_KINDS, type PersonChart } from '../sim/types';
import {
  ACTION_LABELS,
  ADD_LABEL,
  ADD_PLAYER_LABEL,
  canAdd,
  LIMIT_LINE,
  peopleRows,
  PERSON_ACTIONS,
  personActions,
  removeQuestion,
} from './peopleModel';

/** The fixtures, padded with copies of Sol up to `count` people. */
function crowd(count: number): PersonChart[] {
  const [juniper, sol] = fixturePeople() as [PersonChart, PersonChart];
  const out: PersonChart[] = [juniper];
  for (let i = 1; i < count; i++) {
    const kind = PERSON_KINDS[i % PERSON_KINDS.length] ?? 'friend';
    out.push({ ...sol, id: i + 3, slot: i, name: `Sol ${i}`, kind });
  }
  return out;
}

describe('the rows', () => {
  it('puts the player first, as YOU, then each person in order', () => {
    const rows = peopleRows(fixturePeople());
    expect(rows.map((r) => [r.id, r.name, r.you, r.slot])).toEqual([
      [0, 'Juniper', true, 0],
      [1, 'Sol', false, 1],
    ]);
    expect(rows[1]?.kind).toBe('partner');
  });

  it('carries the Sun, Moon and rising signs of each chart', () => {
    const [juniper, sol] = peopleRows(fixturePeople());
    expect([juniper?.sun, juniper?.moon, juniper?.rising]).toEqual([
      'cancer',
      'capricorn',
      'virgo',
    ]);
    expect([sol?.sun, sol?.moon, sol?.rising]).toEqual(['scorpio', 'aries', 'leo']);
  });

  it('leaves the rising sign out when the birth time is unknown', () => {
    const chart = chartFromLongitudes({ sun: 95, moon: 275 }, { utcMs: 0 });
    const [row] = peopleRows([{ id: 2, name: 'Ash', kind: 'family', slot: 1, chart }]);
    expect(row?.sun).toBe('cancer');
    expect(row?.moon).toBe('capricorn');
    expect(row?.rising).toBeNull();
  });

  it('is empty before there is a player', () => {
    expect(peopleRows([])).toEqual([]);
    expect(canAdd(0)).toBe(true);
  });
});

describe('the menu for one person', () => {
  it('offers the player their chart and EDIT only', () => {
    expect(personActions(0)).toEqual(['chart', 'edit']);
  });

  it('offers everyone else all four', () => {
    expect(personActions(1)).toEqual(['chart', 'pair', 'edit', 'delete']);
    expect(personActions(7)).toEqual([...PERSON_ACTIONS]);
  });

  it('labels every action', () => {
    expect(PERSON_ACTIONS.map((a) => ACTION_LABELS[a])).toEqual([
      'CHART',
      'THE TWO OF YOU',
      'EDIT',
      'DELETE',
    ]);
  });
});

describe('the limit of six', () => {
  it('has room up to five and none at six', () => {
    expect(canAdd(crowd(MAX_PEOPLE - 1).length)).toBe(true);
    expect(canAdd(crowd(MAX_PEOPLE).length)).toBe(false);
  });

  it('still lists all six, each with a slot of its own', () => {
    const rows = peopleRows(crowd(MAX_PEOPLE));
    expect(rows).toHaveLength(MAX_PEOPLE);
    expect(new Set(rows.map((r) => r.slot)).size).toBe(MAX_PEOPLE);
    expect(rows.filter((r) => r.you)).toHaveLength(1);
    expect(personActions(rows[5]?.id ?? -1)).toContain('delete');
  });
});

describe('the words', () => {
  it('follows the rules: plain, and nothing alarming', () => {
    const all = [ADD_LABEL, ADD_PLAYER_LABEL, LIMIT_LINE, removeQuestion('Sol')];
    for (const s of all) expect(s).not.toMatch(/!|forever|permanent|lost|cannot be undone/i);
    expect(removeQuestion('Sol')).toBe('Remove Sol and their lessons?');
    expect(LIMIT_LINE).toBe('Six charts is the limit for now.');
  });
});
