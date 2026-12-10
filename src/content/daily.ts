// STUB (T24). TODO(T24): write the daily sky: Moon moods, phase notes, transit lines,
// quiet-sky lines and the retrograde notes.
import { SIGNS, TRANSIT_PLANETS } from '../astro/types';
import { list, stub, table } from './stub';
import type { DailyText } from './types';

export const DAILY: DailyText = {
  moon: table(SIGNS, (sign) => ({ mood: stub('moon in', sign, 'mood') })),
  phases: list(8, (i) => ({ name: stub('phase', i), note: stub('phase', i, 'note') })),
  transit: table(TRANSIT_PLANETS, (planet) => ({
    easy: { tradition: stub(planet, 'easy transit to your {natal}') },
    hard: { tradition: stub(planet, 'hard transit to your {natal}') },
  })),
  quiet: list(6, (i) => stub('quiet sky', i + 1)),
  retro: {
    mercury: stub('mercury retrograde note'),
    venus: stub('venus retrograde note'),
    mars: stub('mars retrograde note'),
  },
};
