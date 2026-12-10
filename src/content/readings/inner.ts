// The Sun, Moon and rising readings (docs/design.md → "The tables"). Mercury, Venus and
// Mars live in innerPersonal.ts (T14) and are spread in at the bottom.
import type { SignId } from '../../astro/types';
import type { InnerReading, InnerReadings } from '../types';
import { INNER_PERSONAL } from './innerPersonal';

type BySign = Readonly<Record<SignId, InnerReading>>;

// The Sun: who someone is at the centre, what they are proud of, what they give.
const SUN: BySign = {
  aries: {
    short: 'Goes first and starts things',
    tradition:
      'You are at your best at the start of things. You go first, say it straight, and lend your courage to people who are still deciding.',
    traditionOther:
      '{name} is at their best at the start of things: direct, brave, quick. When {name} gets restless, there may be nothing new to begin.',
    affirmation: 'I can start before I feel ready, and I can finish at my own pace.',
    smallThing: 'Pick one thing you have been putting off and do the first five minutes of it now.',
    care: 'Ask {name} what they would start this week if nothing stood in the way, and hear the whole answer.',
  },
  taurus: {
    short: 'Steady, patient, builds to last',
    tradition:
      'You are steady and you build things that last. You know what you like, you take your time, and people rest easier around you.',
    traditionOther:
      '{name} is steady and builds things that last. When {name} keeps saying "we\'ll see", the pace has been too quick.',
    affirmation: 'I can go slowly and still get there.',
    smallThing:
      'Make one thing with your hands today, a meal or a mended thing, and do it without hurrying.',
    care: 'Give {name} notice before a change of plan this week, and ask what would make it easier.',
  },
  gemini: {
    short: 'Curious, quick, full of questions',
    tradition:
      'You are curious about nearly everything. You collect ideas, pass them on, and introduce people who would like each other.',
    traditionOther:
      '{name} is curious about nearly everything. When {name} changes the subject twice in a minute, boredom has set in.',
    affirmation: 'I can be interested in many things without finishing them all.',
    smallThing: 'Look up one thing you wondered about this week and tell someone what you found.',
    care: 'Ask {name} what they have been reading or watching, then ask a second question about it.',
  },
  cancer: {
    short: 'Protective, looks after their own',
    tradition:
      'You look after people. You remember what matters to them, make any place feel like home, and guard your own fiercely.',
    traditionOther:
      '{name} looks after people and remembers what matters to them. When {name} turns prickly, nobody has been looking after {name}.',
    affirmation: 'I can look after myself as carefully as I look after everyone else.',
    smallThing:
      'Do one small kind thing for someone at home today, then one the same size for yourself.',
    care: 'Do one small looking-after job for {name} this week, the sort {name} usually does for others.',
  },
  leo: {
    short: 'Warm, generous, glad to be seen',
    tradition:
      'You are warm and generous, and you light up when you are seen. You put your whole heart in, and people feel bigger around you.',
    traditionOther:
      '{name} is warm, generous and wholehearted. When {name} goes flat, it may be a while since anyone noticed the effort.',
    affirmation: 'I am worth noticing on an ordinary day, not only when I shine.',
    smallThing:
      'Show one person something you made or did this week, and let them say something nice.',
    care: 'Tell {name} one specific thing they did well this week. Say it plainly and mean it.',
  },
  virgo: {
    short: 'Useful, careful, notices details',
    tradition:
      'You make things work better. You notice the detail others miss, you like to be useful, and your help is practical and exact.',
    traditionOther:
      '{name} notices the detail others miss. When {name} starts correcting small things, worry is usually underneath.',
    affirmation: 'Good enough is good enough today, and so am I.',
    smallThing: 'Fix one small thing that has been bothering you, then stop and call it done.',
    care: 'Thank {name} for one specific piece of help this week, and name what it made easier.',
  },
  libra: {
    short: 'Fair, gracious, seeks balance',
    tradition:
      'You are fair and gracious. You see both sides, put people at ease, and care that things are balanced, pleasant and well made.',
    traditionOther:
      '{name} is fair and puts people at ease. When {name} says "I don\'t mind", a preference is often being kept quiet.',
    affirmation: 'I can say what I want and still be kind.',
    smallThing:
      'Arrange one shelf or table the way you like to see it, and take ten minutes over it.',
    care: 'Ask {name} what they would pick if nobody else had a say, and go with it once this week.',
  },
  scorpio: {
    short: 'Intense, private, all or nothing',
    tradition:
      'You go deep. You are private, loyal and hard to fool, and you would rather have one true thing than ten pleasant ones.',
    traditionOther:
      '{name} is private, loyal and hard to fool. When {name} gives one-word answers, something was noticed and not yet said.',
    affirmation: 'I can let someone see a little more of me and still be safe.',
    smallThing:
      'Spend fifteen minutes on the thing that absorbs you completely, with the door closed.',
    care: 'Keep one thing {name} told you entirely to yourself, and tell {name} one true thing in return.',
  },
  sagittarius: {
    short: 'Adventurous, frank, looks far ahead',
    tradition:
      'You want the bigger picture. You are frank, hopeful and hungry to learn, and you make other people believe more is possible.',
    traditionOther:
      '{name} is frank, hopeful and hungry to learn. When {name} gets fidgety and blunt, life has probably got too small lately.',
    affirmation: 'I can find something new right where I am.',
    smallThing:
      'Walk down a street you have never walked, or read ten pages about a place you have not been.',
    care: 'Ask {name} what they have learned lately, and suggest a short walk somewhere neither of you knows.',
  },
  capricorn: {
    short: 'Ambitious, disciplined, plays long',
    tradition:
      'You play the long game. You are disciplined, dependable and dry, and you are proud of what you have built by showing up.',
    traditionOther:
      '{name} is disciplined and dependable. When {name} talks only about work, worth is being counted in output again.',
    affirmation: 'I am worth something on the days I produce nothing.',
    smallThing: 'Write down three things you finished this month, and read the list once.',
    care: 'Tell {name} one thing you admire that has nothing to do with what {name} gets done.',
  },
  aquarius: {
    short: 'Independent, original, for the group',
    tradition:
      'You think for yourself. You are original, principled and friendly to everyone, and you care about what is fair for the whole group.',
    traditionOther:
      '{name} thinks for themselves and cares about the group. When {name} turns cool and abstract, something has got too personal.',
    affirmation: 'I can belong without becoming like everyone else.',
    smallThing: 'Send one odd idea you have been keeping to a friend who would enjoy it.',
    care: 'Invite {name} to something with friends this week, and make it easy to say no.',
  },
  pisces: {
    short: 'Dreamy, compassionate, imaginative',
    tradition:
      'You feel your way through. You are imaginative and compassionate, you see the best in people, and you forgive easily.',
    traditionOther:
      '{name} is imaginative and compassionate. When {name} loses track of time, {name} is somewhere good; a gentle nudge is enough.',
    affirmation: 'What I imagine is worth something, even before it is useful.',
    smallThing:
      'Spend ten minutes with music, a drawing or a daydream, and make nothing useful of it.',
    care: 'Offer {name} a quiet twenty minutes this week with no plan, and ask what they have been imagining.',
  },
};

// The Moon: what someone needs to feel safe, and how they are when tired or upset.
const MOON: BySign = {
  aries: {
    short: 'Feels fast, needs to act on it',
    tradition:
      'Your feelings arrive fast and hot, and pass quickly. You feel safe when you can do something about it straight away.',
    traditionOther:
      '{name} feels things fast and gets over them fast. When {name} cannot sit still, a feeling is looking for somewhere to go.',
    affirmation: 'I can feel it fully and still choose what I do next.',
    smallThing:
      'When a feeling spikes today, walk briskly for five minutes before you answer anyone.',
    care: 'When {name} is wound up, suggest a walk together and save the talking for the way back.',
  },
  taurus: {
    short: 'Safe with comfort and routine',
    tradition:
      'You feel safe with familiar comforts: good food, a soft chair, a steady routine. Your feelings are slow to rise and slow to leave.',
    traditionOther:
      '{name} feels safe with familiar comforts. When {name} wants the same film and the same meal again, the week has been unsettling.',
    affirmation: 'I am safe even when things are changing.',
    smallThing: 'Eat one proper meal today sitting down, with nothing else in your hands.',
    care: 'Bring {name} something small and familiar this week, a favourite snack or a cup of tea.',
  },
  gemini: {
    short: 'Talks feelings through to know them',
    tradition:
      'You find out what you feel by talking or writing it through. You feel safe with someone to tell and something new to think about.',
    traditionOther:
      '{name} finds out what the feeling is by talking. When {name} jokes about it at speed, a worry is probably underneath.',
    affirmation: 'I do not have to explain a feeling before I am allowed to have it.',
    smallThing: 'Write down what you feel in three plain words, with no reasons attached.',
    care: 'Let {name} talk it through to the end without offering a fix, then ask how it sounds now.',
  },
  cancer: {
    short: 'Safe at home with familiar people',
    tradition:
      'The Moon is at home here. You feel deeply, remember everything, and feel safe in a familiar place with people who know you.',
    traditionOther:
      '{name} feels deeply and needs a familiar place to land. When {name} withdraws, something probably hurt, and it is worth asking.',
    affirmation: 'I am not too much. My feelings are allowed to be this size.',
    smallThing: 'Wrap up in something soft with a warm drink, and stay put for ten minutes.',
    care: 'Ask {name} "did something land badly?" after a withdrawal, and wait for the answer.',
  },
  leo: {
    short: 'Safe when warmly appreciated',
    tradition:
      'You feel safe when you are appreciated and wanted. Your feelings are big, warm and visible, and you are generous with comfort.',
    traditionOther:
      '{name} feels safe when appreciated. When {name} gets loud or sulks, {name} may feel overlooked: ask, do not guess.',
    affirmation: 'I am loved on the quiet days too.',
    smallThing: 'Ask one person for a hug or a kind word today, in so many words.',
    care: 'Greet {name} properly this week: stop what you are doing, look up, and say you are glad.',
  },
  virgo: {
    short: 'Worries in details, soothes by helping',
    tradition:
      'You feel safe when the details are handled and you can help. Worry shows up as fussing, and care shows up as practical favours.',
    traditionOther:
      '{name} feels safe when the details are handled. When {name} lists what could go wrong, {name} is worried, not criticising.',
    affirmation: 'My worried thoughts are thoughts, not forecasts.',
    smallThing:
      'Write down the worry that is loudest, then write what the evidence for it actually is.',
    care: 'Ask {name} which worry is loudest today, and listen without saying it is nothing.',
  },
  libra: {
    short: 'Safe when everyone is getting on',
    tradition:
      'You feel safe when the people around you are at peace. You soothe, smooth and compromise, and a harsh room wears on you.',
    traditionOther:
      '{name} feels safe when everyone is getting on. When {name} agrees very quickly, the peace may be costing {name} something.',
    affirmation: 'I can disagree with someone and still be close to them.',
    smallThing: 'Write one sentence that starts "It bothered me when", and leave it unedited.',
    care: 'Ask {name} "what would you like, really?" and take the second answer, not the polite first one.',
  },
  scorpio: {
    short: 'Feels deeply, shows very little',
    tradition:
      'You feel everything at full strength and show very little of it. You feel safe with people who have earned your trust and kept it.',
    traditionOther:
      '{name} feels at full strength and shows little. When {name} says "it\'s fine" very evenly, it is usually not small.',
    affirmation: 'I can trust slowly, and slowly still counts.',
    smallThing: 'Write down what you are really feeling, unedited, then close the notebook.',
    care: 'Be plain with {name} this week: say what you mean, do what you said, and do not press for more.',
  },
  sagittarius: {
    short: 'Safe with room to roam',
    tradition:
      'You feel safe when you have room: open space, a loose calendar, something to look forward to. You cheer up by getting out.',
    traditionOther:
      '{name} needs room to feel all right. When {name} jokes past a hard subject, the talk has started to feel like a cage.',
    affirmation: 'I can sit with a hard feeling. Staying is not the same as being stuck.',
    smallThing: 'Step outside for ten minutes and look at the farthest thing you can see.',
    care: 'Make a heavy talk easier on {name}: ask "want to walk while we do this?"',
  },
  capricorn: {
    short: 'Safe when things are in order',
    tradition:
      'You feel safe when things are in order and you are useful. Feelings get handled like tasks: quietly, competently, and often alone.',
    traditionOther:
      '{name} feels safe when things are in order. Worry tends to come out as work: when {name} is busiest, something may be weighing.',
    affirmation: 'I am allowed to rest before everything is finished.',
    smallThing: 'Pick the time you stop working tonight, and tell one person what it is.',
    care: 'Take one job off the list for {name} without being asked, then ask how the day really went.',
  },
  aquarius: {
    short: 'Steps back to think feelings over',
    tradition:
      'You step back from a feeling to look at it. You feel safe with space, friends who do not crowd you, and time to think it over.',
    traditionOther:
      '{name} steps back from a feeling to look at it. When {name} goes cool and reasonable, {name} is likely thinking, not leaving.',
    affirmation: 'I can let someone close without losing my room to think.',
    smallThing:
      'Notice where in your body today is sitting: jaw, chest or stomach. Name it, no more.',
    care: 'When {name} asks for space, agree when you two will talk again, then leave the gap alone.',
  },
  pisces: {
    short: 'Soaks up the feelings of others',
    tradition:
      'You soak up the feelings around you, sometimes before your own. You feel safe with quiet, gentleness, and time alone to drain it off.',
    traditionOther:
      '{name} soaks up the mood of every room. When {name} is worn out after company, some of what {name} carried was not theirs.',
    affirmation: 'I can tell which feelings are mine and put the rest down.',
    smallThing:
      'Lie down for ten minutes with the phone in another room, and ask which feelings are yours.',
    care: 'After a busy day, ask {name} whether they want company or quiet, and take either answer gladly.',
  },
};

// The rising sign: how someone comes across on first meeting, their default manner.
const ASC: BySign = {
  aries: {
    short: 'Comes across bold and direct',
    tradition:
      'You come across as direct and full of go. People meet your confidence first, and you tend to walk in and get things moving.',
    traditionOther:
      '{name} comes across bold and direct. When {name} interrupts, it is usually eagerness, and "let me finish" is fair to say.',
    affirmation: 'I can arrive with all my spark and still leave room for others.',
    smallThing: 'In your next conversation, ask one question before you say what you think.',
    care: 'Say yes to one spur-of-the-moment plan from {name} this week, if it suits you too.',
  },
  taurus: {
    short: 'Comes across calm and unhurried',
    tradition:
      'You come across as calm, solid and unhurried. People relax around you, and you take a while to warm to anything new.',
    traditionOther:
      '{name} comes across calm and unhurried. When {name} says little at first, {name} is getting the measure of things.',
    affirmation: 'My steadiness is welcome, even when I say very little.',
    smallThing: 'Before you walk into the next room, unclench your jaw and take one slow breath.',
    care: 'Let {name} settle in before asking for an opinion: offer a drink and ten easy minutes first.',
  },
  gemini: {
    short: 'Comes across chatty and curious',
    tradition:
      'You come across as quick, chatty and curious. You start conversations easily and seem to know a little about everything.',
    traditionOther:
      '{name} comes across chatty and quick. When {name} talks faster than usual, nerves are likely; a slow reply from you helps.',
    affirmation: 'I can let a silence sit. I do not have to fill it.',
    smallThing: 'In one conversation today, let a pause last three full seconds before you speak.',
    care: 'Ask {name} one question this week and let the answer wander wherever it goes.',
  },
  cancer: {
    short: 'Comes across gentle and guarded',
    tradition:
      'You come across as gentle and a little guarded. You read the room before you step in, and you warm up once you feel safe.',
    traditionOther:
      '{name} comes across gentle and guarded. When {name} stays beside the one familiar face, the room is still being read.',
    affirmation: 'I can walk in as I am, before I know the mood of the room.',
    smallThing: 'Say hello first to one person today, before you have worked out their mood.',
    care: 'Arrive together with {name}, not separately, the next time you both go somewhere new.',
  },
  leo: {
    short: 'Comes across warm and confident',
    tradition:
      'You come across as warm, confident and hard to miss. You enter a room as if glad to be there, and people tend to look up.',
    traditionOther:
      '{name} comes across warm and hard to miss. When {name} is unusually quiet in company, {name} may not feel welcome.',
    affirmation: 'I can share the light and lose none of my own.',
    smallThing: 'Give one sincere compliment in the first minute of your next conversation.',
    care: 'Ask {name} to tell a favourite story to someone new this week, and enjoy it again.',
  },
  virgo: {
    short: 'Comes across modest and observant',
    tradition:
      'You come across as modest, neat and observant. You notice what needs doing before you say a word, and you often simply do it.',
    traditionOther:
      '{name} comes across modest and observant. When {name} starts clearing plates at a party, {name} is settling nerves.',
    affirmation: 'I am welcome here before I have been helpful.',
    smallThing: 'Start your next conversation with something about you, not an offer to help.',
    care: 'Hand {name} a drink and a seat at your next get-together, before {name} finds a job to do.',
  },
  libra: {
    short: 'Comes across charming and agreeable',
    tradition:
      'You come across as charming, polished and easy to be with. You find common ground quickly and make introductions feel simple.',
    traditionOther:
      '{name} comes across charming and agreeable. When {name} echoes whoever spoke last, {name} is keeping things smooth.',
    affirmation: 'People can like me when I am not being agreeable.',
    smallThing: 'Offer one honest opinion early in a conversation today, about something small.',
    care: 'Ask {name} for an opinion this week and thank {name} for it, most of all if it differs from yours.',
  },
  scorpio: {
    short: 'Comes across intense and reserved',
    tradition:
      'You come across as intense, reserved and hard to read. You watch before you speak, and people sense you miss very little.',
    traditionOther:
      '{name} comes across reserved and intense. When {name} holds your eye and says little, {name} is listening closely.',
    affirmation: 'I can offer something small about myself and still keep my privacy.',
    smallThing: 'Open your next conversation by offering one small fact about your own day.',
    care: 'Skip the personal questions with {name} at first: share something of yours and leave a gap.',
  },
  sagittarius: {
    short: 'Comes across jovial and outspoken',
    tradition:
      'You come across as cheerful, open and outspoken. You talk to strangers like old friends and say what you think with a laugh.',
    traditionOther:
      '{name} comes across cheerful and outspoken. When {name} blurts something blunt, it is fair to say "ouch" and ask what was meant.',
    affirmation: 'I can slow down enough to hear the answer.',
    smallThing: 'Before you give an opinion today, ask "do you want my honest view?" and wait.',
    care: 'Invite {name} along to something new to you both this week, and let the talk range.',
  },
  capricorn: {
    short: 'Comes across serious and capable',
    tradition:
      'You come across as serious, capable and older than your years. You are reserved at first, and your dry humour comes out later.',
    traditionOther:
      '{name} comes across serious and capable. When {name} stays formal with you, {name} is likely being careful, not cold.',
    affirmation: 'I can let people see me relaxed and still be taken seriously.',
    smallThing: 'Smile first at the next person you greet, before any business gets discussed.',
    care: 'Start with something light when you see {name}, and save the plans for second.',
  },
  aquarius: {
    short: 'Comes across friendly but detached',
    tradition:
      'You come across as friendly, original and slightly apart. You are easy with everyone, and you keep a little distance all the same.',
    traditionOther:
      '{name} comes across friendly and slightly apart. When {name} watches from the edge, {name} is often content there. Ask.',
    affirmation: 'I can be different and still be easy to know.',
    smallThing:
      'Tell one person something personal and small today, not an idea: how you slept will do.',
    care: 'Ask {name} for the unusual take on something this week, and enjoy it without debating it.',
  },
  pisces: {
    short: 'Comes across soft and dreamy',
    tradition:
      'You come across as soft, dreamy and kind. You blend into whatever room you enter, and people tell you things without knowing why.',
    traditionOther:
      '{name} comes across soft and dreamy. When {name} drifts off mid-conversation, the room has got too much; a quiet spot helps.',
    affirmation: 'I can keep my own shape in any room.',
    smallThing:
      'Before your next conversation, press both feet into the floor and notice how you feel.',
    care: 'Ask {name} "what do you think?" and wait through the pause. The answer is worth it.',
  },
};

export const INNER: InnerReadings = {
  sun: SUN,
  moon: MOON,
  asc: ASC,
  ...INNER_PERSONAL,
};
