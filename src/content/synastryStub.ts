// STUB helper for synastryA.ts and synastryB.ts; deleted with `stub.ts` once both are written.
import type { Tone } from '../astro/types';
import { stub } from './stub';
import type { SynastryReading, SynastryReadings } from './types';

function reading(key: string, tone: Tone): SynastryReading {
  return {
    tradition: stub(key, tone, 'tradition'),
    affirmation: stub(key, tone, 'affirmation'),
    smallThing: stub(key, tone, 'small thing'),
    move: stub(key, tone, 'move'),
  };
}

export function stubSynastry(keys: readonly string[]): SynastryReadings {
  const out: Record<string, Record<Tone, SynastryReading>> = {};
  for (const key of keys) out[key] = { easy: reading(key, 'easy'), hard: reading(key, 'hard') };
  return out;
}
