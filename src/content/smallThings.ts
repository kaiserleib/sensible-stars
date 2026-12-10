// STUB (T24). TODO(T24): write the 120 small things, 15 of each kind.
import { list, stub, table } from './stub';
import { SMALL_KINDS, type SmallThings } from './types';

export const SMALL_THINGS_PER_KIND = 15;

export const SMALL_THINGS: SmallThings = table(SMALL_KINDS, (kind) =>
  list(SMALL_THINGS_PER_KIND, (i) => stub(kind, 'small thing', i + 1)),
);
