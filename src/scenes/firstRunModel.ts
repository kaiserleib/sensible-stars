// The first run after the chart, as data: which card each saved step shows and every word
// on it (docs/design.md → "The first run"). Pure. Vesper's rules bind these lines, and
// `firstRunModel.test.ts` holds them to her line limit and the cards to their widths.
import type { FirstRunStep } from '../meta';

/** A step with a card of its own; `done` has none. */
export type FirstRunCardStep = Exclude<FirstRunStep, 'done'>;

export type FirstRunButtonId =
  'read' | 'try' | 'next' | 'skip' | 'add' | 'notnow' | 'write' | 'later';

export interface FirstRunButton {
  id: FirstRunButtonId;
  label: string;
  /** Drawn without a plate, dim: there, and easy to leave alone. */
  quiet?: boolean;
}

export interface FirstRunCard {
  heading: string;
  /** "1 OF 3" on a tour card, otherwise empty. */
  count: string;
  /** What Vesper says, in her bubble. */
  vesper: string;
  mood: 'calm' | 'pleased' | 'thinking';
  /** The paper card: a small label and two or three short lines. */
  label: string;
  /** A small sprite beside the label. */
  icon: string;
  lines: readonly string[];
  /** One dim line under the card, or empty. */
  note: string;
  /** Top to bottom; the first is the one focused. */
  buttons: readonly FirstRunButton[];
}

export const TOUR_STEPS = ['tour.journal', 'tour.people', 'tour.learn'] as const;
export type TourStep = (typeof TOUR_STEPS)[number];

export function isTourStep(step: FirstRunStep): step is TourStep {
  return (TOUR_STEPS as readonly string[]).includes(step);
}

/** "2 OF 3" for a tour card. */
export function tourCount(step: TourStep): string {
  return `${TOUR_STEPS.indexOf(step) + 1} OF ${TOUR_STEPS.length}`;
}

const TOUR_HEADING = 'A QUICK TOUR';
const TOUR_BUTTONS: readonly FirstRunButton[] = [
  { id: 'try', label: 'TRY IT' },
  { id: 'next', label: 'NEXT' },
  { id: 'skip', label: 'SKIP THE TOUR', quiet: true },
];

type Fixed = Omit<FirstRunCard, 'count'>;

/** Every card but the prompt on the last one, which is tonight's own. */
export const FIRST_RUN_CARDS: Readonly<Record<FirstRunCardStep, Fixed>> = {
  reading: {
    heading: "TODAY'S READING",
    vesper: 'Your chart is drawn. Now, what the sky is doing for you today.',
    mood: 'pleased',
    label: 'WHAT IS IN IT',
    icon: 'icon_moon4',
    lines: [
      'Where the Moon is tonight.',
      'What is passing over your chart.',
      'A sentence to say, and one small thing to do.',
    ],
    note: '',
    buttons: [{ id: 'read', label: 'READ IT' }],
  },
  'tour.journal': {
    heading: TOUR_HEADING,
    vesper: 'I set the question and then I look the other way. The page is yours.',
    mood: 'calm',
    label: 'THE JOURNAL',
    icon: 'icon_quill',
    lines: [
      'One page a night.',
      'The sky gives you a prompt to start from.',
      'Private to this device. Nobody reads it.',
    ],
    note: '',
    buttons: TOUR_BUTTONS,
  },
  'tour.people': {
    heading: TOUR_HEADING,
    vesper: 'Charts are better in company. Bring someone, and I will read the two of you.',
    mood: 'pleased',
    label: 'PEOPLE',
    icon: 'icon_partner',
    lines: [
      'Add a partner, a friend, someone in the family.',
      'See the two charts together, and where they meet.',
      'A chart explains a style. It is never a verdict.',
    ],
    note: '',
    buttons: TOUR_BUTTONS,
  },
  'tour.learn': {
    heading: TOUR_HEADING,
    vesper: 'If you would like to read a chart yourself, I teach. Slowly, and with tea.',
    mood: 'thinking',
    label: 'LEARN',
    icon: 'icon_s5',
    lines: [
      'Short lessons on your own chart and the zodiac.',
      'A few minutes at a time.',
      'No schedule. They are there whenever you want them.',
    ],
    note: '',
    buttons: TOUR_BUTTONS,
  },
  add: {
    heading: 'ADD SOMEONE',
    vesper: 'Who would you like to see beside you?',
    mood: 'calm',
    label: 'THE TWO OF YOU',
    icon: 'icon_friend',
    lines: [
      'A partner, a friend, someone in the family.',
      'I need the day and the place they were born. The hour helps, if you know it.',
      'PEOPLE has room for them later, too.',
    ],
    note: '',
    buttons: [
      { id: 'add', label: 'ADD SOMEONE' },
      { id: 'notnow', label: 'NOT NOW' },
    ],
  },
  page: {
    heading: "TONIGHT'S PAGE",
    vesper: "One last thing. Tonight's page has a question on it for you.",
    mood: 'calm',
    label: "TONIGHT'S PROMPT",
    icon: 'icon_quill',
    lines: [],
    note: 'It keeps until bedtime. JOURNAL has it whenever you are ready.',
    buttons: [
      { id: 'write', label: 'WRITE NOW' },
      { id: 'later', label: 'LATER TONIGHT' },
    ],
  },
};

/** The card for a step. `prompt` is tonight's journal prompt, shown on the last card. */
export function firstRunCard(step: FirstRunCardStep, prompt = ''): FirstRunCard {
  const c = FIRST_RUN_CARDS[step];
  return {
    ...c,
    count: isTourStep(step) ? tourCount(step) : '',
    lines: step === 'page' ? [prompt] : c.lines,
  };
}

/** What a button does: stay and show the saved step, or leave for another screen. */
export type FirstRunGo =
  'stay' | 'reading' | 'journal' | 'people' | 'course' | 'form' | 'page' | 'title';

export interface FirstRunMove {
  /** The step to save before anything else happens; null leaves it for the caller. */
  save: FirstRunStep | null;
  go: FirstRunGo;
}

const TRY: Readonly<Record<TourStep, FirstRunGo>> = {
  'tour.journal': 'journal',
  'tour.people': 'people',
  'tour.learn': 'course',
};

const AFTER_TOUR: Readonly<Record<TourStep, FirstRunStep>> = {
  'tour.journal': 'tour.people',
  'tour.people': 'tour.learn',
  'tour.learn': 'add',
};

/**
 * What a card's button does. TRY IT saves the next step before it leaves, so coming back
 * continues with the next card; SKIP THE TOUR goes to "add someone"; both answers on the
 * last card end the first run (LATER TONIGHT through `leavePageForLater`, which also dots
 * the title's JOURNAL, so its `save` is null). null: the card has no such button.
 */
export function firstRunMove(step: FirstRunCardStep, id: FirstRunButtonId): FirstRunMove | null {
  if (step === 'reading') return id === 'read' ? { save: null, go: 'reading' } : null;
  if (isTourStep(step)) {
    if (id === 'try') return { save: AFTER_TOUR[step], go: TRY[step] };
    if (id === 'next') return { save: AFTER_TOUR[step], go: 'stay' };
    if (id === 'skip') return { save: 'add', go: 'stay' };
    return null;
  }
  if (step === 'add') {
    if (id === 'add') return { save: 'page', go: 'form' };
    if (id === 'notnow') return { save: 'page', go: 'stay' };
    return null;
  }
  if (id === 'write') return { save: 'done', go: 'page' };
  if (id === 'later') return { save: null, go: 'title' };
  return null;
}
