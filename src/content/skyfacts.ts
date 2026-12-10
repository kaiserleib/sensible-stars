// The ten sky facts of unit 8 (T16), in the order the course teaches them. This is where
// the app says most plainly what astrology is and is not for: each right answer is the
// grounded one, and each wrong answer is the superstition, said gently.
import type { SkyFact } from './types';

export const SKY_FACTS: readonly SkyFact[] = [
  {
    title: 'What a transit is',
    body: "A transit is a planet in today's sky making an angle to a planet in your birth chart. Astrologers read it as weather: a mood that passes through for a few days or weeks. Weather is worth knowing about. It does not choose what you do in it.",
    ask: "Tonight's sky makes a tense transit to your chart. What is the sensible way to read it?",
    right: 'As weather: a mood that passes',
    wrong: [
      'As a warning: something bad is on its way',
      'Stay indoors until it has passed',
      'As a verdict: the planets have made up their minds',
    ],
    why: 'A transit describes a mood, not an event. Bring a coat if it looks like rain. You still choose where to walk.',
  },
  {
    title: 'The Moon moves fast',
    body: 'The Moon changes sign about every two and a half days, faster than anything else in the sky. Tradition says moods follow it like tides: in, out and back again. So a flat afternoon is not a forecast. It is a reason to check in with yourself.',
    ask: 'You felt fine yesterday and flat today, and the Moon has changed sign. What helps?',
    right: 'Ask yourself what you need right now',
    wrong: [
      'Blame the Moon and cancel the week',
      'Conclude that this is how you feel from now on',
      'Do nothing until the Moon is in a better sign',
    ],
    why: 'A mood is a tide, not a verdict. Asking what you need works under any Moon.',
  },
  {
    title: 'The new Moon',
    body: 'At a new Moon, the Moon sits between us and the Sun with its lit side turned away, and the night is dark. Tradition calls it a quiet beginning: a time to plant something small. One intention is plenty. A seed, not a garden.',
    ask: 'It is a new Moon tonight. What does tradition, sensibly read, suggest?',
    right: 'Pick one small intention and write it down',
    wrong: [
      'Rewrite your whole life by midnight',
      'Make a wish and wait for the sky to deliver it',
      'Start ten new habits at once',
    ],
    why: 'One small intention you can keep is worth ten grand ones. The dark is a fine place to start quietly.',
  },
  {
    title: 'The full Moon',
    body: 'At a full Moon, the Moon is opposite the Sun and fully lit. Tradition says feelings run high and things come to a head. Whether or not the Moon is the reason, a bright, loud night is a poor time to settle anything. It is a fine time to go to bed.',
    ask: 'It is a full Moon and everything feels loud. What is the sensible move?',
    right: 'Sleep on it, and decide nothing tonight',
    wrong: [
      'Send the long message you wrote at midnight',
      'Have it out with everyone tonight',
      'Stay up until the feeling makes sense',
    ],
    why: 'Feelings that are loud at midnight are often quieter after sleep. A decision can wait a day.',
  },
  {
    title: 'What retrograde means',
    body: 'Now and then a planet seems to drift backward across the sky. It has not turned round. Earth and the planet are passing each other, like a train that seems to slide back as yours pulls ahead. Tradition reads the loop as a time to review.',
    ask: 'A planet is retrograde. What is really going on up there?',
    right: 'It only looks backward from here, and invites a review',
    wrong: [
      'The planet has turned round in its orbit',
      'The planet is having second thoughts',
      'Everything that planet rules stops working',
    ],
    why: 'Retrograde is a trick of the view from a moving Earth. Tradition makes it a nudge to look again, which rarely hurts.',
  },
  {
    title: 'Venus or Mars retrograde',
    body: 'Venus is retrograde for about six weeks every year and a half, and Mars for about ten weeks every two years. Tradition says old loves and old quarrels come back to mind. Thinking them over is the useful part. Acting them out again is optional.',
    ask: 'Venus is retrograde, it is 1 a.m., and an old flame comes to mind. What does Vesper suggest?',
    right: 'Write down what you learned, and send nothing tonight',
    wrong: [
      'Text the old flame something dramatic',
      'Take it as a sign to get back together',
      'Pick the old argument up where it stopped',
    ],
    why: 'Re-think, do not re-do. A memory is something to learn from, not an instruction.',
  },
  {
    title: 'The Saturn return',
    body: 'Saturn takes about twenty-nine years to go round the zodiac, so near your twenty-ninth birthday it comes back to where it was when you were born. Tradition calls this a coming of age. It asks one fair question: which of my commitments still fit?',
    ask: 'A friend near 29 says the Saturn return is here and everything has to change. The sensible reading?',
    right: 'Check which commitments still fit, one at a time',
    wrong: [
      'Tear everything down and start again',
      'Brace for the worst year of your life',
      'Change nothing at all until Saturn has gone',
    ],
    why: 'The late twenties are a natural time to take stock, planet or no planet. One commitment at a time keeps it kind.',
  },
  {
    title: 'Eclipses',
    body: "Astronomy first. A solar eclipse is the Moon's shadow crossing Earth; a lunar eclipse is Earth's shadow crossing the Moon. Tradition adds endings and beginnings. Those arrive in their own time, and need no help from you.",
    ask: 'An eclipse is coming, and tradition speaks of endings and beginnings. What is the sensible answer?',
    right: 'It is a shadow. Do not make an ending happen on purpose',
    wrong: [
      'It is an omen. End something tonight, to be safe',
      'Hide indoors until the shadow has gone',
      'It is a sign. Start your life over before it ends',
    ],
    why: 'An eclipse is a shadow, and worth watching with the right glasses. Nothing has to end because the sky went dark.',
  },
  {
    title: "What a chart can't do",
    body: "A chart can't predict your life, name what is wrong, or decide for you. It is a mirror: a way to look at yourself with a little distance. When things are heavy, people help more than planets do: a friend, a doctor, a counsellor. You are allowed to ask.",
    ask: 'Things have felt heavy for weeks, and the chart has no answer. What now?',
    right: 'Tell someone: a friend, a doctor or a counsellor',
    wrong: [
      'Study the chart harder until it explains everything',
      'Wait for a kinder transit',
      'Keep it to yourself until the stars improve',
    ],
    why: 'A chart is for reflection. Heavy things are for sharing, and asking for help is a strong, ordinary thing to do.',
  },
  {
    title: 'Mercury retrograde',
    body: 'Three or four times a year, Mercury seems to move backward for about three weeks. Tradition blames it for crossed wires, lost emails and late trains. The ancient remedy works in every season: re-read it before you send it.',
    ask: 'Mercury is retrograde and you have an important message to send. What is the remedy?',
    right: 'Re-read it before you send it',
    wrong: [
      'Blame Mercury for whatever goes wrong',
      'Cancel all plans for three weeks',
      'Sign nothing and say nothing until it ends',
    ],
    why: 'Messages go astray in every season. Reading yours once more is the whole remedy, and it always was.',
  },
];
