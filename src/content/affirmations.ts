// STUB (T24). TODO(T24): write the 96 affirmations, 24 for each element.
import { ELEMENTS } from '../astro/types';
import { list, stub, table } from './stub';
import type { Affirmations } from './types';

export const AFFIRMATIONS_PER_ELEMENT = 24;

export const AFFIRMATIONS: Affirmations = table(ELEMENTS, (el) =>
  list(AFFIRMATIONS_PER_ELEMENT, (i) => stub(el, 'affirmation', i + 1)),
);
