// STUB (T22). TODO(T22): write the synastry readings for every pair with the Sun or the
// Moon in it (15 pairs, two tones). Keys are `synKey` order: the earlier body first.
import { stubSynastry } from './synastryStub';
import type { SynastryReadings } from './types';

export const SYNASTRY_A: SynastryReadings = stubSynastry([
  'sun-sun',
  'sun-moon',
  'sun-mercury',
  'sun-venus',
  'sun-mars',
  'sun-jupiter',
  'sun-saturn',
  'sun-asc',
  'moon-moon',
  'moon-mercury',
  'moon-venus',
  'moon-mars',
  'moon-jupiter',
  'moon-saturn',
  'moon-asc',
]);
