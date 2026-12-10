// STUB (T16). TODO(T16): write the twelve house texts and the ten planet phrases.
import { PLANETS } from '../../astro/types';
import { list, stub, table } from '../stub';
import type { HouseReadings } from '../types';

export const HOUSES: HouseReadings = {
  houses: list(12, (i) => ({
    affirmation: stub('house', i + 1, 'affirmation'),
    smallThing: stub('house', i + 1, 'small thing'),
  })),
  inHouse: table(PLANETS, (planet) => stub(planet, 'goes into')),
};
