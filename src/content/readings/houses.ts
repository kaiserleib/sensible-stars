// The twelve houses (T16). A house card's tradition is composed by `src/lore`:
// `inHouse[planet]` + the house's theme from `HOUSE_THEMES` + a full stop, so every phrase
// here ends on a word that all twelve themes can follow.
import type { HouseReadings } from '../types';

export const HOUSES: HouseReadings = {
  houses: [
    // 1st: self and first impressions
    {
      affirmation: 'I can walk in as myself and let that be enough.',
      smallThing: 'Wear the thing you feel most like yourself in today, for no occasion at all.',
    },
    // 2nd: money and what you value
    {
      affirmation: 'My worth is not a number, and I can still look at the numbers calmly.',
      smallThing: 'Write down three things you value that cost nothing. Do one of them today.',
    },
    // 3rd: talk, siblings, short trips
    {
      affirmation: 'My words do not have to be clever to be worth saying.',
      smallThing: 'Send two lines to a sibling or an old friend. No news needed, just hello.',
    },
    // 4th: home and family
    {
      affirmation: 'I can make a corner of any place feel like mine.',
      smallThing: 'Clear one surface at home for ten minutes, then sit down next to it.',
    },
    // 5th: play, romance, making things
    {
      affirmation: 'I am allowed to make something badly, just for the fun of it.',
      smallThing:
        'Make something with your hands for ten minutes: a doodle, a tune, a snack. Show no one.',
    },
    // 6th: work, health, daily routine
    {
      affirmation: 'Small, dull habits are how I look after myself.',
      smallThing: 'Eat one real meal today, sitting down, with nothing else in your hands.',
    },
    // 7th: partners and close one-to-ones
    {
      affirmation: 'I can stay myself and still stay close.',
      smallThing: 'Ask one person a question about their day, and listen without fixing anything.',
    },
    // 8th: shared resources and trust
    {
      affirmation: 'I can let someone help me and still be whole.',
      smallThing: 'Keep one small promise today, the kind nobody would chase you for.',
    },
    // 9th: travel, study, beliefs
    {
      affirmation: 'I can be sure of what I think and still be curious.',
      smallThing:
        'Walk down a street you have never walked, for ten minutes, phone in your pocket.',
    },
    // 10th: career and reputation
    {
      affirmation: 'What people think of my work is not the whole of me.',
      smallThing:
        'Write down one thing you did well this week, in one plain sentence. Read it twice.',
    },
    // 11th: friends and groups
    {
      affirmation: 'I belong in the room without having to earn my seat.',
      smallThing: 'Thank one friend for one specific thing, in a message, today.',
    },
    // 12th: rest, solitude, the unseen
    {
      affirmation: 'Time alone is not time wasted. It is how I come back.',
      smallThing:
        'Sit somewhere quiet for ten minutes with nothing to do. Let your thoughts wander off.',
    },
  ],
  inHouse: {
    sun: 'You come alive around',
    moon: 'Your feelings gather around',
    mercury: 'Your mind keeps returning to',
    venus: 'You find pleasure in',
    mars: 'Your drive goes into',
    jupiter: 'You grow through',
    saturn: 'You build patience and skill around',
    uranus: 'You break the mould around',
    neptune: 'Your imagination drifts toward',
    pluto: 'You change most deeply through',
  },
};
