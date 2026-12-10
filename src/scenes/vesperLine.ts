// Vesper outside a reading: scenes draw her themselves and pick her words here, so she
// never says the same line twice running from one set. Presentation only: its rng is
// its own and never the sim's.
import type { VesperSet } from '../content/types';
import { pickLineAvoiding } from '../content/vesper';
import { createRng, randomSeedString } from '../engine/rng';

const rng = createRng(`${randomSeedString()}#vesper`);
const last = new Map<VesperSet, string>();

export function vesperLine(set: VesperSet): string {
  const line = pickLineAvoiding(set, rng, last.get(set));
  last.set(set, line);
  return line;
}
