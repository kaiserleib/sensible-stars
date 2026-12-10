// STUB (T13). TODO(T13): write the Sun, Moon and rising readings (docs/design.md → "The
// tables"). Mercury, Venus and Mars live in innerPersonal.ts (T14): leave that import alone.
import { SIGNS } from '../../astro/types';
import { stub, table } from '../stub';
import type { InnerBodyId, InnerReading, InnerReadings } from '../types';
import { INNER_PERSONAL } from './innerPersonal';

/** The wave-0 stand-in for one body's twelve readings. */
function stubInner(body: InnerBodyId): Record<(typeof SIGNS)[number], InnerReading> {
  return table(SIGNS, (sign) => ({
    short: stub(body, 'in', sign, 'short'),
    tradition: stub(body, 'in', sign, 'tradition'),
    traditionOther: stub(body, 'in', sign, 'tradition about {name}'),
    affirmation: stub(body, 'in', sign, 'affirmation'),
    smallThing: stub(body, 'in', sign, 'small thing'),
    care: stub(body, 'in', sign, 'care for {name}'),
  }));
}

export const INNER: InnerReadings = {
  sun: stubInner('sun'),
  moon: stubInner('moon'),
  asc: stubInner('asc'),
  ...INNER_PERSONAL,
};
