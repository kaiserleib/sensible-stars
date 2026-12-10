// The zodiac teach cards (T16). Each card is shown before its facts are first asked, so
// the facts it states (element, mode, ruler, dates, opposite, a planet's meaning, a
// house's theme, an aspect's angle and feel) are worded as `zodiac.ts` words them.
import type { TeachCards } from './types';

export const TEACH: TeachCards = {
  sign: {
    aries: {
      body: 'Aries is cardinal fire, ruled by Mars: the one who goes first. Known for courage, plain speaking and a fast start. The Sun is here Mar 21 to Apr 19, from the March equinox. Its opposite is Libra.',
    },
    taurus: {
      body: 'Taurus is fixed earth, ruled by Venus: steady, and fond of good things. Known for patience, loyalty and knowing what it likes. The Sun is here Apr 20 to May 20. Its opposite is Scorpio.',
    },
    gemini: {
      body: 'Gemini is mutable air, ruled by Mercury: quick, curious, happy to hold two ideas at once. Known for wit, questions and good conversation. The Sun is here May 21 to Jun 20. Its opposite is Sagittarius.',
    },
    cancer: {
      body: 'Cancer is cardinal water, ruled by the Moon: the one who starts the caring. Known for memory, loyalty and a soft centre, well guarded. The Sun is here Jun 21 to Jul 22, from the June solstice. Its opposite is Capricorn.',
    },
    leo: {
      body: 'Leo is fixed fire, ruled by the Sun: a steady warmth that people gather round. Known for generosity, pride and a big heart. The Sun is here Jul 23 to Aug 22. Its opposite is Aquarius.',
    },
    virgo: {
      body: 'Virgo is mutable earth, ruled by Mercury: a mind that works with its hands. Known for care, craft and noticing what needs doing. The Sun is here Aug 23 to Sep 22. Its opposite is Pisces.',
    },
    libra: {
      body: 'Libra is cardinal air, ruled by Venus: the one who opens the conversation and keeps it fair. Known for tact, taste and seeing both sides. The Sun is here Sep 23 to Oct 22, from the September equinox. Its opposite is Aries.',
    },
    scorpio: {
      body: 'Scorpio is fixed water, ruled by Pluto: deep feeling that holds its course. Known for focus, loyalty and wanting the whole truth. The Sun is here Oct 23 to Nov 21. Its opposite is Taurus.',
    },
    sagittarius: {
      body: 'Sagittarius is mutable fire, ruled by Jupiter: a flame that travels. Known for honesty, humour and a wide horizon. The Sun is here Nov 22 to Dec 21. Its opposite is Gemini.',
    },
    capricorn: {
      body: 'Capricorn is cardinal earth, ruled by Saturn: the one who sets out on the long climb. Known for patience, dry humour and getting it done. The Sun is here Dec 22 to Jan 19, from the December solstice. Its opposite is Cancer.',
    },
    aquarius: {
      body: 'Aquarius is fixed air, ruled by Uranus: ideas held firmly, for the good of the group. Known for independence, fairness and thinking for itself. The Sun is here Jan 20 to Feb 18. Its opposite is Leo.',
    },
    pisces: {
      body: 'Pisces is mutable water, ruled by Neptune: feeling that takes the shape of the room. Known for imagination, kindness and reading a mood. The Sun is here Feb 19 to Mar 20. Its opposite is Virgo.',
    },
  },
  element: {
    fire: {
      body: 'The fire signs are Aries, Leo and Sagittarius. They share warmth, nerve and a need to act. Fire begins with enthusiasm and asks its questions afterwards. At its best it lights the way for other people.',
      smallThing:
        'Do ten minutes of something that warms you up: a brisk walk, a dance in the kitchen.',
    },
    earth: {
      body: 'The earth signs are Taurus, Virgo and Capricorn. They share patience, common sense and a trust in what can be touched. Earth shows its care by doing: the meal, the lift home, the mended shelf.',
      smallThing: 'Step outside for five minutes and notice three things you can touch.',
    },
    air: {
      body: 'The air signs are Gemini, Libra and Aquarius. They share curiosity, fairness and a need to talk it through. Air understands a thing by naming it, and brings people together by sharing ideas.',
      smallThing:
        'Ask someone a question you do not know the answer to, and listen to all of the reply.',
    },
    water: {
      body: 'The water signs are Cancer, Scorpio and Pisces. They share deep feeling, long memory and an ear for what goes unsaid. Water knows how the room feels before anyone has spoken.',
      smallThing:
        'Write down how you feel right now in three plain words. None of them needs fixing.',
    },
  },
  mode: {
    cardinal: {
      body: 'The cardinal signs are Aries, Cancer, Libra and Capricorn. Each one opens a season, and each one starts things: a dash, a home, a conversation, a climb. Cardinal signs lead by going first.',
      smallThing:
        'Start one thing you have been putting off. Give it ten minutes, then stop if you like.',
    },
    fixed: {
      body: 'The fixed signs are Taurus, Leo, Scorpio and Aquarius. Each one sits in the middle of a season and keeps it going. Fixed signs sustain: loyal, steady, hard to push, and good at finishing.',
      smallThing:
        'Go back to one thing you have already begun, and give it ten more minutes today.',
    },
    mutable: {
      body: 'The mutable signs are Gemini, Virgo, Sagittarius and Pisces. Each one closes a season and makes ready for the next. Mutable signs adapt: they adjust, translate and stay light on their feet.',
      smallThing: 'Change one small plan on purpose today, and notice that the day still holds.',
    },
  },
  planet: {
    sun: {
      body: 'The Sun stands for who you are at the centre: what makes you feel most like yourself. It spends about a month in each sign, so your Sun sign is the one your birthday falls in. On your wheel it is the circle with a dot.',
    },
    moon: {
      body: 'The Moon stands for what you need to feel safe: your moods, your comforts, how you rest. It changes sign about every two and a half days, so finding yours takes a birth date and sometimes a birth time. On your wheel it is the crescent.',
    },
    mercury: {
      body: 'Mercury stands for how you think and talk: how you learn, explain, joke and argue a point. It never strays far from the Sun, so yours is in your Sun sign or the one next door. On your wheel it is the circle with horns.',
    },
    venus: {
      body: 'Venus stands for how you love and what you enjoy: your taste, your affection, what feels good to you. It stays within two signs of the Sun. On your wheel it is the circle with a cross beneath, like a hand mirror.',
    },
    mars: {
      body: 'Mars stands for how you act and argue: your drive, your temper, how you go after what you want. It takes about two years to go round the zodiac. On your wheel it is the circle with an arrow.',
    },
    jupiter: {
      body: 'Jupiter stands for where you grow: where you are generous, hopeful and quick to say yes. It spends about a year in each sign, so classmates often share one. On your wheel its glyph looks a little like a 4.',
    },
    saturn: {
      body: 'Saturn stands for where you build discipline: the slow work, the limits worth respecting, the skills that take years. It spends about two and a half years in each sign. On your wheel its glyph looks a little like an h.',
    },
    uranus: {
      body: 'Uranus stands for where you break the mould: where you want room, and do things your own way. It spends about seven years in each sign, so you share yours with people near your age. Find its glyph on your wheel.',
    },
    neptune: {
      body: 'Neptune stands for where you dream: imagination, ideals, what you long for. It spends about fourteen years in each sign, so most people your age share yours. On your wheel it is the trident.',
    },
    pluto: {
      body: 'Pluto stands for where you change deeply: what you face, let go of and rebuild. It is the slowest of all, twelve to thirty years in a sign, so a whole generation shares it. Find its glyph on your wheel.',
    },
    asc: {
      body: 'Your rising sign stands for how you meet the world: your manner, your first impression. It is the sign that was rising in the east when you were born. It changes about every two hours, so it needs a birth time. It begins your 1st house.',
    },
  },
  // One sentence per house: the content checker allows no line breaks inside a string.
  houses: [
    {
      body: 'The 1st house is self and first impressions, and it begins with your rising sign. The 2nd is money and what you value. The 3rd is talk, siblings, short trips: your everyday comings and goings.',
    },
    {
      body: 'The 4th house is home and family: your roots. The 5th is play, romance, making things: what you do for the joy of it. The 6th is work, health, daily routine: the habits that keep you going.',
    },
    {
      body: 'The 7th house is partners and close one-to-ones: the people you meet face to face. The 8th is shared resources and trust. The 9th is travel, study, beliefs: whatever widens your view.',
    },
    {
      body: 'The 10th house is career and reputation: the work you do in public view. The 11th is friends and groups: your people. The 12th is rest, solitude, the unseen: sleep, dreams and time alone.',
    },
  ],
  aspect: {
    conjunction: {
      body: 'A conjunction is two planets side by side, 0 degrees apart. It feels merged: the two act as one, and it can be hard to tell them apart. What to do with it: notice when both are speaking at once, and point them somewhere on purpose.',
    },
    sextile: {
      body: 'A sextile is two planets 60 degrees apart, two signs along. It feels helpful: the two get on, and lend a hand when asked. What to do with it: ask. A sextile gives the most to people who use it.',
    },
    square: {
      body: 'A square is two planets 90 degrees apart, three signs along. It feels like friction: each wants its own way. What to do with it: practise. Squares are where people build skill, because nothing there comes for free.',
    },
    trine: {
      body: 'A trine is two planets 120 degrees apart, usually in the same element. It feels flowing: the two understand each other without effort. What to do with it: use it on purpose. Easy gifts are the ones that get taken for granted.',
    },
    opposition: {
      body: 'An opposition is two planets 180 degrees apart, across the wheel. It feels like a tug of war: when one pulls, the other pulls back. What to do with it: give each a turn. The aim is balance, not a winner.',
    },
  },
};
