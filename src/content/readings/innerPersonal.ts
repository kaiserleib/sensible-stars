// Mercury, Venus and Mars in every sign (docs/design.md → "The tables").
// `readings/inner.ts` spreads this into `INNER`.
import type { SignId } from '../../astro/types';
import type { InnerReading } from '../types';

type Personal = 'mercury' | 'venus' | 'mars';

export const INNER_PERSONAL: Readonly<Record<Personal, Readonly<Record<SignId, InnerReading>>>> = {
  // How a person thinks, learns and talks.
  mercury: {
    aries: {
      short: 'Thinks fast and speaks first',
      tradition:
        'You think fast and say it straight. You would rather start the conversation and fix it on the way than wait for the perfect words.',
      traditionOther:
        '{name} thinks out loud and fast. A blunt first answer is usually {name} opening the talk; the considered one comes second.',
      affirmation: 'My second thought is worth waiting three breaths for.',
      smallThing:
        'Count to three before you answer in one conversation today, and notice what the pause adds.',
      care: 'Ask {name} for the short version first, then ask one follow-up. Say plainly if a blunt line stung.',
    },
    taurus: {
      short: 'Thinks slowly and means every word',
      tradition:
        'You think at walking pace and mean what you say. You learn by doing and by repetition, and once you understand a thing it stays understood.',
      traditionOther:
        '{name} takes time to answer and then means it. A long pause before {name} replies is thinking, and rarely a no.',
      affirmation: 'I am allowed to take my time, and allowed to change my mind.',
      smallThing:
        'Write down one opinion you have held for years, and one honest reason someone might see it differently.',
      care: 'Give {name} the question a day early when you can, and let the silence run while they think.',
    },
    gemini: {
      short: 'Quick and curious, talks to think',
      tradition:
        'Mercury is at home here. Your mind is quick, curious and happiest with three things open at once. You learn by talking, asking and making links.',
      traditionOther:
        '{name} thinks by talking and collects facts the way others collect mugs. A sudden change of subject means {name} just made a link.',
      affirmation: 'I can stay with one thought long enough to finish it.',
      smallThing:
        'Pick one question you keep circling and write three sentences on it before you open anything else.',
      care: 'Ask {name} what they have been reading or wondering about lately, and enjoy the tangent.',
    },
    cancer: {
      short: 'Thinks with feeling and memory',
      tradition:
        'You think with your feelings and your memory. You hear the tone before the words, remember what was said years ago, and talk most freely where you feel safe.',
      traditionOther:
        '{name} hears the tone before the words and remembers both. If {name} goes quiet mid-talk, something landed harder than it sounded.',
      affirmation: 'I can ask what someone meant instead of deciding for them.',
      smallThing:
        'Ask one person "what did you mean by that?" about something small that has stayed with you.',
      care: 'Start a hard conversation with {name} gently and in private. Say the kind part out loud too.',
    },
    leo: {
      short: 'Speaks with warmth and conviction',
      tradition:
        'You speak with warmth and conviction, and you can make an idea sound like a story. You think in bold strokes and learn best when you care about the subject.',
      traditionOther:
        '{name} tells a story well and believes every word of it. Watch {name} light up when someone asks a real follow-up question.',
      affirmation: 'My ideas are worth hearing, and so are the ones that are not mine.',
      smallThing:
        'Ask someone a question today and listen to the whole answer before you add a story of your own.',
      care: 'Tell {name} which idea of theirs you actually used. Disagree with the idea, never the person.',
    },
    virgo: {
      short: 'Precise and practical, sees the detail',
      tradition:
        'Mercury is at home here too, in its careful form. Your mind sorts, checks and improves. You catch the detail others miss and explain things so they can be used.',
      traditionOther:
        '{name} sorts, checks and improves. {name} re-reads a message before sending it, and often yours after receiving it.',
      affirmation: 'I can send it when it is good enough.',
      smallThing:
        'Send one message you have been polishing. Read it once, fix one thing, and let it go.',
      care: 'Ask {name} to look over something for you, and say thanks for one specific thing they caught.',
    },
    libra: {
      short: 'Weighs both sides, speaks with tact',
      tradition:
        'You think in pairs: this view, then the other. You are tactful and fair, good at finding words two people can both accept, and you think best in conversation.',
      traditionOther:
        '{name} sees both sides and words things kindly. If {name} says "I do not mind", it is worth asking once more.',
      affirmation: 'I can say what I think before I know what everyone else thinks.',
      smallThing:
        'Answer one "what do you want?" today with a real preference, in one plain sentence.',
      care: 'Ask {name} "what would you choose if it were only up to you?" and wait for the real answer.',
    },
    scorpio: {
      short: 'Digs for what is underneath',
      tradition:
        'Your mind goes under the surface. You ask the question behind the question, keep a confidence well, and would rather say one true thing than ten polite ones.',
      traditionOther:
        '{name} listens for what is not being said and gives little away. A run of pointed questions from {name} is a sign of interest.',
      affirmation: 'I can let a plain sentence mean what it says.',
      smallThing:
        'Tell one person one thing you have been turning over in private. Keep it to two sentences.',
      care: 'Be straight with {name}, including about small things. If a question feels like too much, say so plainly.',
    },
    sagittarius: {
      short: 'Thinks big, asks why, speaks freely',
      tradition:
        'You think in big ideas and long views. You learn by exploring and asking why, say what you believe frankly, and can find the joke in most things.',
      traditionOther:
        '{name} loves a big idea and a frank opinion. When the talk turns to detail, watch {name} reach for the larger point.',
      affirmation: 'I can be honest and kind in the same sentence.',
      smallThing:
        'Ask one question before you give an opinion today, to check you have the details right.',
      care: 'Bring {name} a big question and enjoy the debate. If a frank remark hurt, say so the same day.',
    },
    capricorn: {
      short: 'Thinks in plans, speaks to the point',
      tradition:
        'You think in plans and structures. You speak when you have something useful to say, keep it brief, and take ideas seriously enough to test them.',
      traditionOther:
        '{name} is brief, dry and practical. A short reply from {name} is economy; a long one means it really matters.',
      affirmation: 'I can think out loud before the plan is finished.',
      smallThing:
        'Share one half-formed idea with someone today, and say up front that it is half-formed.',
      care: 'Come to {name} with the point first and the background after. Ask what they think, then how they feel.',
    },
    aquarius: {
      short: 'Original and logical, loves a debate',
      tradition:
        'You think in systems and from an unusual angle. You are logical, inventive, and hard to talk out of a position you reasoned your way into.',
      traditionOther:
        '{name} comes at things from the side and enjoys a debate. When {name} argues the opposite view, it is often plain curiosity.',
      affirmation: 'I can be sure of my reasoning and still curious about yours.',
      smallThing:
        'Ask someone how they feel about a thing, not what they think of it, and do not debate the answer.',
      care: 'Send {name} something odd and interesting. In a disagreement, say so when you want comfort and not analysis.',
    },
    pisces: {
      short: 'Thinks in images, hunches and moods',
      tradition:
        'You think in images, hunches and moods. You pick up what a room is feeling, learn by soaking things in, and often know a thing before you can explain it.',
      traditionOther:
        '{name} thinks in pictures and impressions. If {name} trails off in the middle of a sentence, the thought is still arriving.',
      affirmation: 'I can trust my hunch and still check the facts.',
      smallThing:
        'Write down the one thing you most need to do tomorrow, as a full sentence, where you will see it.',
      care: 'Give {name} the details in writing as well as out loud, and ask "did I hear that right?" in return.',
    },
  },

  // How a person shows and receives affection, and what they enjoy.
  venus: {
    aries: {
      short: 'Loves boldly, makes the first move',
      tradition:
        'You love directly. You like the spark, the chase and a bit of friendly competition, and you show affection by turning up, starting things and saying so.',
      traditionOther:
        '{name} shows affection fast and openly. If {name} teases you or challenges you to a race, that is usually fondness.',
      affirmation: 'I can enjoy what I already have without it needing to be new.',
      smallThing:
        'Tell someone one thing you liked about them the day you met, and one thing you like now.',
      care: 'Be direct with {name} about liking them. Suggest something active to do together, at short notice.',
    },
    taurus: {
      short: 'Loves steadily, through the senses',
      tradition:
        'Venus is at home here. You love steadily and through the senses: good food, touch, comfort, time. You show affection by being there, again and again.',
      traditionOther:
        '{name} shows love by being reliably there and by feeding people. A saved seat or a plate put aside is the declaration.',
      affirmation: 'I can enjoy something good without holding on tight.',
      smallThing: 'Eat one thing slowly today, sitting down, with nothing else in your hands.',
      care: 'Give {name} unhurried time: a slow meal, a walk, no clock. Keep the small promises you make.',
    },
    gemini: {
      short: 'Loves through talk, wit and variety',
      tradition:
        'You fall for minds. Affection for you is conversation, jokes and shared curiosity, and you show it by passing on whatever made you think of someone.',
      traditionOther:
        '{name} flirts with words and stays close by staying in touch. A stream of links and small messages from {name} is affection.',
      affirmation: 'I can stay curious about someone I already know well.',
      smallThing:
        'Send one person the thing that made you think of them today, with a line saying why.',
      care: 'Keep the conversation going with {name}: pass on the article, ask the odd question, laugh at the joke.',
    },
    cancer: {
      short: 'Loves by looking after people',
      tradition:
        'You love by looking after people: remembering, feeding, checking in. You open up slowly, attach deeply, and feel most loved when someone makes you feel at home.',
      traditionOther:
        '{name} shows love by taking care of you and remembering small things. If {name} pulls back, {name} may be waiting to be asked.',
      affirmation: 'I am allowed to ask for the care I give so freely.',
      smallThing:
        'Ask one person for a small comfort today: a hug, a cup of tea, ten minutes of company.',
      care: 'Look after {name} back. Ask "what would feel good tonight?" and do it without being reminded.',
    },
    leo: {
      short: 'Loves grandly, out loud',
      tradition:
        'You love generously and out loud: big gestures, loyalty, celebration. You give praise freely, and you glow when affection is shown where others can see it.',
      traditionOther:
        '{name} is generous and loyal in love, and likes it to show. Notice how {name} brightens at a compliment paid in company.',
      affirmation: 'My affection counts when nobody is watching it.',
      smallThing:
        'Give one specific compliment today to someone who is not expecting it, and ask for nothing back.',
      care: 'Tell {name} what you admire, specifically, and now and then in front of other people.',
    },
    virgo: {
      short: 'Loves through small useful acts',
      tradition:
        'You show love by being useful: fixing, noticing, remembering how someone takes their tea. Your affection is modest, exact, and found in the details.',
      traditionOther:
        '{name} says "I love you" by fixing the thing you mentioned once. If {name} fusses over a detail of your day, that is affection.',
      affirmation: 'I am lovable when I am not being useful.',
      smallThing:
        'Let someone do one small thing for you today without helping, correcting or repaying it.',
      care: 'Notice one thing {name} quietly did for you and say thanks for exactly that. Then do one back.',
    },
    libra: {
      short: 'Loves with grace, as one of a pair',
      tradition:
        'Venus is at home here too. You love as a partnership: fairness, charm, good manners, pleasant surroundings. You are at your best doing things as a pair.',
      traditionOther:
        '{name} is gracious and wants things fair and pleasant between you. If {name} agrees very quickly, a preference may be going unsaid.',
      affirmation: 'I can disagree with someone and stay close to them.',
      smallThing:
        'Make one corner of your home pleasant to look at, and sit in it for five minutes.',
      care: 'Make plans with {name} as a pair, and ask for their real preference before you offer yours.',
    },
    scorpio: {
      short: 'Loves deeply, all or nothing',
      tradition:
        'You love with your whole attention. You want depth, honesty and loyalty more than charm, you take a long time to trust, and you do nothing by halves.',
      traditionOther:
        '{name} loves intensely and privately, and trusts slowly. When {name} tells you something personal, it is a mark of real trust.',
      affirmation: 'I can be close to someone without knowing everything.',
      smallThing: 'Put on one song you love and give it your whole attention, start to finish.',
      care: 'Keep what {name} tells you to yourself. Be honest when it is awkward; honesty is what {name} trusts.',
    },
    sagittarius: {
      short: 'Loves as an adventure, with a laugh',
      tradition:
        'You love like a good trip: with humour, honesty and room to move. You are drawn to people who teach you something, and you show affection by inviting them along.',
      traditionOther:
        '{name} shows affection by inviting you along and making you laugh. "Want to come?" from {name} is the warm part.',
      affirmation: 'I can promise something and still feel free.',
      smallThing:
        'Walk for ten minutes down a street you have never been down, and tell someone what you found.',
      care: "Say yes to one of {name}'s outings. Give room freely, and say plainly when you want more time together.",
    },
    capricorn: {
      short: 'Loves seriously, for the long run',
      tradition:
        'You take love seriously. You show it through commitment, reliability and practical help. You warm up slowly, and you mean every word once you have said it.',
      traditionOther:
        '{name} is reserved at first and loyal for years. {name} shows love by turning up on time and handling the hard job for you.',
      affirmation: 'I do not have to earn affection. I can simply receive it.',
      smallThing:
        'Tell one person, in words and not in favours, that you are glad they are around.',
      care: 'Thank {name} for one practical thing done for you this week, then suggest an hour together with no purpose.',
    },
    aquarius: {
      short: 'Loves as a friend first, with space',
      tradition:
        'You love as a friend first. You value independence, shared ideas and being allowed to be odd, and you show affection by accepting people exactly as they are.',
      traditionOther:
        '{name} is friendly with everyone and close with few. When {name} gives you space, it is often meant as respect.',
      affirmation: 'I can let someone see that they matter to me.',
      smallThing: 'Tell a friend one specific way your life is better for knowing them.',
      care: 'Be a friend to {name} first: share an idea, give room, and ask directly for closeness when you want it.',
    },
    pisces: {
      short: 'Loves tenderly, forgives easily',
      tradition:
        'Venus is said to be at its best here. You love tenderly and with imagination: romance, music, small kindnesses. You see the best in people and forgive easily.',
      traditionOther:
        '{name} is tender, romantic and quick to forgive. {name} tends to say "it is fine" before checking whether it is.',
      affirmation: 'I can be kind and still say what I need.',
      smallThing:
        'Write down one thing you want from someone you love, in plain words, and read it back to yourself.',
      care: 'Be gentle with {name}, and be clear. Ask twice what they would like; the first answer is often "whatever you like".',
    },
  },

  // How a person acts, competes and argues. A temper is a tempo here, never an excuse.
  mars: {
    aries: {
      short: 'Acts first, flares fast, done fast',
      tradition:
        'Mars is at home here. You act first and fast, love a contest, and say you are angry the moment you are. Quick to flare, quick to finish, no grudge after.',
      traditionOther:
        '{name} acts fast and argues in the open: quick to flare, quick to finish. A tapping foot means {name} wants to get going.',
      affirmation: 'I can feel the heat and still choose my next sentence.',
      smallThing:
        'Say "give me ten minutes" when your temper rises today, and take them somewhere else.',
      care: 'Tell {name} early and plainly when something bothers you. If it gets heated, call a break and come back to it.',
    },
    taurus: {
      short: 'Slow to start, very hard to stop',
      tradition:
        'You move slowly and you do not stop. Your strength is stamina: you finish what you start. You are slow to anger, and when you finally are, you dig in.',
      traditionOther:
        '{name} works steadily and will not be rushed. If {name} goes still and repeats the same sentence, the heels are in.',
      affirmation: 'I can change course without having lost.',
      smallThing: 'Say one small annoyance out loud today, calmly, while it is still small.',
      care: 'Raise a problem with {name} early and calmly, then give it a day. Ask again after; do not let it drop.',
    },
    gemini: {
      short: 'Acts through words, on many fronts',
      tradition:
        'Your drive runs through your mind and your mouth. You do several things at once, argue quickly and cleverly, and get restless with nothing new to try.',
      traditionOther:
        '{name} argues with wit and usually has three projects going. When {name} starts debating fine points, {name} is wound up.',
      affirmation: 'I do not need the last word to have made my point.',
      smallThing:
        'Pick the smallest unfinished job you have and finish it before you start anything else today.',
      care: 'In a disagreement with {name}, slow it down to one point at a time, and say "that was sharp" if it was.',
    },
    cancer: {
      short: 'Acts to protect, comes at it sideways',
      tradition:
        'Your drive is protective. You fight hardest for the people and places you love, come at things sideways and not head-on, and your anger tends to arrive as hurt.',
      traditionOther:
        '{name} is fierce for family and slow to say what is wrong. Clattering in the kitchen or a short "I am fine" is the usual tell.',
      affirmation: 'I can say I am angry in plain words.',
      smallThing:
        'Finish this on paper, then say it to the person: "I felt hurt when... and I would like..."',
      care: 'If {name} goes quiet, ask once, kindly: "are you upset with me?" Then listen to all of it before you answer.',
    },
    leo: {
      short: 'Acts with pride, heart and drama',
      tradition:
        'You act with your whole heart and you like it to be seen. Pride in doing things well drives you, you lead warmly, and when you are angry it is loud and honest.',
      traditionOther:
        '{name} goes at things wholeheartedly and takes disrespect hard. A big voice from {name} is usually hurt pride. "Not so loud" is fair to say.',
      affirmation: 'I can be wrong in front of people and be fine.',
      smallThing:
        'Take three slow breaths when your pride is stung today, then say "that hurt" and nothing bigger.',
      care: 'Disagree with {name} in private and with respect. Say what you need plainly; do not soften it into a hint.',
    },
    virgo: {
      short: 'Works precisely, fixes what is off',
      tradition:
        'Your drive goes into doing things properly. You work hard, carefully and without fuss, you improve whatever you touch, and when annoyed you start fixing.',
      traditionOther:
        '{name} works carefully and shows stress by fixing things. Sudden cleaning, or a list of what is wrong, means {name} is annoyed.',
      affirmation: 'I can be annoyed without fixing anyone.',
      smallThing:
        'Stretch for five minutes when you notice your jaw is tight, before you correct anything or anyone.',
      care: 'Ask {name} "what is the one thing that matters most here?" so a disagreement stays about one thing.',
    },
    libra: {
      short: 'Acts in partnership, keeps the peace',
      tradition:
        'Your drive is for fairness. You act best in partnership, weigh things before you move, argue like a diplomat, and go a long way round to keep the peace.',
      traditionOther:
        '{name} fights for what is fair and dislikes a row. If {name} keeps agreeing while going quiet, something is unsaid.',
      affirmation: 'I can say no and still be a kind person.',
      smallThing:
        'Say no to one small thing today in a single sentence, with no apology and no explanation.',
      care: 'Make disagreement safe for {name}: ask "what do you actually want?" and say thanks for the honest answer.',
    },
    scorpio: {
      short: 'Quiet, total focus and a long memory',
      tradition:
        'Mars is strong here. Your drive is quiet, focused and total: you finish what matters, however long it takes. Your anger is slow and quiet, with a long memory.',
      traditionOther:
        '{name} pursues things with quiet intensity and remembers a slight. When {name} goes very calm and very polite, {name} is angry.',
      affirmation: 'I can put a grudge down and keep the lesson.',
      smallThing:
        'Write down what you are angry about and what you want instead. Read it back before you say any of it.',
      care: 'Be direct with {name} and never score points. If you were in the wrong, say so fully, once.',
    },
    sagittarius: {
      short: 'Acts on belief, needs room to move',
      tradition:
        'Your drive needs a horizon. You act on enthusiasm and belief, like to keep moving, and argue frankly about what is right. Quick to blow up, quick to laugh.',
      traditionOther:
        '{name} throws everything at a new idea and argues about principles. Pacing means {name} needs to walk before talking.',
      affirmation: 'I can finish what I started before I chase what is next.',
      smallThing:
        'Go outside and walk fast for ten minutes the next time you feel cooped up or cross.',
      care: 'Argue with {name} on foot: suggest a walk. Say plainly when a blunt remark went too far.',
    },
    capricorn: {
      short: 'Acts with patience and a plan',
      tradition:
        'Mars is said to be at its best here. Your drive is disciplined and patient: you set a goal, make a plan and climb. You keep your temper and put it to work.',
      traditionOther:
        '{name} works steadily toward long goals and rarely loses control. When {name} turns formal and brief, something has annoyed {name}.',
      affirmation: 'I can stop for the day and still be someone who gets things done.',
      smallThing:
        'Do ten minutes of movement that is not for anything: no counting, no goal, no tracking.',
      care: 'Bring {name} a problem with a time to talk it through. Ask about feelings as well as the plan.',
    },
    aquarius: {
      short: 'Acts on principle, will not be pushed',
      tradition:
        'Your drive runs on principle. You work well for a cause or a team, do things your own way, and cannot be pushed. In an argument you go cool and logical.',
      traditionOther:
        '{name} digs in for a principle and goes cool in a row. If {name} starts sounding like a debate, feelings are running under it.',
      affirmation: 'I can stay in the room when feelings get loud.',
      smallThing:
        'Name out loud, to yourself, the feeling under your last argument. One word is enough.',
      care: 'Give {name} your reasons along with the request. If things go distant, say "I need you to stay in this with me."',
    },
    pisces: {
      short: 'Gentle drive, moved by feeling',
      tradition:
        'Your drive moves like water: around things, not through them. You act on feeling and imagination, work in bursts, and stand up for whoever is being overlooked.',
      traditionOther:
        '{name} works in bursts and avoids a head-on clash. When {name} vanishes mid-argument, it is usually overwhelm.',
      affirmation: 'What I want counts, and I can say it once, clearly.',
      smallThing: 'Start one sentence today with "I want", about something small, and finish it.',
      care: 'If {name} drifts out of a hard talk, ask for a time to finish it: "can we pick this up at seven?"',
    },
  },
};
