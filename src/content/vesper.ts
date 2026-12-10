// STUB (T25). TODO(T25): write Vesper's lines (docs/design.md → "Vesper" has the counts).
import type { Rng } from '../engine/rng';
import { list, stub, table } from './stub';
import { VESPER_SETS, type VesperLines, type VesperSet } from './types';

export const VESPER: VesperLines = table(VESPER_SETS, (set) =>
  list(2, (i) => stub('vesper', set, i + 1)),
);

/** One line of a set. `rng` is the caller's: `world.rng` in the sim, a presentation rng in menus. */
export function pickLine(set: VesperSet, rng: Rng): string {
  return rng.pick(VESPER[set]);
}
