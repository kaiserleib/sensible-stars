// The 36 synastry readings, in two halves so two tickets can write them at once:
// synastryA.ts (T22: pairs with the Sun or Moon) and synastryB.ts (T23: the rest).
import { SYNASTRY_A } from './synastryA';
import { SYNASTRY_B } from './synastryB';
import type { SynastryReadings } from './types';

export const SYNASTRY: SynastryReadings = { ...SYNASTRY_A, ...SYNASTRY_B };
