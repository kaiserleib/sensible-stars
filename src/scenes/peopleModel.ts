// What the People screen lists and offers, with no drawing: PeopleScene lays these out.
import type { SignId } from '../astro/types';
import { MAX_PEOPLE, type PersonChart, type PersonKind } from '../sim/types';

export interface PersonRow {
  id: number;
  /** Index into `SLOT_TINTS`. */
  slot: number;
  name: string;
  /** The player: shown as "YOU" where the others have a kind icon. */
  you: boolean;
  kind: PersonKind;
  /** null when the sign can't be trusted without a birth time; then no glyph is drawn. */
  sun: SignId | null;
  moon: SignId | null;
  rising: SignId | null;
}

export const PERSON_ACTIONS = ['chart', 'pair', 'edit', 'delete'] as const;
export type PersonAction = (typeof PERSON_ACTIONS)[number];

export const ACTION_LABELS: Readonly<Record<PersonAction, string>> = {
  chart: 'CHART',
  pair: 'THE TWO OF YOU',
  edit: 'EDIT',
  delete: 'DELETE',
};

export const ADD_LABEL = 'ADD SOMEONE';
/** Before onboarding has made a player (dev flags can land here), ADD makes the player. */
export const ADD_PLAYER_LABEL = 'ADD YOUR CHART';
export const LIMIT_LINE = 'Six charts is the limit for now.';

/** One row per chart, in the order given (`peopleCharts()` puts the player first). */
export function peopleRows(charts: readonly PersonChart[]): PersonRow[] {
  return charts.map((p) => {
    const at = p.chart.placements;
    return {
      id: p.id,
      slot: p.slot,
      name: p.name,
      you: p.id === 0,
      kind: p.kind,
      sun: at.sun.known ? at.sun.sign : null,
      moon: at.moon.known ? at.moon.sign : null,
      rising: at.asc.known ? at.asc.sign : null,
    };
  });
}

/** The player has no pair with themselves and can't be removed. */
export function personActions(id: number): PersonAction[] {
  return id === 0 ? ['chart', 'edit'] : ['chart', 'pair', 'edit', 'delete'];
}

export function canAdd(count: number): boolean {
  return count < MAX_PEOPLE;
}

export function removeQuestion(name: string): string {
  return `Remove ${name} and their lessons?`;
}
