// STUB (T14). TODO(T14): write the Mercury, Venus and Mars readings (docs/design.md →
// "The tables"). `readings/inner.ts` spreads this into `INNER`.
import { SIGNS, type SignId } from '../../astro/types';
import { stub, table } from '../stub';
import type { InnerReading } from '../types';

const PERSONAL = ['mercury', 'venus', 'mars'] as const;

export const INNER_PERSONAL: Readonly<
  Record<(typeof PERSONAL)[number], Readonly<Record<SignId, InnerReading>>>
> = table(PERSONAL, (body) =>
  table(SIGNS, (sign) => ({
    short: stub(body, 'in', sign, 'short'),
    tradition: stub(body, 'in', sign, 'tradition'),
    traditionOther: stub(body, 'in', sign, 'tradition about {name}'),
    affirmation: stub(body, 'in', sign, 'affirmation'),
    smallThing: stub(body, 'in', sign, 'small thing'),
    care: stub(body, 'in', sign, 'care for {name}'),
  })),
);
