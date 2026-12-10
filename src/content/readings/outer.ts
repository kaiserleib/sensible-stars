// The 60 outer readings: Jupiter, Saturn, Uranus, Neptune and Pluto in every sign
// (docs/design.md → "The tables"). Jupiter is where growth comes easily and where it is
// overdone; Saturn's small things are all routines that can start today. Uranus, Neptune
// and Pluto are read as a generation's style, and every one of them says so.
import type { OuterReadings } from '../types';

/** Opens every Uranus, Neptune and Pluto tradition: these signs belong to a generation. */
const SHARED = 'You share this with everyone born within a few years of you.';

export const OUTER: OuterReadings = {
  jupiter: {
    aries: {
      short: 'Grows by going first',
      tradition:
        'Luck seems to meet you when you go first. You grow by starting things, before you feel ready. The same faith can start more than one week can hold.',
      affirmation: 'One thing begun today is enough to be proud of.',
      smallThing:
        'Spend ten minutes on the first step of something you have wanted to learn. Only the first step.',
    },
    taurus: {
      short: 'Grows slowly, and it lasts',
      tradition:
        'You grow the slow way, and it lasts. Good things tend to find you while you are patient and enjoying what is here. Comfort is where you overdo it.',
      affirmation: 'I have enough today, and I can enjoy it without earning more first.',
      smallThing:
        'Eat one meal today with no screen, slowly, and name three things about it that you like.',
    },
    gemini: {
      short: 'Grows by asking questions',
      tradition:
        'You grow by asking. Luck comes through conversations, odd facts and whoever you happened to sit beside. With so many doors open, it is easy to go through none.',
      affirmation: 'I can know a little about a lot and still go deep on one thing.',
      smallThing:
        'Look up one thing you wondered about this week, then tell one person what you found.',
    },
    cancer: {
      short: 'Grows by looking after people',
      tradition:
        'Tradition calls this Jupiter at its best. You grow by looking after people, and care tends to come back to you. You overdo it by feeding everyone but yourself.',
      affirmation: 'The care I give so easily is mine to receive too.',
      smallThing:
        'Message someone who once looked after you, and thank them for one particular thing they did.',
    },
    leo: {
      short: 'Grows by giving wholeheartedly',
      tradition:
        'You grow by giving with your whole heart. Your warmth makes people braver, and good luck tends to follow your generosity. Grand gestures are where you overdo it.',
      affirmation: 'My warmth counts even when nobody claps.',
      smallThing:
        'Give one person a compliment today that is true, specific, and about something they did.',
    },
    virgo: {
      short: 'Grows by getting details right',
      tradition:
        'You grow by being useful and getting small things right. Your luck looks like skill, because you practised. You overdo it by improving what was already fine.',
      affirmation: 'I can call it done while I can still see how to improve it.',
      smallThing:
        'Learn one small trick for a tool you use every day: a shortcut, a setting, a better knot.',
    },
    libra: {
      short: 'Grows through other people',
      tradition:
        'You grow through other people. Luck tends to arrive as an introduction, a partner or a fair deal. Where you overdo it is in agreeing, to keep things pleasant.',
      affirmation: 'Being fair to other people includes saying what I would like.',
      smallThing:
        'Ask a friend what they are looking forward to this week, and listen to the whole answer.',
    },
    scorpio: {
      short: 'Grows by going deep',
      tradition:
        'You grow by going deep. Hard questions give you more than small talk ever did, and you find luck where others do not look. All or nothing is where you overdo it.',
      affirmation: 'I can care about something deeply and hold it lightly today.',
      smallThing:
        'Read or listen for ten minutes about a subject you only half understand, and write down one question.',
    },
    sagittarius: {
      short: 'Grows by exploring',
      tradition:
        'Jupiter rules this sign, so it is at home here. You grow by exploring: far places, big questions, the long view. Hope comes easily. So does promising too much.',
      affirmation: 'I can be hopeful and still promise only what fits in my week.',
      smallThing:
        'Walk down a street or path near home that you have never taken, and notice three things on it.',
    },
    capricorn: {
      short: 'Grows by earning it',
      tradition:
        'You grow by earning it. Your luck tends to be patience, and a plan that paid off years later. Work is where you overdo it: you trust only what was hard to get.',
      affirmation: 'A good thing I did not work for is still mine to enjoy.',
      smallThing:
        'Write down three things that went well this year, and what you did to help each one along.',
    },
    aquarius: {
      short: 'Grows through ideas and friends',
      tradition:
        'You grow through ideas and through friends. Luck tends to come from groups, odd interests and people unlike you. You overdo it by loving people in theory.',
      affirmation: 'I can care about everyone and still show up for one person.',
      smallThing:
        'Send a friend a song, an article or an idea that made you think of them, and say why.',
    },
    pisces: {
      short: 'Grows by kindness and imagination',
      tradition:
        'Jupiter is the old ruler of this sign. You grow by kindness and imagination, and people tend to be kind back. You overdo it by giving until nothing is left.',
      affirmation: 'I can give a lot and still keep some for myself.',
      smallThing:
        'Do one small kind thing for a stranger today, like holding a door, and tell nobody about it.',
    },
  },

  saturn: {
    aries: {
      short: 'Builds courage in small steps',
      tradition:
        'You are hard on yourself about courage: did you act soon enough, and on your own. Tradition says Saturn slows Aries down. Nerve that is built slowly holds.',
      affirmation: 'A small start still counts as brave.',
      smallThing:
        'Take a ten-minute walk at the same time every day, starting today. Keep it short on purpose.',
    },
    taurus: {
      short: 'Builds security, slowly and solidly',
      tradition:
        'You are hard on yourself about having enough: money, comfort, something put by. You build slowly, and what you build stays up. Patience is your discipline.',
      affirmation: 'I am allowed to feel safe with what I have today.',
      smallThing:
        'Set a fixed time for one proper meal a day, eaten sitting down. Start with the next one.',
    },
    gemini: {
      short: 'Builds a careful, thorough mind',
      tradition:
        'You hold yourself to a high standard on knowing enough and saying it right. You think before you speak, and it shows. A mind trained this carefully keeps improving.',
      affirmation: 'I can say "I am not sure yet" and still be taken seriously.',
      smallThing:
        'Write three lines in a notebook at the same time each day, starting tonight. Any three lines.',
    },
    cancer: {
      short: 'Builds safety by being the strong one',
      tradition:
        'You are hard on yourself about needing people, so you become the one who is needed. You hold a home together. Being looked after is the skill that comes slowly.',
      affirmation: 'Needing someone does not make me a burden.',
      smallThing:
        'Pick a time each evening to check in with yourself: one word for how you feel, said out loud. Begin tonight.',
    },
    leo: {
      short: 'Builds confidence the slow way',
      tradition:
        'Your inner critic is loudest about being seen, so you wait until the work is perfect to show it. Confidence comes to you the slow way, by doing, and then it stays.',
      affirmation: 'I do not need to earn the right to take up space.',
      smallThing:
        'Start a weekly habit today: show one person one thing you made or did, before it is finished.',
    },
    virgo: {
      short: 'Builds skill through steady practice',
      tradition:
        'You are hard on yourself about mistakes, and you notice every one. The same eye makes you very good at what you do. Steady practice is what pays you back.',
      affirmation: 'A mistake is information, not a verdict on me.',
      smallThing: 'End each working day by writing down one thing you did well. Start with today.',
    },
    libra: {
      short: 'Builds fair and lasting commitments',
      tradition:
        'Tradition calls Saturn strong here. You take fairness and promises seriously, and you feel it sharply when you let anyone down. The commitments you make last.',
      affirmation: 'I can disappoint someone a little and still be a good person.',
      smallThing:
        'Once a week, list what you have promised people. Start today, and pick one small promise to hand back.',
    },
    scorpio: {
      short: 'Builds trust slowly and keeps it',
      tradition:
        'You are hard on yourself about staying in control, and you trust slowly. Tradition reads that as depth, not coldness. What you commit to, you see through.',
      affirmation: 'I can let someone see a little more of me, at my own pace.',
      smallThing:
        'Choose a time each night when your phone goes into another room. Tonight is the first night.',
    },
    sagittarius: {
      short: 'Builds beliefs that have been tested',
      tradition:
        'You expect a lot of yourself about what you believe, and whether you know enough to say so. You test an idea before you trust it, so the ones you keep are sturdy.',
      affirmation: 'What I know today is enough to stand on while I learn more.',
      smallThing:
        'Read ten pages of one book at the same time every day. Read the first ten today.',
    },
    capricorn: {
      short: 'Builds a life brick by brick',
      tradition:
        'Saturn rules this sign, so it is at home here. You are hard on yourself about achievement and rarely feel finished. Your patience builds things that outlast a mood.',
      affirmation: 'My worth is not the same thing as my output.',
      smallThing:
        'Pick a fixed bedtime for this week, and set an alarm for thirty minutes before it. Start tonight.',
    },
    aquarius: {
      short: 'Builds on principle, for the group',
      tradition:
        'Saturn is the old ruler of this sign. You hold yourself to your principles, and you are hard on yourself about where you fit. You are the one who keeps a group fair.',
      affirmation: 'I belong, even when I disagree with everyone in the room.',
      smallThing:
        'Choose one friend to message on the same day each week, and send the first message today.',
    },
    pisces: {
      short: 'Builds a frame around its dreams',
      tradition:
        'You are hard on yourself in a vague way, as if you owed everyone something. Saturn here gives dreams a frame. Your kindness lasts longest when it has edges.',
      affirmation: 'My kindness can have a closing time.',
      smallThing:
        'Mark the same fifteen minutes each day as yours alone, and write it in the calendar. Take the first today.',
    },
  },

  uranus: {
    aries: {
      short: 'A generation of restless pioneers',
      tradition: `${SHARED} Tradition calls yours a generation of pioneers: quick to try the new thing, slow to ask leave.`,
      affirmation: 'I can do it my own way without doing it alone.',
      smallThing:
        'Try a way of moving you never do, for five minutes today: skip, dance, balance on one leg.',
    },
    taurus: {
      short: 'A generation rethinking what has worth',
      tradition: `${SHARED} Yours rethinks what has worth: money, food, the land. Change comes to you slowly, and then it holds.`,
      affirmation: 'Changing one habit leaves the rest of me in place.',
      smallThing:
        'Sit in a different chair for one meal today, and notice what you can see from there.',
    },
    gemini: {
      short: 'A generation with new ways to talk',
      tradition: `${SHARED} Yours finds new ways to talk and to learn: quick minds, new words, many threads going at once.`,
      affirmation: 'One finished thought is worth three that I chased.',
      smallThing: 'Call someone today that you would normally message. Five minutes is plenty.',
    },
    cancer: {
      short: 'A generation remaking home and family',
      tradition: `${SHARED} Yours remakes home and family, and shows that a household can take more than one shape.`,
      affirmation: 'The home I make counts, whatever shape it takes.',
      smallThing: 'Give one thing at home a new place today: a chair, a lamp, a picture.',
    },
    leo: {
      short: 'A generation of bold self-expression',
      tradition: `${SHARED} Yours insists on being itself, out loud, and treats self-expression as something anyone may do.`,
      affirmation: 'I can be fully myself and leave room for others to be too.',
      smallThing: 'Wear something today that you usually save for an occasion.',
    },
    virgo: {
      short: 'A generation reinventing daily work',
      tradition: `${SHARED} Yours reinvents daily work: new tools, new methods, a better way to do an ordinary thing.`,
      affirmation: 'I can try a new way before I am sure it is the best way.',
      smallThing: "Swap the order of two tasks on today's list, and see whether anything minds.",
    },
    libra: {
      short: 'A generation rewriting partnership',
      tradition: `${SHARED} Yours rewrites the rules of partnership, and asks that love be fair as well as kind.`,
      affirmation: 'It is fair to want closeness and freedom, and to ask for both.',
      smallThing: 'Say your preference first, once, today: the meal, the film or the route.',
    },
    scorpio: {
      short: 'A generation unafraid of taboos',
      tradition: `${SHARED} Yours talks about what used to be unsayable: money, death, desire. You would rather know.`,
      affirmation: 'I can face a hard truth and still be gentle with myself.',
      smallThing:
        'Tell one person one small true thing today that you would normally keep to yourself.',
    },
    sagittarius: {
      short: 'A generation questioning old beliefs',
      tradition: `${SHARED} Yours questions the beliefs it was handed and goes looking for its own, often far from home.`,
      affirmation: 'Changing my mind is a kind of learning.',
      smallThing:
        'Read one page today by someone you expect to disagree with, just to see how they put it.',
    },
    capricorn: {
      short: 'A generation rebuilding the rules',
      tradition: `${SHARED} Yours looks at old rules and institutions and asks which still work. Then, patiently, it rebuilds.`,
      affirmation: 'I can question a rule and still respect the people who keep it.',
      smallThing: 'Stop work ten minutes early today, and spend them doing nothing useful at all.',
    },
    aquarius: {
      short: 'A generation of outsiders, together',
      tradition: `${SHARED} Uranus rules this sign. Yours is at ease with invention, and finds its people by being different.`,
      affirmation: 'What is odd about me is useful to someone.',
      smallThing:
        'Turn your notifications off for the next twenty minutes, and see what you reach for.',
    },
    pisces: {
      short: 'A generation blurring old lines',
      tradition: `${SHARED} Yours blurs old lines: between art forms, faiths, kinds of people. Imagination is its tool.`,
      affirmation: 'I can stay open to everything and keep my feet on the floor.',
      smallThing: 'Take ten minutes outside today at a time you are usually indoors, and look up.',
    },
  },

  neptune: {
    aries: {
      short: 'A generation dreaming of fresh starts',
      tradition: `${SHARED} Yours dreams of fresh starts and brave causes, and believes one person acting can matter.`,
      affirmation: 'My ideals can be big and my next step small.',
      smallThing:
        'Daydream on purpose for five minutes: picture the first morning of something you would love to begin.',
    },
    taurus: {
      short: 'A generation dreaming of plenty',
      tradition: `${SHARED} Yours dreams of plenty and of the earth: good food, growing things, beauty you can touch.`,
      affirmation: 'There is something lovely within reach of where I am sitting.',
      smallThing: 'Take a warm bath or shower tonight with the lights low, and do not hurry it.',
    },
    gemini: {
      short: 'A generation dreaming in words',
      tradition: `${SHARED} Yours dreams in words and ideas, and believes the right story can change a mind.`,
      affirmation: 'I can tell a hopeful story and still check it against the facts.',
      smallThing: 'Read one page of a novel before bed tonight, out loud if you like.',
    },
    cancer: {
      short: 'A generation dreaming of home',
      tradition: `${SHARED} Yours dreams of home and belonging, and feels the past as something close and warm.`,
      affirmation: 'I can miss what was and still be at home in today.',
      smallThing:
        'Put on a song you loved as a child tonight, and let it play all the way through.',
    },
    leo: {
      short: 'A generation dreaming of glamour',
      tradition: `${SHARED} Yours dreams of romance and glamour: the stage, the screen, a life lived in colour.`,
      affirmation: 'My ordinary days are worth being present for.',
      smallThing: 'Draw something badly for ten minutes tonight. Nobody needs to see it.',
    },
    virgo: {
      short: 'A generation dreaming of useful work',
      tradition: `${SHARED} Yours dreams of being useful, and finds meaning in service and in work done properly.`,
      affirmation: 'I matter on the days I am no use to anyone.',
      smallThing:
        'Put your screens away thirty minutes before bed tonight, and do something quiet with your hands.',
    },
    libra: {
      short: 'A generation dreaming of peace',
      tradition: `${SHARED} Yours dreams of peace, and of love between equals, and believes people can get along.`,
      affirmation: 'I can want peace and still say when something is wrong.',
      smallThing: 'Play three songs you love tonight, and do nothing else while they are on.',
    },
    scorpio: {
      short: 'A generation drawn to hidden depths',
      tradition: `${SHARED} Yours is drawn to what lies under the surface: mystery, depth, feeling at full strength.`,
      affirmation: 'A strong feeling can pass through me without taking the wheel.',
      smallThing:
        "Before sleep, write five lines: last night's dream if you have it, or whatever is on your mind.",
    },
    sagittarius: {
      short: 'A generation dreaming of far horizons',
      tradition: `${SHARED} Yours dreams of far horizons and one wide world, and looks for meaning beyond the usual maps.`,
      affirmation: 'Some of the meaning I am looking for is right here.',
      smallThing:
        'Close your eyes for five minutes tonight and walk, in your head, through a place you love.',
    },
    capricorn: {
      short: 'A generation dreaming of solid ground',
      tradition: `${SHARED} Yours dreams of something solid: work that means something, and structures people can trust.`,
      affirmation: 'I can hold a high standard and forgive what falls short of it.',
      smallThing:
        'Lie down for ten minutes this evening with no task and no phone, and let your mind wander.',
    },
    aquarius: {
      short: 'A generation dreaming of connection',
      tradition: `${SHARED} Yours dreams of a connected world, where a good idea can reach anyone, anywhere.`,
      affirmation: 'I can be connected to many and close to a few.',
      smallThing: 'Watch the clouds or the rain for five minutes today, with nothing in your ears.',
    },
    pisces: {
      short: 'A generation dreaming without borders',
      tradition: `${SHARED} Neptune rules this sign. Yours dreams without borders, and feels what other people feel.`,
      affirmation: 'I can feel for others and still know which feelings are mine.',
      smallThing: 'Hum or sing along to one song today, quietly or not.',
    },
  },

  pluto: {
    aries: {
      short: 'A generation transforming independence',
      tradition: `${SHARED} Yours changes things by starting over, and has the nerve to begin again from very little.`,
      affirmation: 'I can begin again without burning down what came before.',
      smallThing:
        'Write down one thing you are angry about, read it through once, and put the paper in the bin.',
    },
    taurus: {
      short: 'A generation transforming wealth',
      tradition: `${SHARED} Yours changes what wealth and comfort mean, and learns what is truly worth keeping.`,
      affirmation: 'Letting one thing go still leaves me plenty.',
      smallThing: 'Find one thing you own and never use, and put it by the door to give away.',
    },
    gemini: {
      short: 'A generation transforming ideas',
      tradition: `${SHARED} Yours changes how people think and talk. A new idea travels fast in your hands.`,
      affirmation: 'I can drop an old idea and thank it for getting me here.',
      smallThing: 'Delete ten old notes, photos or messages that you have no reason to keep.',
    },
    cancer: {
      short: 'A generation transforming home',
      tradition: `${SHARED} Yours changes what home and family mean, and knows what feeling safe is worth.`,
      affirmation: 'I can hold my people close with an open hand.',
      smallThing:
        'Clear one drawer at home for ten minutes. Keep what you use, and let one thing go.',
    },
    leo: {
      short: 'A generation transforming the self',
      tradition: `${SHARED} Yours changes what it means to be an individual, and takes its own power seriously.`,
      affirmation: 'I am strong enough to share the spotlight.',
      smallThing:
        'Think of one small embarrassment you still replay. Say "that is done" out loud, once.',
    },
    virgo: {
      short: 'A generation transforming work',
      tradition: `${SHARED} Yours changes how people work and look after themselves, one careful fix at a time.`,
      affirmation: 'I can mend one thing and leave the rest alone for today.',
      smallThing:
        'Cross one thing off your list today without doing it, because it no longer matters.',
    },
    libra: {
      short: 'A generation transforming partnership',
      tradition: `${SHARED} Yours changes what a fair partnership is, and is not content with peace on the surface.`,
      affirmation: 'An honest disagreement can leave a friendship standing.',
      smallThing:
        'Name one small score you are keeping with someone. Write it down, and tear the paper up.',
    },
    scorpio: {
      short: 'A generation transforming what is hidden',
      tradition: `${SHARED} Pluto rules this sign. Yours looks straight at what others hide, and is not easily shocked.`,
      affirmation: 'I can loosen my grip and keep my strength.',
      smallThing:
        'Pick one small thing you cannot control today. Say "not mine to steer", and leave it be.',
    },
    sagittarius: {
      short: 'A generation transforming belief',
      tradition: `${SHARED} Yours changes what people believe, and prefers a hard truth to a comfortable story.`,
      affirmation: 'Being sure of something does not stop me listening.',
      smallThing: 'Write down one opinion you have outgrown, and one line on what you think now.',
    },
    capricorn: {
      short: 'A generation transforming authority',
      tradition: `${SHARED} Yours changes who holds authority, and how, and expects the people in charge to earn it.`,
      affirmation: 'I can carry my share of the weight, and only my share.',
      smallThing:
        'Find one small rule you made for yourself, like answering at once, and let it slide today.',
    },
    aquarius: {
      short: 'A generation transforming community',
      tradition: `${SHARED} Yours changes how people join together, and what a community can do with new tools.`,
      affirmation: 'My small part in something large is still a part.',
      smallThing: 'Mute one group chat for a week, the one that takes more than it gives.',
    },
    pisces: {
      short: 'A generation transforming compassion',
      tradition: `${SHARED} Yours changes what compassion and faith ask of people, and feels the troubles of the world keenly.`,
      affirmation: 'I can care about the whole world and rest tonight anyway.',
      smallThing:
        'Think of one worry that belongs to someone else. Picture handing it back, kindly.',
    },
  },
};
