// The daily sky: what Tonight's Sky says about the Moon, its phase, the heaviest transit
// and a retrograde. Weather and mood, never events (docs/design.md -> "Vesper's rules").
import type { DailyText } from './types';

export const DAILY: DailyText = {
  // Each mood names its sign so the line stands on its own wherever it is drawn.
  moon: {
    aries: {
      mood: 'The Moon is in Aries tonight: quick and a little impatient. A good evening to start the thing, not to finish it.',
    },
    taurus: {
      mood: 'A Taurus Moon tonight: slow, steady and fond of comfort. A good evening for a real meal, eaten sitting down.',
    },
    gemini: {
      mood: 'The Moon is in Gemini tonight: curious and talkative, with many tabs open. A good evening for one good conversation.',
    },
    cancer: {
      mood: 'The Moon is at home in Cancer tonight: tender and a bit protective. A good evening for whatever makes home feel like home.',
    },
    leo: {
      mood: 'A Leo Moon tonight: warm, generous and glad to be seen. A good evening for telling someone what you like about them.',
    },
    virgo: {
      mood: 'The Moon is in Virgo tonight: observant and useful. A good evening for putting one small thing right, and only one.',
    },
    libra: {
      mood: 'A Libra Moon tonight: gracious and fair-minded. A good evening for good company, and for hearing the other side out.',
    },
    scorpio: {
      mood: 'The Moon is in Scorpio tonight: private, intent and in no mood for small talk. A good evening for one honest sentence.',
    },
    sagittarius: {
      mood: 'A Sagittarius Moon tonight: restless, hopeful, eyes on the horizon. A good evening for learning one new thing.',
    },
    capricorn: {
      mood: 'The Moon is in Capricorn tonight: sober and practical. A good evening for a short list, and for stopping when it is done.',
    },
    aquarius: {
      mood: 'An Aquarius Moon tonight: cool-headed and friendly from a slight distance. A good evening for the long view.',
    },
    pisces: {
      mood: "The Moon is in Pisces tonight: soft, dreamy and open to other people's moods. A good evening for music and an early night.",
    },
  },
  phases: [
    {
      name: 'New Moon',
      note: 'The sky is dark and the month starts over. Tradition says begin here. One small intention, written down, is plenty.',
    },
    {
      name: 'Waxing Crescent',
      note: 'A thin first light. Tradition says take the first step while the plan is still small. Five minutes counts.',
    },
    {
      name: 'First Quarter',
      note: 'Half lit and climbing. Tradition calls this the first snag, where the plan meets real life. Adjust it and keep going.',
    },
    {
      name: 'Waxing Gibbous',
      note: "Nearly full. Tradition says refine, don't restart. Look at what is almost working and tidy one corner of it.",
    },
    {
      name: 'Full Moon',
      note: 'Everything is lit. Tradition says look at what has grown since the dark, and say thank you for some of it out loud.',
    },
    {
      name: 'Waning Gibbous',
      note: 'The light starts to go. Tradition says pass it on: share what you learned, return what you borrowed, thank someone.',
    },
    {
      name: 'Last Quarter',
      note: 'Half lit and falling. Tradition says clear out. Pick one thing on your list that can simply come off it.',
    },
    {
      name: 'Waning Crescent',
      note: 'A last sliver before the dark. Tradition says rest. Nothing needs starting tonight. Go to bed a little early.',
    },
  ],
  // `{natal}` is always the object of "your": the nouns are singular and plural
  // ("mind", "feelings"), so no verb or "it" may lean on it.
  transit: {
    sun: {
      easy: {
        tradition:
          'Tradition says the Sun lights up your {natal} today. A good day to be seen doing what you are good at.',
      },
      hard: {
        tradition:
          'Tradition says the Sun glares at your {natal} today. If something chafes, name it plainly and carry on.',
      },
    },
    mercury: {
      easy: {
        tradition:
          'Tradition says words come easily around your {natal} today. A good day to say the thing you have been drafting.',
      },
      hard: {
        tradition:
          'Tradition says talk and your {natal} may snag today. Ask what was meant before deciding what was meant.',
      },
    },
    venus: {
      easy: {
        tradition:
          'Tradition says Venus is kind to your {natal} today. A good day to enjoy something on purpose, and to say thank you.',
      },
      hard: {
        tradition:
          'Tradition says Venus tugs at your {natal} today. If you want comfort, pick the kind you would still like tomorrow.',
      },
    },
    mars: {
      easy: {
        tradition:
          'Tradition says Mars lends your {natal} some push today. A good day to do the job you have been walking around.',
      },
      hard: {
        tradition:
          'Tradition says Mars rubs against your {natal} today. If your temper runs short, move first and answer second.',
      },
    },
    jupiter: {
      easy: {
        tradition:
          'Tradition says Jupiter gives your {natal} some room today. A good day to notice what is going well, and why.',
      },
      hard: {
        tradition:
          'Tradition says Jupiter may stretch your {natal} too far today. Say yes to one thing and let that be enough.',
      },
    },
    saturn: {
      easy: {
        tradition:
          'Tradition says Saturn steadies your {natal} today. A good day for a plain routine, done properly.',
      },
      hard: {
        tradition:
          'Tradition says Saturn leans on your {natal} today. If things feel heavy, do the next small piece and stop there.',
      },
    },
  },
  quiet: [
    'Nothing in the sky is pressing on your chart tonight. A quiet sky is good news: the evening is yours.',
    'No transits within reach tonight. Tradition has nothing to add, which is a pleasant thing for tradition to say.',
    'A quiet sky tonight. The planets are minding their own business. You are free to mind yours.',
    'Nothing is close to your chart tonight. Ordinary evenings are where most of a good life gets lived.',
    'The sky is leaving your chart alone tonight. No weather to plan around: do the next ordinary thing.',
    'A quiet sky. Nothing to push against and nothing to wait for. A good night for whatever you already had in mind.',
  ],
  retro: {
    mercury:
      'Mercury is retrograde. Nothing is broken. Re-read it before you send it, and check the time and the place twice.',
    venus:
      'Venus is retrograde. Tradition says look again at what you already have. Thank someone who has been around a while.',
    mars: 'Mars is retrograde. Tradition says ease off. Finish something old before starting something new, and sleep on angry replies.',
  },
};
