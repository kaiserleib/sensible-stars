// STUB (T38). TODO(T38): write the journal's prompts and lines (docs/design.md → "The
// journal"). The shape is this file's own; `tests/content-journal.test.ts` (T38) checks it.
import { SIGNS, type SignId } from '../astro/types';
import { list, stub, table } from './stub';

/** The Moon's eight phases in four groups: phases 0-1, 2-3, 4-5, 6-7. */
export const PHASE_GROUPS = ['new', 'waxing', 'full', 'waning'] as const;
export type PhaseGroup = (typeof PHASE_GROUPS)[number];

export function phaseGroup(phase: number): PhaseGroup {
  return PHASE_GROUPS[Math.floor((((phase % 8) + 8) % 8) / 2)] as PhaseGroup;
}

export const WEATHER_COUNT = 5;

export interface JournalText {
  /** Twelve prompts for each phase group. A prompt's id is `phase.<group>.<index>`. */
  phase: Readonly<Record<PhaseGroup, readonly string[]>>;
  /** Three prompts for each natal Moon sign. A prompt's id is `moon.<sign>.<index>`. */
  moon: Readonly<Record<SignId, readonly string[]>>;
  /** The five kinds of weather inside, by index: clear, breezy, cloudy, rain, storm. */
  weather: readonly string[];
  /** Vesper's line after each is picked. */
  weatherLine: readonly string[];
  /** The breathing: on the in-breath, on the out-breath, at the end. */
  breath: readonly [string, string, string];
  /** Vesper when the breathing is skipped. */
  skipLine: string;
  vesper: {
    /** The page opens. */
    start: readonly string[];
    /** A page is saved. */
    done: readonly string[];
    /** NOT TONIGHT. */
    notTonight: readonly string[];
    /** DONE on an empty page. */
    empty: readonly string[];
  };
}

export const JOURNAL_TEXT: JournalText = {
  phase: table(PHASE_GROUPS, (group) => list(12, (i) => stub(group, 'moon prompt', i + 1))),
  moon: table(SIGNS, (sign) => list(3, (i) => stub('moon in', sign, 'prompt', i + 1))),
  weather: ['Clear', 'Breezy', 'Cloudy', 'Rain', 'Storm'],
  weatherLine: list(WEATHER_COUNT, (i) => stub('weather line', i)),
  breath: [stub('breathe in'), stub('breathe out'), stub('breathing done')],
  skipLine: stub('breathing skipped'),
  vesper: {
    start: list(2, (i) => stub('journal start', i + 1)),
    done: list(2, (i) => stub('journal done', i + 1)),
    notTonight: list(2, (i) => stub('journal not tonight', i + 1)),
    empty: list(2, (i) => stub('journal empty page', i + 1)),
  },
};
