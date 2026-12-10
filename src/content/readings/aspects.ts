// The words natal aspects are composed from (T16). `src/lore` builds the tradition as
// "Your {noun a} and your {noun b} {phrase}." and picks the small thing by the pair's
// second body and the aspect's tone.
import type { AspectReadings } from '../types';

export const ASPECT_TEXT: AspectReadings = {
  // At most twelve characters each (`NATAL_PROBE` in limits.ts).
  noun: {
    sun: 'identity',
    moon: 'feelings',
    mercury: 'mind',
    venus: 'affection',
    mars: 'drive',
    jupiter: 'optimism',
    saturn: 'discipline',
    uranus: 'restlessness',
    neptune: 'imagination',
    pluto: 'intensity',
    asc: 'manner',
    mc: 'ambition',
    node: 'direction',
  },
  // A conjunction can be easy or hard, so its phrases take no side.
  phrase: {
    conjunction: ['work as one', 'are hard to tell apart'],
    sextile: ['help each other along', 'lend each other a hand when asked'],
    square: ['rub against each other', 'push each other into action'],
    trine: ['flow together', 'get along without trying'],
    opposition: ['pull in opposite directions', 'are learning to take turns'],
  },
  verb: {
    conjunction: 'is conjunct',
    sextile: 'sextiles',
    square: 'squares',
    trine: 'trines',
    opposition: 'opposes',
  },
  affirmation: {
    conjunction: [
      'Two parts of me work as a team, and I can use that on purpose.',
      'I am allowed to be a lot of one thing.',
      'I can notice when I am all in, and choose it.',
      'What is strongest in me is mine to steer.',
    ],
    sextile: [
      'I have more to work with than I usually notice.',
      'A small effort from me goes a long way here.',
      'I can reach for a skill I already have.',
      'Help is close by, and some of it is my own.',
    ],
    square: [
      'Friction in me is not a fault. It is where I get stronger.',
      'I can feel two things at once and still take one step.',
      'I do not have to settle the argument inside me today.',
      'I get a little better at this every time I practise it.',
    ],
    trine: [
      'What comes easily to me is still worth something.',
      'I can enjoy my gifts without apologising for them.',
      'I notice what goes well, not only what goes wrong.',
      'I can use what comes naturally to help someone else.',
    ],
    opposition: [
      'Both sides of me get a say.',
      'I can hold the middle without giving up either end.',
      'I do not have to pick one part of myself over another.',
      'When I am pulled two ways, I can slow down and hear both.',
    ],
  },
  // easy: use the gift on purpose. hard: the practice that eases the friction.
  smallThing: {
    sun: {
      easy: 'Name one thing you are good at, out loud, and spend ten minutes on it today.',
      hard: 'Say "I would like" once today, about something small, and leave it at that.',
    },
    moon: {
      easy: 'Notice the moment today when you feel most at ease, and stay in it two minutes longer.',
      hard: 'Name the feeling out loud, in one word, before you do anything about it.',
    },
    mercury: {
      easy: 'Write a three-line note to someone who would like to hear from you.',
      hard: 'Write the worry down, then write beside it what the evidence is.',
    },
    venus: {
      easy: 'Tell one person one specific thing you like about them today.',
      hard: 'Ask for one thing you want in one plain sentence, without hinting.',
    },
    mars: {
      easy: 'Move for ten minutes before you sit down to work: walk, stretch or climb some stairs.',
      hard: 'Walk for ten minutes the next time your temper rises, and answer when you get back.',
    },
    jupiter: {
      easy: 'Pass on one piece of good news or one good idea to someone today.',
      hard: 'Say no to one extra thing today, kindly and without a speech.',
    },
    saturn: {
      easy: 'Do the dullest task on your list first today, and tick it off where you can see it.',
      hard: 'Set a wind-down time for tonight, and keep it even if the list is not finished.',
    },
    uranus: {
      easy: 'Change one small part of your usual day: a new route, a new seat, a new breakfast.',
      hard: 'Take the restless feeling outside for ten minutes before you change anything.',
    },
    neptune: {
      easy: 'Give a daydream ten minutes on paper: draw it, describe it or hum it.',
      hard: 'Drink a glass of water, eat something real, then check one hazy worry against the facts.',
    },
    pluto: {
      easy: 'Give one thing your whole attention for fifteen minutes, with your phone in another room.',
      hard: 'Loosen your grip on one small thing today: let someone else do it their way.',
    },
    asc: {
      easy: 'Greet one person first today, in whatever way comes naturally to you.',
      hard: 'Unclench your jaw and breathe out slowly before your next conversation.',
    },
    mc: {
      easy: 'Tell one person what you are working toward, in a single sentence.',
      hard: 'Write down what "enough for today" looks like, and stop when you get there.',
    },
    node: {
      easy: 'Spend ten minutes on something you would like to be better at a year from now.',
      hard: 'Try one slightly unfamiliar thing today, and let yourself be a beginner at it.',
    },
  },
};
