// What the About screen says (docs/design.md → "Screens and flow" → About), in Vesper's
// voice. Pure text, so a test can hold it to her rules.
import game from '../../game.config.json';
import type { ConfirmStep } from '../ui/settings';

export interface AboutSection {
  heading: string;
  paragraphs: readonly string[];
}

/** Verbatim from the design: the one line on this screen that must never be reworded. */
export const WHERE_TO_TURN =
  'If you are in danger or thinking of harming yourself, call your local emergency number. In the US, call or text 988.';

/** The three honesty statements: what is astronomy, what is tradition, what the advice is. */
export const HONESTY = {
  astronomy:
    'The positions are astronomy. Where the Sun, the Moon and the planets stood when you were born is worked out, not guessed.',
  tradition:
    'The meanings are tradition. They are what astrologers have said about those positions for a very long time. I pass them on as a style, never as a rule.',
  advice:
    'The advice is the kind that helps anyone: sleep, a walk, a glass of water, a kind word, an honest question. It works under any sky.',
} as const;

export const NOT_MEDICAL =
  'This is not medical advice, and it is not therapy. I am a moth with a library, not a doctor.';

export const PRIVACY_LINE =
  'Nothing leaves this device. Your people, your progress and your journal are kept here and nowhere else.';

export function aboutSections(name: string, version: string): AboutSection[] {
  return [
    {
      heading: 'WHAT THIS IS',
      paragraphs: [
        'A birth-chart calculator with a course on top, and me to read it with you.',
        HONESTY.astronomy,
        HONESTY.tradition,
        HONESTY.advice,
      ],
    },
    {
      heading: 'WHAT IT IS NOT',
      paragraphs: [
        NOT_MEDICAL,
        'Nothing here says what is coming, and nothing here passes judgement on you or on the people you love.',
        'A chart describes a style. It does not excuse how anyone behaves, and it is no reason to put up with being treated badly.',
      ],
    },
    {
      heading: 'WHERE TO TURN',
      paragraphs: [
        WHERE_TO_TURN,
        'If it is heavy but not urgent, tell one person you trust how things really are. A doctor or a counsellor is a good person to tell.',
      ],
    },
    {
      heading: 'YOUR PRIVACY',
      paragraphs: [
        PRIVACY_LINE,
        'Nobody reads your journal. Not me, not anyone. There are no accounts, and nothing is sent anywhere.',
      ],
    },
    {
      heading: 'CREDITS',
      paragraphs: [
        'Planet positions: astronomy-engine by Don Cross, MIT licence.',
        'Cities: GeoNames, CC BY 4.0.',
        `Made by ${game.publisher}.`,
      ],
    },
    {
      heading: 'VERSION',
      paragraphs: [`${name} ${version}`],
    },
  ];
}

/**
 * START OVER, at the very end of the text, under a heading of its own: the same wipe as
 * Settings' DELETE EVERYTHING, asked once. It names everything that goes.
 */
export const START_OVER = {
  heading: 'START OVER',
  about: 'Clear this device and meet me again, from the first evening.',
  button: 'START OVER',
  confirm: {
    title: 'START OVER?',
    body: "This removes your chart, your people, your progress and your journal from this device. It can't be undone.",
    keep: 'KEEP',
    go: 'START OVER',
  } satisfies ConfirmStep,
} as const;

export type AboutRow =
  | { kind: 'heading'; text: string }
  | { kind: 'text'; text: string }
  | { kind: 'gap' }
  /** A button in the text: START OVER. */
  | { kind: 'action'; id: 'startover'; text: string };

/** The rows that follow the sections: the START OVER heading, its one line, its button. */
export function startOverRows(wrap: (text: string) => readonly string[]): AboutRow[] {
  const out: AboutRow[] = [
    { kind: 'gap' },
    { kind: 'gap' },
    { kind: 'heading', text: START_OVER.heading },
  ];
  for (const line of wrap(START_OVER.about)) out.push({ kind: 'text', text: line });
  out.push({ kind: 'gap' }, { kind: 'action', id: 'startover', text: START_OVER.button });
  return out;
}

/** The sections as rows of one line each; `wrap` breaks a paragraph into lines. */
export function aboutRows(
  sections: readonly AboutSection[],
  wrap: (text: string) => readonly string[],
): AboutRow[] {
  const out: AboutRow[] = [];
  sections.forEach((s, i) => {
    if (i > 0) out.push({ kind: 'gap' });
    out.push({ kind: 'heading', text: s.heading });
    s.paragraphs.forEach((p, j) => {
      if (j > 0) out.push({ kind: 'gap' });
      for (const line of wrap(p)) out.push({ kind: 'text', text: line });
    });
  });
  return out;
}
