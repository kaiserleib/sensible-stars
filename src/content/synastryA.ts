// The synastry readings for every pair with the Sun or the Moon in it (15 pairs, two
// tones). Keys are `synKey` order: the earlier body first.
//
// Each text is shown whichever person holds which body, so none of it says "your Moon" or
// "{name}'s Mars": it says "one of you ... the other", or talks about the pair. `easy` is
// a trine or sextile, and a conjunction unless Mars or Saturn is in it; `hard` is a square
// or opposition, and a conjunction with Mars or Saturn.
import type { SynastryReadings } from './types';

export const SYNASTRY_A: SynastryReadings = {
  'sun-sun': {
    easy: {
      tradition:
        'Two Suns in step want much the same kind of life. You recognise each other quickly, and what one of you is proud of makes sense to the other without a speech.',
      affirmation: 'I can say what I admire in someone out loud.',
      smallThing:
        'Tell {name} one thing you admire about how they do things. Make it specific enough that it could only be them.',
      move: 'Tell {name} one specific thing you admire about how they do things.',
    },
    hard: {
      tradition:
        'Two Suns at an angle shine in different ways. What one of you calls living well can puzzle the other. This pair gets to practise being curious before being right.',
      affirmation: 'I can be fully myself without needing anyone to be more like me.',
      smallThing:
        'Ask {name} what a really good day looks like to them, and hear the whole answer before you compare notes.',
      move: 'Ask {name} what a really good day looks like, and hear all of it.',
    },
  },
  'sun-moon': {
    easy: {
      tradition:
        "One of you shines and the other feels at home in that light. Tradition counts this among the gentlest links: one person's nature is the other's comfort.",
      affirmation: 'I can notice comfort while I have it, and say so.',
      smallThing:
        'Thank {name} for one ordinary moment this week when having them around made things easier. Name the moment.',
      move: 'Thank {name} for one ordinary moment when they made things easier.',
    },
    hard: {
      tradition:
        'What one of you needs to feel safe can pull against how the other naturally is. Neither is wrong. This pair gets to practise saying the need, not the complaint.',
      affirmation: 'I can ask for what I need in one plain sentence.',
      smallThing:
        "Swap one sentence each with {name} that starts 'What helps me is'. No replies until both are said.",
      move: "Swap one 'What helps me is' sentence each, with no replies.",
    },
  },
  'sun-mercury': {
    easy: {
      tradition:
        'One of you finds the words for who the other is. Ideas pass between you easily, and being understood takes less effort than usual. Talk is home ground for this pair.',
      affirmation: 'I can let myself be understood without explaining twice.',
      smallThing:
        'Send {name} one thing you read or heard this week that made you think of them, and say why.',
      move: 'Send {name} something that made you think of them, and say why.',
    },
    hard: {
      tradition:
        'One of you thinks out loud, and the other can hear a comment on who they are. Quick words land as judgement. This pair gets to practise hearing each other out.',
      affirmation: 'I can listen to the end of a sentence before I answer it.',
      smallThing:
        'Take turns with {name}: two minutes each to talk about your week, with no interrupting. Then swap.',
      move: 'Take two minutes each to talk, with no interrupting, then swap.',
    },
  },
  'sun-venus': {
    easy: {
      tradition:
        'One of you is simply liked by the other, as they are. Tastes agree, company is pleasant, and affection takes little work. Easy to enjoy, and easy to stop mentioning.',
      affirmation: 'I can let myself be liked without earning it first.',
      smallThing:
        'Share one small pleasure with {name} on purpose this week: a pot of tea, a song, a walk round the block.',
      move: 'Share one small pleasure with {name}: a tea, a song, a walk.',
      smallThingPartner:
        'Tell {name} one thing you find lovely about them that you have stopped saying out loud.',
    },
    hard: {
      tradition:
        'One of you shows care in a way the other does not always read as care. Tastes differ, and each can feel a little unseen. This pair gets to practise asking what lands.',
      affirmation: 'I can show care in the way that is wanted, not only in my own way.',
      smallThing:
        'Ask {name} what small thing makes them feel appreciated. Then do that thing once this week.',
      move: 'Ask {name} what makes them feel appreciated, then do it once.',
    },
  },
  'sun-mars': {
    easy: {
      tradition:
        'One of you sets the other going. Things get started and finished when you are together, and a little friendly competition suits you both. This is a pair that does things.',
      affirmation: 'I can lend my drive without taking over.',
      smallThing:
        'Pick one job that {name} has been putting off, and do twenty minutes of it side by side.',
      move: 'Pick a job {name} has put off and do twenty minutes of it together.',
    },
    hard: {
      tradition:
        "One of you pushes and the other's pride pushes back. A disagreement can turn into a contest. This pair gets to practise stopping before winning.",
      affirmation: 'I can stop an argument without having to win it.',
      smallThing:
        'Agree a pause word with {name} while you are both calm. Either of you can say it, and it means twenty minutes apart.',
      move: 'Agree a pause word with {name} while you are both calm.',
    },
  },
  'sun-jupiter': {
    easy: {
      tradition:
        'One of you believes in the other, and it shows. Around each other you both feel a little bigger and luckier. Encouragement is the native language of this pair.',
      affirmation: 'I can take encouragement in without arguing with it.',
      smallThing:
        'Tell {name} one thing you think they are better at than they believe. Give an example.',
      move: 'Tell {name} one thing they are better at than they believe.',
    },
    hard: {
      tradition:
        'One of you thinks big, and the other can feel swept along or promised more than arrives. This pair gets to practise small promises, kept.',
      affirmation: 'I can promise less and do all of it.',
      smallThing:
        'Make {name} one small promise for this week, small enough to be certain of, and keep it.',
      move: 'Make {name} one small promise for this week, and keep it.',
    },
  },
  'sun-saturn': {
    easy: {
      tradition:
        'One of you steadies the other. Advice is taken seriously, promises are kept, and respect goes both ways. Dependability is easy to overlook: it never makes a fuss.',
      affirmation: 'I can be counted on, and I can count on others.',
      smallThing:
        'Thank {name} for one thing they do reliably that nobody ever mentions. Name the thing.',
      move: 'Thank {name} for one reliable thing they do that nobody mentions.',
    },
    hard: {
      tradition:
        'One of you carries the standards and the other can feel measured by them. Care may arrive sounding like correction. This pair gets to practise plain limits, kindly said.',
      affirmation: 'I can say what is and is not okay with me, without a speech.',
      smallThing:
        'Tell {name} plainly how you want advice and criticism to reach you, and what is not okay. Ask how they want theirs.',
      move: 'Tell {name} how to give you criticism, and what is not okay.',
    },
  },
  'sun-asc': {
    easy: {
      tradition:
        'How one of you comes across suits who the other really is. You were at ease together quickly, and you still read each other well. First impressions were kind.',
      affirmation: 'I can be at ease around people who take me as I am.',
      smallThing:
        'Tell {name} what you first noticed about them, and one thing you have come to see since.',
      move: 'Tell {name} what you first noticed about them, and what you see now.',
    },
    hard: {
      tradition:
        "One of you can misread the other's manner: a way of coming across that hides who is really there. This pair gets to practise asking, not going by the look of things.",
      affirmation: 'I can check my first reading of someone before I trust it.',
      smallThing:
        'Ask {name} what people usually get wrong about them at first. Then tell them what people get wrong about you.',
      move: 'Ask {name} what people usually get wrong about them at first.',
    },
  },
  'moon-moon': {
    easy: {
      tradition:
        'Your moods move at a similar pace. What settles one of you tends to settle the other, so time side by side needs little explaining. Home feels much the same to you both.',
      affirmation: 'I can rest in company that asks nothing of me.',
      smallThing:
        'Spend fifteen quiet minutes with {name} doing nothing useful, and afterwards say that you liked it.',
      move: 'Spend fifteen quiet minutes with {name}, then say you liked it.',
    },
    hard: {
      tradition:
        'You each feel safe in a different way. Under strain one of you may want to talk and the other to be left alone. This pair gets to practise asking before helping.',
      affirmation: 'I can ask what helps, not just offer what would help me.',
      smallThing:
        "Ask {name} this week, before you do anything else: 'Do you want help, company, or some room?'",
      move: "Ask {name}: 'Do you want help, company, or some room?'",
    },
  },
  'moon-mercury': {
    easy: {
      tradition:
        'One of you feels it and the other helps find the words. Feelings get talked through before they pile up, and the listening is good both ways. Talk soothes this pair.',
      affirmation: 'I can put a feeling into words, even clumsy ones.',
      smallThing:
        'Ask {name} how the week has really been, and repeat back the main thing you heard before you say anything else.',
      move: 'Ask {name} how the week really was, and repeat back what you heard.',
    },
    hard: {
      tradition:
        'One of you wants to be felt with, and the other reaches for fixes. A feeling gets analysed when it wanted company. This pair gets to practise just listening.',
      affirmation: 'I can listen without fixing anything.',
      smallThing:
        "Agree one question with {name} for hard days: 'Listening or ideas?' Use it once this week, and give only what was asked for.",
      move: "Agree to ask 'Listening or ideas?' before either of you advises.",
    },
  },
  'moon-venus': {
    easy: {
      tradition:
        'Affection and comfort run together here. One of you is soothed by the way the other shows fondness, and small kindnesses get noticed. Gentleness comes naturally.',
      affirmation: 'I can receive kindness without keeping score.',
      smallThing:
        'Bring {name} one small comfort this week without being asked: a hot drink, a saved seat, a kind note.',
      move: 'Bring {name} one small comfort without being asked, like a hot drink.',
      smallThingPartner:
        'Give {name} a long, unhurried hug this week, and say one thing you love about ordinary days with them.',
    },
    hard: {
      tradition:
        'One of you wants closeness when the other wants things to be pleasant. Each can miss the other kind of care. This pair gets to practise naming what comfort looks like.',
      affirmation: 'I can say what comforts me, so that nobody has to guess.',
      smallThing:
        'Tell {name} one thing that comforts you when you are low, and ask for one of theirs. Write theirs down.',
      move: 'Trade one thing that comforts each of you when low, and write it down.',
    },
  },
  'moon-mars': {
    easy: {
      tradition:
        'One of you acts, and the other feels looked after by it. Feelings turn into doing: moods get walked off and worries get dealt with. Each of you is braver with the other near.',
      affirmation: 'I can let a feeling carry me as far as one useful step.',
      smallThing:
        'Take a brisk fifteen-minute walk with {name}, and each name one thing that has been on your mind.',
      move: 'Walk briskly with {name} for fifteen minutes and each name one worry.',
    },
    hard: {
      tradition:
        'One of you is direct and fast, and the other feels it sharply. Bluntness can sting, and hurt can come back as heat. This pair gets to practise plain limits, calmly said.',
      affirmation: 'I can be angry and still be careful with my words.',
      smallThing:
        'Tell {name}, at a calm moment, one thing that is not okay with you in an argument, such as shouting. Ask for theirs.',
      move: 'Tell {name}, while calm, one thing that is not okay in an argument.',
    },
  },
  'moon-jupiter': {
    easy: {
      tradition:
        "One of you lifts the other's mood without trying. There is generosity here, and room for feelings to be big. Laughter comes easily, and so does forgiving small things.",
      affirmation: 'I can let a good mood be good without waiting for the catch.',
      smallThing:
        'Tell {name} about one good thing from your week, however small, and ask for one of theirs.',
      move: 'Trade one good thing from the week with {name}, however small.',
    },
    hard: {
      tradition:
        'One of you cheers, and the other may not feel heard. A big hopeful answer can skip past a small real feeling. This pair gets to practise feeling first, bright side later.',
      affirmation: 'I can stay with a feeling before I look for the bright side.',
      smallThing:
        "Ask {name} about one thing that has been hard lately. Say 'That sounds hard', and leave the silver lining for another day.",
      move: "Ask {name} what has been hard lately, and say only 'That sounds hard.'",
    },
  },
  'moon-saturn': {
    easy: {
      tradition:
        'One of you offers steadiness and the other feels safe in it. Feelings are taken seriously, and care shows up as being there on time. A calm, lasting kind of support.',
      affirmation: 'I can be steady for someone without carrying all of it.',
      smallThing:
        'Set one small regular thing with {name}: ten minutes to catch up, on the same day each week.',
      move: 'Fix a day each week for ten minutes to catch up with {name}.',
    },
    hard: {
      tradition:
        'One of you needs warmth, and the other shows care through duty. A feeling can meet a cool answer and go quiet. This pair gets to practise saying what hurts.',
      affirmation: 'I can say that something hurt, calmly, and mean it.',
      smallThing:
        'Tell {name} two things plainly: what helps when you are upset, and what is not okay with you. Then ask for theirs.',
      move: 'Tell {name} what helps when you are upset, and what is not okay.',
    },
  },
  'moon-asc': {
    easy: {
      tradition:
        'One of you feels at home with the way the other meets the world. Manner and mood fit, so you relax together quickly. Other people often notice how comfortable you look.',
      affirmation: 'I can let people see when I feel at home with them.',
      smallThing: "Tell {name}: 'I relax around you.' Add one reason if one comes to mind.",
      move: "Tell {name} 'I relax around you', and add one reason.",
    },
    hard: {
      tradition:
        "One of you can find the other's manner hard to settle around: too brisk, too cool, too much. It is style, not feeling. This pair gets to practise saying the mood out loud.",
      affirmation: 'I can say what mood I am in without hoping it shows.',
      smallThing:
        "Start one conversation with {name} this week by saying your mood in a few words: 'Tired, but glad to see you.'",
      move: 'Open a conversation with {name} by naming your mood in a few words.',
    },
  },
};
