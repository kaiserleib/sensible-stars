// STUB (T16). TODO(T16): write the ten sky facts (retrogrades, returns, eclipses...).
import { list, stub } from './stub';
import type { SkyFact } from './types';

export const SKY_FACTS: readonly SkyFact[] = list(10, (i) => ({
  title: stub('sky fact', i),
  body: stub('sky fact', i, 'body'),
  ask: stub('sky fact', i, 'question'),
  right: stub('sky fact', i, 'right'),
  wrong: [
    stub('sky fact', i, 'wrong 1'),
    stub('sky fact', i, 'wrong 2'),
    stub('sky fact', i, 'wrong 3'),
  ],
  why: stub('sky fact', i, 'why'),
}));
