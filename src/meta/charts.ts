// STUB (T05): everyone's chart, the player first. TODO(T05): cast the saved people's
// births with `castChart` once, and cache until a birth changes.
import { fixturePeople } from '../sim/fixtures';
import type { PersonChart } from '../sim/types';

export function peopleCharts(): PersonChart[] {
  return fixturePeople();
}
