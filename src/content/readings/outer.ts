// STUB (T15). TODO(T15): write the 60 outer readings (docs/design.md → "The tables").
import { SIGNS } from '../../astro/types';
import { stub, table } from '../stub';
import { OUTER_BODIES, type OuterReadings } from '../types';

export const OUTER: OuterReadings = table(OUTER_BODIES, (body) =>
  table(SIGNS, (sign) => ({
    short: stub(body, 'in', sign, 'short'),
    tradition: stub(body, 'in', sign, 'tradition'),
    affirmation: stub(body, 'in', sign, 'affirmation'),
    smallThing: stub(body, 'in', sign, 'small thing'),
  })),
);
