// The journal's words (docs/design.md → "The journal"): 84 prompts, the breathing, the
// weather inside, and Vesper's few lines around the page. `tests/content-journal.test.ts`
// checks the shape and the rules a machine can check.
import type { SignId } from '../astro/types';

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

// A group covers two phases (new and crescent, full and just past it), so a prompt that
// mentions the Moon describes her loosely: "young", "growing", "bright", "thinning".
export const JOURNAL_TEXT: JournalText = {
  phase: {
    new: [
      'The Moon is young tonight. What is one small thing you would like to begin?',
      'What do you want a little more of in your days, and where could ten minutes of it fit?',
      'If tomorrow had one intention, small enough to keep, what would you like it to be?',
      'What are you curious about lately that you have not made time for?',
      'What would you try if nobody needed you to be good at it?',
      'What is the smallest first step on something you keep meaning to start?',
      'If this week had one word to steer by, what word would you choose?',
      'What is one thing you would like to say yes to more often?',
      'Who would you like to see more of, and what is one easy way to make that happen?',
      'What would a gentle start to your morning look like tomorrow, in its first ten minutes?',
      'What is something you used to enjoy that you might like to pick up again?',
      'Picture a month from now. What one small thing would you like to be able to say you tried?',
    ],
    waxing: [
      'The Moon is growing tonight. What in your life is growing too, even slowly?',
      'What is something you did well today, however small it looks from outside?',
      'What are you working at lately that nobody else sees?',
      'What help could you ask for this week, and who is one person you could ask?',
      'What is harder for you than it looks right now, and what would make it one notch easier?',
      'What can you do now that you could not do a year ago?',
      'Where have you kept going lately when stopping would have been easier?',
      'What is one thing you are learning, and which part of it is starting to make sense?',
      'Half done still counts. What is half done that you can be pleased about tonight?',
      'What would you say to a friend who had put in the effort you put in this week?',
      'What pace could you keep up for a month without wearing yourself thin?',
      'What is taking shape that you would like to protect a little time for?',
    ],
    full: [
      'The Moon is bright tonight. What are three good things from your day, however small?',
      'Who are you grateful to tonight, and what exactly did they do?',
      'What feels loud tonight, and where in your body do you feel it?',
      'What did you notice today that you would usually walk past?',
      "If you had to name tonight's feeling in one plain word, what would the word be?",
      'What did your senses bring you today: one thing seen, one heard, one tasted or touched?',
      'What ordinary thing within reach of you right now are you glad to have?',
      'Which moment of today was the easiest one for you to be in?',
      'What is your body telling you tonight, from the top of your head down to your feet?',
      'What in your life is going quietly well and rarely gets a mention?',
      'If a worry is up with you tonight, what is the evidence for it, and what is a kinder reading?',
      'What would you see if you looked at today the way a kind stranger would?',
    ],
    waning: [
      'The Moon gives back a little light each night now. What can you put down tonight?',
      'What on your list can wait until next week without anything breaking?',
      'What do you forgive yourself for today, as you would forgive a friend?',
      'What is one thing you could do tonight that tomorrow-you will thank you for?',
      'What are you done with for today, whether or not it is finished?',
      'What is a boundary you kept lately, or one you wish you had?',
      'What would rest look like tonight if you did not have to earn it?',
      'What thought can stay on this page tonight so it does not have to come to bed with you?',
      'What is one expectation of yourself you could loosen by a notch this week?',
      'What can you stop keeping score of, just for tonight?',
      'What is the last thing you would like to do before sleep, to tell the day it is over?',
      'What is one thing you can leave undecided tonight?',
    ],
  },
  moon: {
    aries: [
      'Your Moon is in Aries. What came closest to lighting you up today?',
      'Your Moon is in Aries. What feeling arrived fast today, and what was it asking you to do?',
      'Your Moon is in Aries. What took the most out of you today, and what would put a little back?',
    ],
    taurus: [
      'Your Moon is in Taurus. What was the most comfortable moment of today, and what made it so?',
      'Your Moon is in Taurus. What does your body want tonight that you could simply give it?',
      'Your Moon is in Taurus. What stayed steady today while other things moved?',
    ],
    gemini: [
      'Your Moon is in Gemini. What thought keeps circling tonight, and how does it look written down?',
      'Your Moon is in Gemini. What were you of two minds about today, and what does each mind say?',
      'Your Moon is in Gemini. What is the most interesting thing you heard or read this week?',
    ],
    cancer: [
      "Your Moon is in Cancer. Which of today's feelings were yours, and which did you pick up from someone close?",
      'Your Moon is in Cancer. What makes tonight feel like home, or what one thing would?',
      'Your Moon is in Cancer. What is the mood tonight, and what would it like from you: company, quiet or supper?',
    ],
    leo: [
      'Your Moon is in Leo. What did you do today that you would like noticed, if only by this page?',
      'Your Moon is in Leo. What did you give freely this week, and what would you like to receive?',
      'Your Moon is in Leo. What did you last do purely because it delights you?',
    ],
    virgo: [
      'Your Moon is in Virgo. What about today was good enough exactly as it stands?',
      'Your Moon is in Virgo. If your inner critic has notes tonight, what would a fairer editor say back?',
      'Your Moon is in Virgo. When did you last let someone help you, and how did it feel?',
    ],
    libra: [
      'Your Moon is in Libra. What did you want today, before you checked what anyone else wanted?',
      'Your Moon is in Libra. What are you weighing tonight, and how does it look in two columns?',
      'Your Moon is in Libra. What would be fair to you tonight, the way you try to be fair to everyone else?',
    ],
    scorpio: [
      'Your Moon is in Scorpio. What is the feeling under the one you showed today, and what is its name?',
      'Your Moon is in Scorpio. What are you keeping to yourself that might weigh less written here?',
      'Your Moon is in Scorpio. What are you holding tightly, and what would holding it loosely be like?',
    ],
    sagittarius: [
      'Your Moon is in Sagittarius. What felt like open road today, and what felt like a fence?',
      'Your Moon is in Sagittarius. What are you looking forward to, near enough to see from here?',
      'Your Moon is in Sagittarius. What did you learn lately that makes the world a little bigger?',
    ],
    capricorn: [
      "Your Moon is in Capricorn. What did you carry today that wasn't yours to carry?",
      'Your Moon is in Capricorn. What would you do with an hour that had no purpose at all?',
      'Your Moon is in Capricorn. What did you get done today that you have not let yourself count?',
    ],
    aquarius: [
      'Your Moon is in Aquarius. What feeling have you been thinking about rather than feeling?',
      'Your Moon is in Aquarius. What idea keeps coming back, and how does it read written out plainly?',
      'Your Moon is in Aquarius. How much room to yourself did you get today, and how much do you need?',
    ],
    pisces: [
      'Your Moon is in Pisces. What did you soak up from other people today that you can wring out here?',
      "Your Moon is in Pisces. If tonight's feeling were a color or a piece of music, what would it be?",
      'Your Moon is in Pisces. Where did you drift off to today, and what was good about it there?',
    ],
  },
  weather: ['Clear', 'Breezy', 'Cloudy', 'Rain', 'Storm'],
  weatherLine: [
    "Clear, then. Let's see what is out tonight.",
    "Breezy. Things are moving. Let's catch one.",
    "Cloudy. We don't need to see far to write.",
    'Rain. A page is a dry place to sit.',
    'Then tonight we write small. One line is a page.',
  ],
  breath: [
    'Breathe in as she fills.',
    'Out as she empties.',
    "That's the minute. The page is next.",
  ],
  skipLine: 'Straight to the page, then.',
  vesper: {
    start: [
      'One page, one night. Nobody reads it but you.',
      "Tonight's page is open. Take your time.",
      'The sky picked a question. Answer as much of it as you like.',
      'Two sentences or twenty. Both are a page.',
      'No right answers here. Only yours.',
      'Write it badly if you like. Nobody is marking.',
    ],
    done: [
      "That's yours now. I don't read them.",
      'Saved. It stays on this device, with you.',
      "Page kept. I'm glad you sat down with it.",
      "It's on the page now, not only in your head.",
      'Kept safe. You can come back and change it any time.',
      "That's tonight's page. Sleep well when you get there.",
    ],
    notTonight: [
      'Not tonight, then. The page keeps.',
      'Fine by me. The Moon is up either way.',
      "No page tonight. That's allowed.",
      "Another night. It's here whenever you want it.",
    ],
    empty: [
      "Nothing written, so nothing saved. That's fine.",
      "A blank page isn't kept. Some nights, sitting with it is the whole thing.",
    ],
  },
};
