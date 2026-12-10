// Everything Vesper says (docs/design.md → "Vesper"). She is old, kind, amused and
// unhurried: no exclamation marks, no scolding, no "should", nothing written in the stars.
import type { Rng } from '../engine/rng';
import type { VesperLines, VesperSet } from './types';

/** The fewest lines each set may hold (docs/design.md → "Vesper"). */
export const VESPER_MIN: Readonly<Record<VesperSet, number>> = {
  greet: 8,
  back1: 4,
  back3: 4,
  back7: 4,
  lessonStart: 8,
  checkpointStart: 6,
  right: 14,
  rightStreak: 8,
  wrong: 10,
  closeBook: 4,
  lessonEnd: 6,
  checkpointPass: 6,
  flawless: 4,
  kept: 6,
  skipped: 6,
  quiet: 6,
  cast: 6,
  unknownTime: 3,
  aboutPerson: 6,
  stargazing: 4,
};

export const VESPER: VesperLines = {
  greet: [
    'Come in. Mind the books. I was just looking at the sky.',
    'Ah, there you are. Sit anywhere. The stars are in no hurry.',
    'Hello. Have you eaten? Good. Then let us look up.',
    'It is always evening in here. Sit down. The kettle is on.',
    'You came. I saved you the good chair.',
    'Pull up a cushion. I have tea, and several opinions about Saturn.',
    'Welcome. Nothing up there is urgent. That is the nice part.',
    'Good to see you. I have trimmed the lamp and dusted the Moon.',
    'A little time and a great deal of sky. Shall we?',
    'The sky is much as we left it, which I find restful. Hello.',
  ],
  back1: [
    'There you are. The sky kept. So did I.',
    'Back already. I had only just refilled the mug.',
    'A day or so off. Sensible. Even the Moon takes a night off.',
    'Hello again. Nothing moved much while you were out.',
    'You were missed, mildly. Come and sit.',
  ],
  back3: [
    'A few days, was it. The planets barely noticed. I did, and I am glad.',
    'Welcome back. I kept your place with a ribbon.',
    'You have been living your life. Good. That is what all this is for.',
    'Some days away, and no harm in it. We pick up wherever is easy.',
    'Here you are again. The tea is fresh, and nothing went stale.',
  ],
  back7: [
    "Well, hello. It has been a while. The sky doesn't keep score.",
    'A long while away. The stars waited. They are very good at it.',
    'You came back. That is the whole trick, you know.',
    'No catching up to do. We start from tonight, as we always do.',
    'I wondered how you were. Sit. Tell me nothing, or everything.',
  ],
  lessonStart: [
    'Something new tonight. We go slowly. Slowly is how it sticks.',
    'Glasses on. Let us see what this one is about.',
    'A short lesson, and no one is timing you.',
    'Here is a fresh page. Guess when you need to. Guessing is allowed.',
    'Tradition first, then the sensible part. My favourite order.',
    'Settle in. I read, you nod, and we see what stays.',
    'Take your time with these. The sky took rather longer.',
    'Ready when you are. Not before.',
    'Let us begin. Wrong answers are welcome here. They teach best.',
  ],
  checkpointStart: [
    'A Checkpoint. Only a look at what has stayed with you.',
    'No new ideas this time. Just the ones you already carry.',
    'This is not a test of you. It is a test of my teaching.',
    'Go gently. If it gets heavy, I close the book and we rest.',
    'Now, what do you know? I suspect it is more than you think.',
    'A few questions and a mug of tea. Breathe out first.',
    'Read each one twice. There is no clock in here.',
  ],
  right: [
    'There it is.',
    "You've been paying attention.",
    'Yes. Just so.',
    'Quite right.',
    "That's the one.",
    'Mm. Good.',
    'Exactly that.',
    'You knew that one.',
    'Yes, and nicely done.',
    'Right you are.',
    'Correct. I am trying not to look smug.',
    'So it is.',
    'That stayed with you.',
    'Good. On we go.',
    'Spot on.',
    'I thought you might get that.',
    'Well read.',
    'You have it.',
  ],
  rightStreak: [
    "That's several in a row. I am pretending not to count.",
    'Another. The sky is an open book to you this evening.',
    'Still right. I may have to find harder stars.',
    "You're on a roll. Don't mind me, I'll just sip my tea.",
    'Right again. Unhurried and right. My favourite kind.',
    'One after another. It is settling in nicely.',
    'Yes, yes, and yes. I am running out of ways to say it.',
    'And another. This is what practice looks like, by the way.',
    'Again. At this rate you can read my chart.',
  ],
  wrong: [
    'Not that one. Look again with me.',
    'Close enough to be worth a second look.',
    'Mm, not quite. Here is how I think of it.',
    'No, but a fair guess. Let me show you.',
    'That one trips everybody. Me too, once.',
    'Missed it. It comes back around. They all do.',
    'Ah. A different star. Let us read it together.',
    'Easy to mix up. Have a look at this.',
    'Not quite, and no harm done. Here is the thread.',
    'A miss. Misses are how it gets in. Look here.',
    'Hm. Not that. Here is the why of it.',
    'Not it, but you are thinking, which is the point.',
    'A reasonable guess. The sky is just odd here.',
    'No matter. This one takes a few meetings to know.',
  ],
  closeBook: [
    'Enough for tonight. Sleep on it. It will be there tomorrow.',
    "That's plenty for one evening. Tired heads don't hold stars. Rest.",
    'I am closing the book. Not on you. Only on today.',
    'Let us stop while it is still pleasant. The rest keeps till morning.',
  ],
  lessonEnd: [
    "That's the lesson. Some of it stays. The rest comes round again.",
    'Done. Close your eyes on it and let sleep do the filing.',
    'Nicely read. Now a glass of water, and something to eat.',
    'Enough for one sitting. Stand up and stretch something.',
    'Finished. You know a little more than you did at teatime.',
    "A good evening's reading. I'll keep the page for you.",
    'Well. That went in. Leave it be and it settles.',
  ],
  checkpointPass: [
    'Passed, and calmly. There is a new constellation up there for it.',
    'A Checkpoint behind you. Look up. I hung something for you.',
    'You know this now. Not by rote. You understand it, which keeps better.',
    'Through. I am pleased, and not at all surprised.',
    'Well done. The next shelf of the library is open to you.',
    'It all held. Have a biscuit. Tradition insists, and so do I.',
  ],
  flawless: [
    "Not one miss. I'd take my glasses off to you, but I need them.",
    'Every one. I am going to be quietly insufferable about this.',
    'Clean through. Mind you, a miss or two would have been welcome.',
    'All of them right. The sky has no notes. Neither do I.',
  ],
  kept: [
    'You did it. Small things done add up. Little else does.',
    'Good. That one is yours now.',
    'Done, then. I am glad. It counts for more than it looks.',
    'You kept it, with nobody watching. My favourite sort.',
    'So you did. How did it sit? No need to tell me. Just notice.',
    "A kindness to yourself, done. I'll note it in the margin.",
    'Well kept. The stars had nothing to do with it. That was you.',
  ],
  skipped: [
    "Then it wasn't the night for it. There's another one here.",
    'Fair enough. It was an offer, never a debt.',
    'No matter. Days fill up. Here is a fresh one to try.',
    "Not this time. That's an answer, and a perfectly good one.",
    "Thank you for telling me straight. Tonight's is a new one.",
    'Left undone. So is most of my knitting. On to tonight.',
    "That's all right. A small thing is only useful if it fits the day.",
  ],
  quiet: [
    'Nothing much is leaning on your chart tonight. Enjoy the room.',
    "A quiet sky. Rare, and free. I'd spend it on an early night.",
    'The planets are minding their own business. So may you.',
    'No great weather up there. An ordinary evening, the best kind.',
    'All quiet above. Nothing to brace for, nothing to read into.',
    'The sky has left you alone tonight. I call that good manners.',
  ],
  cast: [
    'First the Sun. Then the Moon. Hold still, the ink is wet.',
    'Let me find where everything was when you arrived.',
    'Turning the wheel back to your first day. One moment.',
    'Counting the planets in. All present. They always are.',
    'This is the sky you were born under. A map, not a set of orders.',
    'These are the headlines. Think of them as habits, not rules.',
    'There. Your chart. It describes a style. What you do with it is yours.',
  ],
  unknownTime: [
    "No birth time. That's fine. Most of the chart doesn't need it.",
    'Without the hour we skip the rising sign and the houses. Plenty is left.',
    "Hardly anyone knows the minute. We'll read what we can see.",
    'If the time turns up in a drawer one day, we can add it then.',
  ],
  aboutPerson: [
    "This is {name}'s chart. A way in, not a verdict.",
    '{name}, on paper. The real one is more interesting.',
    'A chart says how {name} tends. Ask {name} the rest.',
    'Read this to understand {name}, not to sum {name} up.',
    "Here is {name}'s sky. It explains a style. It excuses nothing.",
    "Hold {name}'s chart loosely. People outgrow my notes.",
    'A chart is a good listener. {name} is still the one to ask.',
  ],
  stargazing: [
    'No lesson tonight. Just the whole sky, in whatever order it likes.',
    'Stargazing. We go until a few slip past, and then to bed.',
    "Everything you know, shuffled. Lie back. I'll point.",
    'This is the part I like. No plan. Only looking up.',
    "Stay as long as it's pleasant. The stars don't mind either way.",
  ],
};

/** One line of a set. `rng` is the caller's: `world.rng` in the sim, a presentation rng in menus. */
export function pickLine(set: VesperSet, rng: Rng): string {
  return rng.pick(VESPER[set]);
}

/**
 * One line of a set that is not `last`, so she never says the same thing twice running.
 * Pass the line she said before (or nothing the first time). Always draws once from `rng`.
 */
export function pickLineAvoiding(set: VesperSet, rng: Rng, last?: string | null): string {
  const lines = VESPER[set];
  const skip = last == null ? -1 : lines.indexOf(last);
  if (skip < 0 || lines.length < 2) return rng.pick(lines);
  let i = rng.int(0, lines.length - 2);
  if (i >= skip) i++;
  return lines[i] as string;
}
