// STUB (T16). TODO(T16): write the zodiac teach cards.
import { ASPECTS, ELEMENTS, MODES, PLANETS, SIGNS } from '../astro/types';
import { list, stub, table } from './stub';
import type { TeachCards } from './types';

export const TEACH: TeachCards = {
  sign: table(SIGNS, (sign) => ({ body: stub(sign, 'teach card') })),
  element: table(ELEMENTS, (el) => ({ body: stub(el, 'signs teach card') })),
  mode: table(MODES, (mode) => ({ body: stub(mode, 'signs teach card') })),
  planet: table([...PLANETS, 'asc'] as const, (body) => ({ body: stub(body, 'teach card') })),
  houses: list(4, (i) => ({ body: stub('houses', i * 3 + 1, 'to', i * 3 + 3, 'teach card') })),
  aspect: table(ASPECTS, (kind) => ({ body: stub(kind, 'teach card') })),
};
