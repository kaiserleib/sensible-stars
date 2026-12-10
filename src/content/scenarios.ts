// The scenario questions (docs/design.md → "The tables"): a placement, a moment, and the
// move that suits it. The wrong options come from the two pools at the bottom, so a `right`
// must never read like a pool entry and no pool entry may be good advice anywhere above it.
import type { Scenarios } from './types';

export const SCENARIOS: Scenarios = {
  self: {
    moon: {
      aries: {
        ask: 'Your Moon is in Aries and a small thing has you furious before breakfast. What helps?',
        right: 'Walk fast around the block, then see if it still matters.',
        why: 'An Aries Moon feels first and fast. Moving lets the heat pass before you act on it.',
      },
      taurus: {
        ask: 'Your Moon is in Taurus and this week has upended every plan you made. What helps?',
        right: 'Eat a real meal, sitting down, before you deal with any of it.',
        why: 'A Taurus Moon steadies through the body. Fed and sitting, you can meet the change.',
      },
      gemini: {
        ask: 'Your Moon is in Gemini and your thoughts are running six ways at once. What helps?',
        right: "Call a friend and ask: 'Can I think out loud for ten minutes?'",
        why: 'A Gemini Moon sorts feelings by saying them. Out loud, six thoughts turn out to be two.',
      },
      cancer: {
        ask: 'Your Moon is in Cancer and you have come home raw from a hard day. What helps?',
        right: 'Make something warm, then tell one person the day was hard.',
        why: 'A Cancer Moon recovers by being looked after. You can start, and you can say so.',
      },
      leo: {
        ask: 'Your Moon is in Leo and you feel overlooked after a day of giving. What helps?',
        right: "Tell someone close: 'I could use a kind word tonight.'",
        why: 'A Leo Moon runs on warmth coming back. Asking for it beats waiting to be noticed.',
      },
      virgo: {
        ask: 'Your Moon is in Virgo and you are replaying every mistake from today. What helps?',
        right: 'Write the worry down, then write what a friend would say back.',
        why: 'A Virgo Moon notices every flaw. On paper, that same care can be turned kindly on you.',
      },
      libra: {
        ask: "Your Moon is in Libra and you said 'it's fine' when it wasn't. What helps?",
        right: "Say out loud, alone: 'I felt hurt.' Start with the true word.",
        why: 'A Libra Moon smooths things over on reflex. Naming your own side is how you find it.',
      },
      scorpio: {
        ask: 'Your Moon is in Scorpio and a feeling has sat in you for days, unsaid. What helps?',
        right: 'Write all of it on paper, for your eyes only, then close the book.',
        why: 'A Scorpio Moon feels at full depth, in private. Paper takes all of it and tells no one.',
      },
      sagittarius: {
        ask: 'Your Moon is in Sagittarius and the walls feel close after a heavy week. What helps?',
        right: 'Get out under open sky for twenty minutes, going nowhere.',
        why: 'A Sagittarius Moon needs room. A wide view does for you what a long talk does for others.',
      },
      capricorn: {
        ask: 'Your Moon is in Capricorn and the day went badly. What helps?',
        right: 'Finish one small task, then stop for the night.',
        why: 'A Capricorn Moon settles when something is done. One finished thing lets you rest.',
      },
      aquarius: {
        ask: 'Your Moon is in Aquarius and you can explain why you are upset, but not feel it. What helps?',
        right: "Finish the sentence 'I feel...' with one word, not a theory.",
        why: 'An Aquarius Moon studies a feeling from a distance. One plain word brings it close.',
      },
      pisces: {
        ask: "Your Moon is in Pisces and you have soaked up everyone's mood today. What helps?",
        right: "Take ten quiet minutes alone and ask: 'Which of this is mine?'",
        why: "A Pisces Moon picks up every feeling in the room. Quiet lets you hand back what isn't yours.",
      },
    },
    mercury: {
      aries: {
        ask: 'Your Mercury is in Aries and you have typed a sharp reply in ten seconds flat. What now?',
        right: 'Save it as a draft and read it again in an hour.',
        why: 'An Aries Mercury is quick and direct. An hour keeps the directness and drops the sting.',
      },
      taurus: {
        ask: 'Your Mercury is in Taurus and someone wants your answer this minute. What now?',
        right: "Say: 'I think better slowly. I'll tell you by noon tomorrow.'",
        why: 'A Taurus Mercury decides slowly and well. A named time buys the thinking fairly.',
      },
      gemini: {
        ask: 'Your Mercury is in Gemini and the hard message you need to send has nine points. What now?',
        right: 'Pick the one point that matters most and send only that.',
        why: 'A Gemini Mercury sees every angle at once. One point lands. Nine get skimmed.',
      },
      cancer: {
        ask: 'Your Mercury is in Cancer and a short text from a friend read as cold. What now?',
        right: "Ask them: 'Your message sounded short. Are we okay?'",
        why: 'A Cancer Mercury hears the feeling under the words. Checking beats a night of guessing.',
      },
      leo: {
        ask: 'Your Mercury is in Leo and you were talked over while explaining your own idea. What now?',
        right: "Say: 'I'd like to finish my point,' and then finish it.",
        why: 'A Leo Mercury speaks to be heard, and fairly so. One calm sentence beats a grand exit.',
      },
      virgo: {
        ask: 'Your Mercury is in Virgo and you have rewritten a two-line message four times. What now?',
        right: 'Read it aloud once, change one word at most, and send it.',
        why: 'A Virgo Mercury polishes. The second draft was clear. Kind and sent beats perfect and unsent.',
      },
      libra: {
        ask: 'Your Mercury is in Libra and you have weighed the same choice all week. What now?',
        right: 'Tell a friend both sides out loud and notice which one you defend.',
        why: 'A Libra Mercury weighs fairly, at length. Hearing yourself argue shows where you lean.',
      },
      scorpio: {
        ask: 'Your Mercury is in Scorpio and you suspect there is more behind what someone said. What now?',
        right: "Ask them directly: 'Is there something you haven't said?'",
        why: 'A Scorpio Mercury reads under the surface, often rightly. Asking turns a theory into a fact.',
      },
      sagittarius: {
        ask: 'Your Mercury is in Sagittarius and your honest opinion landed harder than you meant. What now?',
        right: "Say: 'That came out blunt. Can I try again?'",
        why: 'A Sagittarius Mercury tells the truth at full speed. A quick repair keeps the truth.',
      },
      capricorn: {
        ask: 'Your Mercury is in Capricorn and your brief reply was taken as cold. What now?',
        right: "Follow up with the part you skipped: 'And thank you for asking.'",
        why: 'A Capricorn Mercury gets to the point. The point lands better with the warmth said.',
      },
      aquarius: {
        ask: 'Your Mercury is in Aquarius and you are winning a debate the other person finds hurtful. What now?',
        right: "Stop making your case and ask: 'How is this landing for you?'",
        why: 'An Aquarius Mercury loves an idea for its own sake. Checking on the person keeps it friendly.',
      },
      pisces: {
        ask: 'Your Mercury is in Pisces and you hinted at what you need, and nobody caught it. What now?',
        right: "Say it again in one plain sentence that starts with 'I need'.",
        why: 'A Pisces Mercury speaks in impressions: lovely, and easy to miss. A plain sentence gets heard.',
      },
    },
    venus: {
      aries: {
        ask: 'Your Venus is in Aries and you feel taken for granted. Your temper wants a word. What helps?',
        right: "Say plainly: 'I'd like a thank you for that.' Then let it rest.",
        why: 'An Aries Venus loves directly and wants the same back. A plain ask beats a flare.',
      },
      taurus: {
        ask: 'Your Venus is in Taurus and you want a friend to know they matter to you. What helps?',
        right: 'Make them something warm to drink and sit with them a while.',
        why: 'A Taurus Venus says love with comfort and time. Unhurried company is your first language.',
      },
      gemini: {
        ask: 'Your Venus is in Gemini and you feel unappreciated: nobody has asked about your day. What helps?',
        right: "Ask for it: 'Ask me about my day? I have a good story.'",
        why: 'A Gemini Venus feels loved in conversation. Asking for the question is fair, and welcome.',
      },
      cancer: {
        ask: 'Your Venus is in Cancer and you have looked after everyone, and no one has looked after you. What helps?',
        right: "Say: 'I've done a lot of the caring lately. I'd like some back.'",
        why: 'A Cancer Venus gives care freely and hopes it returns. Hoping is quieter than asking.',
      },
      leo: {
        ask: 'Your Venus is in Leo and you want someone to know how much they mean to you. What helps?',
        right: 'Praise them in front of someone else, and be specific.',
        why: 'A Leo Venus loves generously and out loud. Praise with a witness is your kind of gift.',
      },
      virgo: {
        ask: 'Your Venus is in Virgo and the helpful things you do keep going unnoticed. What helps?',
        right: "Point one out, kindly: 'I did that for you. I hoped you'd see.'",
        why: 'A Virgo Venus loves in quiet favours. Quiet is easy to miss. Saying so once is not boasting.',
      },
      libra: {
        ask: 'Your Venus is in Libra and things with a friend have felt one-sided lately. What helps?',
        right: "Say: 'I've done most of the reaching out. Can we even it up?'",
        why: 'A Libra Venus wants things fair and hates a fuss. One plain sentence is not a fuss.',
      },
      scorpio: {
        ask: 'Your Venus is in Scorpio and you are wondering, in silence, if you still matter to someone. What helps?',
        right: "Say it out loud: 'I'd like to hear that I matter to you.'",
        why: 'A Scorpio Venus loves deeply and tests in silence. Saying the need is braver, and kinder.',
      },
      sagittarius: {
        ask: 'Your Venus is in Sagittarius and you want a friend to know you appreciate them. What helps?',
        right: 'Invite them on a walk somewhere neither of you has been.',
        why: 'A Sagittarius Venus loves by sharing the road. A new street and good talk say it for you.',
      },
      capricorn: {
        ask: 'Your Venus is in Capricorn and you show love by showing up, but rarely say it. What helps?',
        right: "Say the words today: 'I'm glad you're in my life.'",
        why: 'A Capricorn Venus proves love by being reliable. The proof is real. People like the words too.',
      },
      aquarius: {
        ask: 'Your Venus is in Aquarius and someone close says you have felt far away lately. What helps?',
        right: 'Tell them one thing you like about them that only you would spot.',
        why: 'An Aquarius Venus loves from a friendly distance. Something only you noticed closes the gap.',
      },
      pisces: {
        ask: 'Your Venus is in Pisces and you have given and given, and now you feel empty. What helps?',
        right: "Say: 'I've run low. I need tonight to fill back up.'",
        why: 'A Pisces Venus gives without counting. Counting a little, out loud, is how the giving lasts.',
      },
    },
    mars: {
      aries: {
        ask: 'Your Mars is in Aries and an argument is heating up fast. What helps?',
        right: "Say: 'I need twenty minutes. I'll come back at half past.'",
        why: 'An Aries Mars lights quickly and cools quickly. Twenty minutes is usually all the fire needs.',
      },
      taurus: {
        ask: 'Your Mars is in Taurus and you have put up with something for weeks without a word. What helps?',
        right: "Say it today, small and plain: 'This has been bothering me.'",
        why: 'A Taurus Mars is patient for a long time, then immovable. Said early, it stays a small talk.',
      },
      gemini: {
        ask: 'Your Mars is in Gemini and you can feel the clever, cutting line arriving. What helps?',
        right: "Swallow the line and say the feeling: 'I'm angry about this.'",
        why: 'A Gemini Mars fights with words, and well. The plain feeling wins less and mends more.',
      },
      cancer: {
        ask: 'Your Mars is in Cancer and you are angry, and it is coming out as silence. What helps?',
        right: "Break the silence with one line: 'I'm upset about earlier.'",
        why: 'A Cancer Mars protects itself by going quiet. One direct line is safer than it feels.',
      },
      leo: {
        ask: 'Your Mars is in Leo and someone has embarrassed you in front of others. What helps?',
        right: 'Wait until the two of you are alone, then say what stung.',
        why: 'A Leo Mars defends its pride with heat. In private, the same pride comes out as dignity.',
      },
      virgo: {
        ask: 'Your Mars is in Virgo and your anger is coming out as a list of their small faults. What helps?',
        right: 'Drop the list and name the one thing you actually need.',
        why: 'A Virgo Mars is precise, even when cross. One real request gets further than ten corrections.',
      },
      libra: {
        ask: "Your Mars is in Libra and you are about to say yes to something you don't want. What helps?",
        right: "Say 'No, I can't do that,' and stop talking.",
        why: 'A Libra Mars would sooner keep the peace than hold a line. A short no often keeps both.',
      },
      scorpio: {
        ask: 'Your Mars is in Scorpio and you are quietly filing a hurt away for good. What helps?',
        right: 'Tell them once, directly, what hurt, before it sets.',
        why: 'A Scorpio Mars remembers, and feels all of it. Said once and soon, a hurt has less to harden into.',
      },
      sagittarius: {
        ask: 'Your Mars is in Sagittarius and you want to walk out in the middle of an argument. What helps?',
        right: "Go, but say it: 'I'm taking a walk. Back in half an hour.'",
        why: 'A Sagittarius Mars needs to move when cornered. Announced, leaving is a break, not a slammed door.',
      },
      capricorn: {
        ask: 'Your Mars is in Capricorn and you have been handed one more job in a full week. What helps?',
        right: "Say: 'I can't take that on this week,' with no apology attached.",
        why: 'A Capricorn Mars can carry almost anything, which is the trouble. A limit is part of good work.',
      },
      aquarius: {
        ask: 'Your Mars is in Aquarius and a disagreement has become a debate about principle. What helps?',
        right: "Park the principle and ask: 'What would help right now?'",
        why: 'An Aquarius Mars fights for the principle. The person in front of you often wants something smaller.',
      },
      pisces: {
        ask: 'Your Mars is in Pisces and you are angry, and already talking yourself out of it. What helps?',
        right: 'Write down what crossed the line before you explain it away.',
        why: 'A Pisces Mars forgives almost before it is cross. The anger is information. Read it first.',
      },
    },
  },
  care: {
    moon: {
      aries: {
        ask: "{name}'s Moon is in Aries and something at work has them fuming. Your first move?",
        right: "Ask: 'Want to walk it off together, or on your own?'",
        why: 'An Aries Moon burns hot and brief. Moving helps it pass, and asking leaves the choice with them.',
      },
      taurus: {
        ask: "{name}'s Moon is in Taurus and a sudden change has rattled them. Your first move?",
        right: "Say: 'Friday is still on. Same time, same place as ever.'",
        why: 'A Taurus Moon feels safe in what stays put. One plan that holds is a real comfort.',
      },
      gemini: {
        ask: "{name}'s Moon is in Gemini and they are worrying out loud, in circles. Your first move?",
        right: 'Listen to the whole loop once without solving any of it.',
        why: 'A Gemini Moon talks its way to calm. An ear helps more than an answer.',
      },
      cancer: {
        ask: "{name}'s Moon is in Cancer and they have gone quiet. Your first move?",
        right: "Ask, don't guess: 'Rough day, or is it us?'",
        why: 'A Cancer Moon goes inward when hurt. A gentle question opens the door without pushing it.',
      },
      leo: {
        ask: "{name}'s Moon is in Leo and they are flat after a day when nobody noticed their work. Your first move?",
        right: 'Tell them one specific thing they did well this week.',
        why: 'A Leo Moon is fed by being seen. Specific praise is a square meal.',
      },
      virgo: {
        ask: "{name}'s Moon is in Virgo and they are fretting over a long list. Your first move?",
        right: "Ask: 'Which one thing on the list can I take?'",
        why: "A Virgo Moon worries in tasks. Offering to take one says 'I see it' better than 'relax' does.",
      },
      libra: {
        ask: "{name}'s Moon is in Libra and they say all is well. It doesn't look well. Your first move?",
        right: "Say: 'You can tell me the untidy version. I won't mind.'",
        why: 'A Libra Moon keeps things pleasant, sometimes at its own cost. Room to be untidy is a gift.',
      },
      scorpio: {
        ask: "{name}'s Moon is in Scorpio and something is wrong, and they aren't saying what. Your first move?",
        right: "Say: 'No need to talk yet. I'm here when you want to.'",
        why: 'A Scorpio Moon opens up in its own time, to people it trusts. Not prying is how you become one.',
      },
      sagittarius: {
        ask: "{name}'s Moon is in Sagittarius and they are restless and low after a week indoors. Your first move?",
        right: "Offer: 'Come for a walk? No talking required.'",
        why: 'A Sagittarius Moon lifts with a horizon. An invitation with no agenda is easy to take up.',
      },
      capricorn: {
        ask: "{name}'s Moon is in Capricorn and they are working late again, saying little. Your first move?",
        right: 'Bring them something to eat and sit nearby for ten minutes.',
        why: 'A Capricorn Moon carries worry as work. Quiet company says they are not alone in it.',
      },
      aquarius: {
        ask: "{name}'s Moon is in Aquarius and they have gone distant after bad news. Your first move?",
        right: "Ask: 'Company or quiet? Either is fine. I'll be next door.'",
        why: 'An Aquarius Moon steps back to think a feeling through. Offered the choice, they return sooner.',
      },
      pisces: {
        ask: "{name}'s Moon is in Pisces and they are overwhelmed and close to tears. Your first move?",
        right: "Sit beside them and say: 'You don't have to explain it.'",
        why: 'A Pisces Moon feels in floods, not sentences. Company without questions lets the water settle.',
      },
    },
    mercury: {
      aries: {
        ask: "{name}'s Mercury is in Aries and a blunt remark of theirs has stung you. Your first move?",
        right: "Say: 'That landed hard. Did you mean it that way?'",
        why: 'An Aries Mercury speaks before the polish goes on. Asking tells you if it was aimed or just fast.',
      },
      taurus: {
        ask: "{name}'s Mercury is in Taurus and you need a decision from them. Your first move?",
        right: "Ask the question, then add: 'Think it over. Tell me Friday?'",
        why: 'A Taurus Mercury thinks at walking pace. A named day gets you a real answer, not a rushed one.',
      },
      gemini: {
        ask: "{name}'s Mercury is in Gemini and their story has changed subject four times. Your first move?",
        right: "Ask: 'Which part of this matters most to you?'",
        why: 'A Gemini Mercury thinks by wandering. A curious question finds the middle of it.',
      },
      cancer: {
        ask: "{name}'s Mercury is in Cancer and you have something hard to tell them. Your first move?",
        right: "Open with the warmth: 'I care about us, so I want to say this.'",
        why: 'A Cancer Mercury hears tone before content. Say the warmth first and the rest can be heard.',
      },
      leo: {
        ask: "{name}'s Mercury is in Leo and they went quiet after you corrected them in company. Your first move?",
        right: "Say in private: 'I'm sorry I corrected you in front of people.'",
        why: 'A Leo Mercury speaks with heart and pride. A repair made in private restores both.',
      },
      virgo: {
        ask: "{name}'s Mercury is in Virgo and their notes on your work ran to twelve points. Your first move?",
        right: "Thank them, then ask: 'Which two matter most?'",
        why: 'A Virgo Mercury shows care in detail. Asking for the top two gets the help without the avalanche.',
      },
      libra: {
        ask: "{name}'s Mercury is in Libra and they can't choose, and keep asking what you think. Your first move?",
        right: "Ask: 'If nobody minded either way, which would you pick?'",
        why: 'A Libra Mercury weighs every view but its own. Your question hands the scales back.',
      },
      scorpio: {
        ask: "{name}'s Mercury is in Scorpio and they keep asking what you really meant. Your first move?",
        right: "Answer in full, nothing held back: 'Here is all I meant.'",
        why: 'A Scorpio Mercury listens for what is unsaid. A complete, plain answer leaves nothing to dig for.',
      },
      sagittarius: {
        ask: "{name}'s Mercury is in Sagittarius and they promised a plan, and no details came. Your first move?",
        right: "Ask for one detail: 'What time, and where do we meet?'",
        why: 'A Sagittarius Mercury paints the big picture. A specific question fills in the corner you need.',
      },
      capricorn: {
        ask: "{name}'s Mercury is in Capricorn and their reply to your long message was 'OK'. Your first move?",
        right: "Ask: 'Is that a happy OK or a busy OK?'",
        why: 'A Capricorn Mercury spends words carefully. Short is not always cold. Asking tells you which.',
      },
      aquarius: {
        ask: "{name}'s Mercury is in Aquarius and they met your worry with an interesting theory. Your first move?",
        right: "Say: 'I don't need a fix yet. Can you just hear it first?'",
        why: 'An Aquarius Mercury helps by thinking. Say which kind of help you want and they can give it.',
      },
      pisces: {
        ask: "{name}'s Mercury is in Pisces and you can't tell what they are asking you for. Your first move?",
        right: "Say back what you heard and ask: 'Have I got that right?'",
        why: 'A Pisces Mercury speaks in feeling and hint. Saying it back turns mist into something clear.',
      },
    },
    venus: {
      aries: {
        ask: "{name}'s Venus is in Aries and you want them to feel appreciated. Your first move?",
        right: "Send it now, while you think of it: 'You were great today.'",
        why: 'An Aries Venus likes affection direct and prompt. Said in the moment, it means the most.',
      },
      taurus: {
        ask: "{name}'s Venus is in Taurus and they seem a little taken for granted. Your first move?",
        right: 'Put your phone away and give them twenty unhurried minutes.',
        why: 'A Taurus Venus measures love in time and presence. Undivided attention is the luxury.',
      },
      gemini: {
        ask: "{name}'s Venus is in Gemini and you want to show you appreciate them. Your first move?",
        right: 'Ask a real question about whatever they are into this week.',
        why: 'A Gemini Venus feels loved when someone is curious about them. Interest is the present.',
      },
      cancer: {
        ask: "{name}'s Venus is in Cancer and they do a great deal of looking after you. Your first move?",
        right: 'Thank them for one caring thing by name, then do one back.',
        why: 'A Cancer Venus loves by tending. Being tended in return, and told it was noticed, means a lot.',
      },
      leo: {
        ask: "{name}'s Venus is in Leo and they made a big effort that nobody remarked on. Your first move?",
        right: "Remark on it: 'I saw how much you put into that. It showed.'",
        why: 'A Leo Venus gives grandly and glows when it is seen. Notice out loud.',
      },
      virgo: {
        ask: "{name}'s Venus is in Virgo and they have quietly mended something of yours. Your first move?",
        right: "Name the exact thing: 'You mended the hinge. Thank you.'",
        why: 'A Virgo Venus loves in small repairs. Thanks with the detail in it shows you noticed too.',
      },
      libra: {
        ask: "{name}'s Venus is in Libra and they always plan the nice things for you both. Your first move?",
        right: "Say: 'I'll plan the next one. You just turn up.'",
        why: 'A Libra Venus keeps things lovely and even. Taking a turn shows the effort goes both ways.',
      },
      scorpio: {
        ask: "{name}'s Venus is in Scorpio and they ask, half joking, if you still like them. Your first move?",
        right: "Answer seriously: 'Yes. Here is what I like most about you.'",
        why: 'A Scorpio Venus jokes about what it most wants to know. A serious answer is the kind one.',
      },
      sagittarius: {
        ask: "{name}'s Venus is in Sagittarius and they have a night out planned without you. Your first move?",
        right: "Say: 'Have a great time. Tell me the best bit tomorrow.'",
        why: 'A Sagittarius Venus feels loved when its freedom is welcome. Cheered off, they come back glad.',
      },
      capricorn: {
        ask: "{name}'s Venus is in Capricorn and they show love by handling things for you. Your first move?",
        right: "Say: 'I know you sorted that for me. It didn't go unseen.'",
        why: 'A Capricorn Venus shows care in errands and reliability. Translate it, and say thanks.',
      },
      aquarius: {
        ask: "{name}'s Venus is in Aquarius and they light up when describing an odd idea of theirs. Your first move?",
        right: 'Ask them to explain it properly, and listen to the end.',
        why: 'An Aquarius Venus wants a friend first. Taking the odd idea seriously is the compliment.',
      },
      pisces: {
        ask: "{name}'s Venus is in Pisces and they have been giving more than they have. Your first move?",
        right: "Say: 'You've done enough today. What can I do for you?'",
        why: 'A Pisces Venus gives until empty and rarely asks. Offering first spares them the asking.',
      },
    },
    mars: {
      aries: {
        ask: "{name}'s Mars is in Aries and your disagreement is getting loud. Your first move?",
        right: "Say: 'Let's stop for now and pick this up in an hour.'",
        why: 'An Aries Mars flares fast and cools fast. A named pause lets you both meet the cooler version.',
      },
      taurus: {
        ask: "{name}'s Mars is in Taurus and they have dug in over a disagreement. Your first move?",
        right: 'Say your side once, plainly, then ask for theirs and listen.',
        why: "A Taurus Mars doesn't move for pushing. Heard out properly, they have room to shift.",
      },
      gemini: {
        ask: "{name}'s Mars is in Gemini and your argument has become a quick-fire debate. Your first move?",
        right: "Say: 'I can't keep up. Can we take one point at a time?'",
        why: 'A Gemini Mars argues at speed, on five fronts. One point at a time makes it a talk again.',
      },
      cancer: {
        ask: "{name}'s Mars is in Cancer and they are clattering about, saying nothing is wrong. Your first move?",
        right: "Say: 'Something seems off. I'd like to hear it when you're ready.'",
        why: 'A Cancer Mars shows anger sideways. An open door, with no guess attached, lets it come out straight.',
      },
      leo: {
        ask: "{name}'s Mars is in Leo and you need to raise something they did that bothered you. Your first move?",
        right: "Raise it in private: 'I respect you, and this bothered me.'",
        why: 'A Leo Mars hears a complaint best with its dignity intact. In private, you can still be direct.',
      },
      virgo: {
        ask: "{name}'s Mars is in Virgo and they keep correcting how you do things. Your first move?",
        right: "Say: 'I've got this one. I'll ask if I want a second opinion.'",
        why: 'A Virgo Mars helps by improving things. You can value the care and still say where it stops.',
      },
      libra: {
        ask: "{name}'s Mars is in Libra and they agreed to your plan a little too quickly. Your first move?",
        right: "Ask: 'Is that a real yes? A no is welcome here.'",
        why: 'A Libra Mars often keeps the peace by agreeing. Making no safe gets you the honest answer.',
      },
      scorpio: {
        ask: "{name}'s Mars is in Scorpio and you can tell something you did still rankles. Your first move?",
        right: "Bring it up yourself: 'I think I hurt you. I'd like to hear it.'",
        why: 'A Scorpio Mars holds a hurt quietly and long. Going first, and early, is how repair starts.',
      },
      sagittarius: {
        ask: "{name}'s Mars is in Sagittarius and they joked about something you are sore about. Your first move?",
        right: "Say: 'Not that one. That subject isn't a joke for me.'",
        why: 'A Sagittarius Mars jokes freely and bluntly. A clear line shows where the edge is, with no speech.',
      },
      capricorn: {
        ask: "{name}'s Mars is in Capricorn and they have turned cold and formal since you disagreed. Your first move?",
        right: "Say: 'I'd rather sort this out than be polite. Can we talk?'",
        why: 'A Capricorn Mars controls anger by going formal. An offer to talk does more than matching the chill.',
      },
      aquarius: {
        ask: "{name}'s Mars is in Aquarius and they bristle whenever you tell them what to do. Your first move?",
        right: "Ask, don't tell: 'Would you be willing to do this part?'",
        why: 'An Aquarius Mars resists orders and answers requests. A real question gets a real yes or no.',
      },
      pisces: {
        ask: "{name}'s Mars is in Pisces and they drift out of the room whenever you disagree. Your first move?",
        right: "Say gently: 'Your side matters to me. I'd like to hear it.'",
        why: 'A Pisces Mars avoids a fight by slipping out of it. Feeling safe is what lets them stay and say it.',
      },
    },
  },
  // About six in ten of the `self` right answers quote something said out loud, and about
  // eight in ten of the `care` ones: the pools match them, so a quotation mark says nothing
  // about which option is right. Keep that when rewording (scenarios.test.ts counts).
  unhelpfulSelf: [
    'Scroll until 2am, then wonder why you feel worse',
    "Tell yourself: 'I'm the problem, and I always have been.'",
    'Send the long text now, all eleven paragraphs of it',
    "Message everyone: 'Something came up,' and cancel indefinitely",
    'Move to the desert and sell crystals',
    'Rehearse the argument in the shower, again, and win it',
    "Say through your teeth: 'I'm fine. Really. It's fine.'",
    "Say: 'It's Mercury, not me. Nothing I can do about it.'",
    'Reread their old messages for clues until it gets dark',
    "Tell yourself: 'It doesn't matter,' and hold it in till it bursts",
    "Decide at midnight: 'New life. Starting with the job.'",
    'Skip dinner to prove a point that nobody is watching',
    "Post online: 'Some people, honestly,' and wait to be asked",
    "Say: 'Give it here, I'll do it,' to three more jobs",
    "Announce: 'I don't need anything from anyone,' and sulk",
    'Check your phone every ninety seconds for a reply',
    'Stay up late to win the argument inside your head',
    "Say: 'Whatever you want is fine,' and resent it for a month",
    "Email your boss before breakfast: 'I quit. Effective now.'",
    "Say: 'Nothing happened. I don't know what you mean.'",
    "Compare your whole life to a stranger's holiday photos",
    "Ask the internet: 'What is wrong with me?' and believe it",
    "Say: 'Sorry, sorry, ignore me. Forget I said anything.'",
    'Buy something big and expensive to feel better by Friday',
    "Open with: 'I have seventeen points,' and make all of them",
    'Go quiet and hope someone notices without being told',
    "Promise yourself: 'A brand new me, starting on Monday.'",
    "Text your ex: 'Quick question, was it me?'",
    "Declare: 'That's it. I'm never trusting anyone again.'",
    'Refresh your horoscope until it agrees with you',
  ],
  unhelpfulOther: [
    "Say: 'I know exactly what you meant,' and act on the guess",
    "Say: 'Leave it, I'll fix it,' without asking if they want that",
    "Say: 'Fine,' keep score, and save it for the next argument",
    "Say: 'If you knew me, I wouldn't have to tell you.'",
    "Say: 'Calm down,' in your most reasonable voice",
    "Explain: 'Here is why that feeling is wrong,' with examples",
    "Say: 'This is just like that time three years ago.'",
    'Go silent, and stay silent until they apologise',
    "Ask their friends: 'What's going on with them?' Never ask them",
    'Check their chart instead of asking them',
    "Say: 'You always do this,' and list the other times",
    "Cut in with: 'Have you tried this? Or this? Or this?'",
    "Say: 'Here is what I would have done,' at some length",
    "Say: 'Sure, fine, whatever you like,' and resent it quietly",
    "Send an article on their flaw: 'Saw this, thought of you.'",
    "Reply: 'k,' and let them wonder what it means",
    "Say: 'Other people have it much worse, you know.'",
    "Say: 'That's just your sign,' and leave it there",
    "Start with: 'Are you awake?' at midnight, as they doze off",
    "Say: 'Give it here, I'll do it properly myself.'",
    "Say: 'Anyway. What's for dinner?' before it gets real",
    "Sigh, and when they ask what is wrong, say: 'Nothing.'",
    'Win the argument, whatever it costs the evening',
    'Storm out without a word about when you will be back',
    "Text them: 'Your faults, numbered, for your reference.'",
    "Say: 'Sounds great,' now, and complain to everyone else later",
    "Say: 'It's not a big deal. You're overreacting.'",
    "Interrupt with: 'That reminds me of my own, worse week.'",
    "Say: 'What you really think is this,' and reply to that",
    'Never mention it again, and never forget it either',
  ],
  // The wrong options beside a synastry `move`. Nearly every move names `{name}` and few
  // quote anything, so these do the same: an option can't be picked by who it mentions.
  unhelpfulPair: [
    'Tell {name} what their sign says is wrong with them',
    'Ask {name} to change first, then wait and watch',
    'Keep a list of what {name} got wrong, for the next argument',
    'Guess what {name} meant, and act on the guess',
    'Wait for {name} to work out what you need without a hint',
    "Tell {name}: 'Calm down,' in your most reasonable voice",
    'Remind {name} of something they did three years ago',
    'Go silent on {name} until they work out why',
    "Ask {name}'s friends what is going on, and never ask {name}",
    "Check {name}'s chart instead of asking how they are",
    'Explain to {name}, with examples, why their feeling is wrong',
    'Offer {name} five fixes before they finish the sentence',
    'Send {name} an article about the flaw you think they have',
    'Agree with {name} out loud, then do it your own way',
    'Raise it with {name} at midnight, just as they doze off',
    "Take {name}'s job over and redo it properly yourself",
    "Tell {name}: 'It's fine,' and bring it up again in a month",
    'Win the argument with {name}, whatever it costs the evening',
    'Text {name} a numbered list of what they could improve',
    'Compare {name} to someone who does it better, out loud',
    "Tell {name}: 'That's just your sign,' and leave it there",
    'Decide what {name} thinks, and reply to that instead',
    'Tell everyone but {name} what is bothering you',
    'Test {name}: say nothing and see whether they notice',
    'Ask {name} a question, then answer it for them',
    'Hint heavily, sigh, and wait for the right question',
    'Save it all up and tell {name} everything on a bad day',
    "Finish {name}'s sentences, especially the hard ones",
    'Tell {name} how you would have done it, at some length',
    'Make a joke and change the subject before it gets real',
  ],
};
