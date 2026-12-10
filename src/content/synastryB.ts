// The synastry readings for the 21 pairs without a Sun or a Moon, in two tones.
// Keys are `synKey` order: the earlier body first. The text never says who holds which
// body ("one of you ... the other ..."), because the same reading is shown either way round.
import type { SynastryReadings } from './types';

export const SYNASTRY_B: SynastryReadings = {
  'mercury-mercury': {
    easy: {
      tradition:
        "Tradition says your two minds run at a similar speed. You tend to catch each other's meaning quickly, and half a sentence is often enough.",
      affirmation: 'I can enjoy being understood and still say the whole sentence.',
      smallThing:
        'Ask {name} about something they are thinking over this week, and listen to the long version.',
      move: 'Ask {name} what is on their mind, and hear the long version.',
    },
    hard: {
      tradition:
        'Your minds work by different methods: one may talk to find out, the other think first and speak after. This pair gets to practise making room for both.',
      affirmation: 'I can check what was meant before I answer what I heard.',
      smallThing:
        'Tell {name} how you think best, out loud or on your own first, and ask which way is theirs.',
      move: 'Tell {name} how you think best, and ask how they do.',
    },
  },
  'mercury-venus': {
    easy: {
      tradition:
        'Talk and liking meet easily here. One of you tends to find the kind way to put things and the other enjoys hearing it, so conversation is a pleasure in itself.',
      affirmation: 'I can say the kind thing out loud instead of only thinking it.',
      smallThing:
        'Send {name} one specific compliment in writing this week: what they did, and why you liked it.',
      move: 'Send {name} one specific compliment in writing.',
      smallThingPartner:
        'Write {name} a short note saying one thing you love about them, and leave it where they will find it.',
    },
    hard: {
      tradition:
        'One of you leans toward saying it straight, the other toward keeping things pleasant. Plain can land as cold and tact as dodging. This pair gets to practise both at once.',
      affirmation: 'I can tell the truth and keep the warmth in my voice.',
      smallThing:
        'Tell {name} one true thing you have been softening or holding back, and begin with what you value about them.',
      move: 'Tell {name} one true thing kindly, starting with what you value.',
    },
  },
  'mercury-mars': {
    easy: {
      tradition:
        'Words and drive work together here. One of you sparks the ideas and the other gets them moving, and a debate between you feels like sport, not a fight.',
      affirmation: 'I can turn a good talk into one next step.',
      smallThing:
        'Pick one idea you and {name} keep talking about, and spend fifteen minutes on its first step together.',
      move: "Spend fifteen minutes with {name} on an idea's first step.",
    },
    hard: {
      tradition:
        'Talk heats up fast between you. One may push a point while the other is still thinking, and discussion tips into contest. This pair gets to practise slowing down.',
      affirmation: 'I can be curious in the middle of a disagreement.',
      smallThing:
        'Ask {name} one real question about their point, the next time you disagree, before you make your own.',
      move: 'Ask {name} one question about their point before making yours.',
    },
  },
  'mercury-jupiter': {
    easy: {
      tradition:
        'Tradition gives this pair big conversations. One of you brings the questions and the details, the other the wide view, and ideas grow when you talk.',
      affirmation: 'I can be glad of someone who makes my thinking bigger.',
      smallThing:
        'Tell {name} one idea of yours that got better after you talked it over with them, and thank them for it.',
      move: 'Thank {name} for one idea of yours they made better.',
    },
    hard: {
      tradition:
        'One of you thinks in details and the other in big pictures. Plans can grow in the telling, and facts can feel like cold water. This pair gets to practise pinning it down.',
      affirmation: 'I can dream out loud and be clear about what I am promising.',
      smallThing:
        'Write down, after your next plan with {name}, who is doing what by when. Both read it.',
      move: 'Write down who does what by when, and read it with {name}.',
    },
  },
  'mercury-saturn': {
    easy: {
      tradition:
        'Talk between you is steady. One of you brings the thoughts and the other gives them a patient hearing and some structure, so what gets said tends to be meant.',
      affirmation: 'I can be someone whose word is easy to rely on.',
      smallThing:
        "Ask {name}'s advice on one real question this week, and tell them afterwards what you did with it.",
      move: "Ask {name}'s advice on a real question, then report back.",
    },
    hard: {
      tradition:
        'Words get weighed heavily here. One of you may hear criticism where help was meant, or go quiet where an answer was wanted. This pair gets to practise correcting kindly.',
      affirmation: 'I can offer a correction as help, and hear one without shrinking.',
      smallThing:
        'Say one specific appreciation for each criticism you give {name} this week. Keep count if it helps.',
      move: 'Give {name} one appreciation for each criticism.',
    },
  },
  'mercury-asc': {
    easy: {
      tradition:
        "One of you comes across in a way the other finds easy to talk to. Conversation starts without effort, and you tend to read each other's manner correctly.",
      affirmation: 'I can start the conversation without rehearsing it.',
      smallThing:
        'Start a conversation with {name} this week about something that is not logistics.',
      move: 'Start a talk with {name} that is not about logistics.',
    },
    hard: {
      tradition:
        'How one of you comes across and how the other talks can miss: a joke lands as a jab, a quiet face reads as disapproval. This pair gets to practise asking.',
      affirmation: 'I can ask what a look meant instead of deciding for myself.',
      smallThing:
        'Ask {name} instead of guessing, once this week: "I could not tell how that landed. How did it?"',
      move: 'Ask {name} how your words landed instead of guessing.',
    },
  },
  'venus-venus': {
    easy: {
      tradition:
        'You like things in similar ways. Tastes, comforts and ways of showing fondness line up, so time together tends to be pleasant without much planning.',
      affirmation: 'I can enjoy what is easy without waiting for a catch.',
      smallThing:
        'Do one small thing you both enjoy this week, on purpose, and say out loud that you like doing it with {name}.',
      move: 'Do one thing you both enjoy, and tell {name} you liked it.',
      smallThingPartner:
        'Give {name} ten unhurried minutes, phones in another room: a slow dance in the kitchen or a long hug.',
    },
    hard: {
      tradition:
        'You show liking in different ways. One may give time where the other gives words or treats, and kindness can get lost on the way. This pair gets to practise translating.',
      affirmation: 'I can show care in the way the other person can take it in.',
      smallThing:
        'Tell {name} one way you show you care that might be easy to miss, and ask them for one of theirs.',
      move: 'Trade with {name} one way each of you shows care.',
    },
  },
  'venus-mars': {
    easy: {
      tradition:
        'Tradition calls this pair lively. One of you tends to start things and the other to enjoy them, so there is banter, quick warmth and a wish to go and do things together.',
      affirmation: 'I can bring my liveliness and enjoy theirs.',
      smallThing:
        'Invite {name} to do something active with you this week: a walk, a game, a job that needs two.',
      move: 'Invite {name} to do something active with you.',
      smallThingPartner:
        'Ask {name} out for a walk at dusk this week, just the two of you, and tell them one thing you find attractive in them.',
    },
    hard: {
      tradition:
        'There is spark here, and it can come out as teasing that goes too far, or as pushing when the other wants ease. This pair gets to practise the quick repair.',
      affirmation: 'I can be playful and still notice when it has stopped being fun.',
      smallThing:
        'Go back to {name} the same day, after your next sharp moment, and say: "That came out wrong. Can I try again?"',
      move: 'Go back to {name} after a sharp moment and ask to try again.',
    },
  },
  'venus-jupiter': {
    easy: {
      tradition:
        "Tradition counts this among the most generous pairs. You bring out each other's good humour, and laughter, treats and encouragement come easily.",
      affirmation: 'I can be generous without keeping score.',
      smallThing:
        'Give {name} the bigger half of something this week, the good seat or the last biscuit, and enjoy doing it.',
      move: 'Give {name} the bigger half of something, and enjoy doing it.',
    },
    hard: {
      tradition:
        'Good times between you can run away with themselves: one more round, one more treat, one more promise. The warmth is real. This pair gets to practise enjoying enough.',
      affirmation: 'I can enjoy enough and stop while it is still good.',
      smallThing:
        'Agree the limit with {name} before your next outing or treat: how long, how much, or what time you go home.',
      move: 'Agree a limit with {name} before a treat: how long, how much.',
    },
  },
  'venus-saturn': {
    easy: {
      tradition:
        'Fondness and steadiness support each other here. One of you brings warmth and the other reliability, and liking tends to last because it is backed by showing up.',
      affirmation: 'I can show I care by doing what I said I would.',
      smallThing:
        'Do one small favour for {name} that you said you would get round to, and tell them it is done.',
      move: 'Finish one favour you promised {name}, and say it is done.',
    },
    hard: {
      tradition:
        'One of you shows care openly and the other carefully. Warmth can feel unreturned and reserve can feel judged. This pair gets to practise asking in plain words.',
      affirmation: 'I can ask for warmth plainly instead of waiting to be noticed.',
      smallThing:
        'Tell {name} one thing you need in one plain sentence that starts with "I would like", not with "you never".',
      move: 'Tell {name} one need plainly, starting with "I would like".',
    },
  },
  'venus-asc': {
    easy: {
      tradition:
        'One of you simply likes how the other comes across: the manner, the style, the way of walking into a room. Being liked on sight is a real comfort.',
      affirmation: 'I can take a compliment without arguing with it.',
      smallThing: 'Tell {name} one thing you like about how they come across to other people.',
      move: 'Tell {name} one thing you like about how they come across.',
    },
    hard: {
      tradition:
        'What one of you finds pleasing and how the other presents do not quite match: polished and plain, smooth and blunt. This pair gets to practise liking without editing.',
      affirmation: 'I can like someone without wanting to adjust them.',
      smallThing:
        "Hold back one comment on {name}'s looks, manner or taste this week, and say something you admire instead.",
      move: "Swap one comment on {name}'s style for something you admire.",
    },
  },
  'mars-mars': {
    easy: {
      tradition:
        'You move at a similar pace. You both like to get going, and you tend to work, play and compete well side by side. Tradition calls this a good pair for getting things done.',
      affirmation: 'I can compete for fun and be glad when they win.',
      smallThing:
        'Challenge {name} to something light this week, a card game or a race to the corner, and win or lose with good grace.',
      move: 'Challenge {name} to a light game, and win or lose kindly.',
    },
    hard: {
      tradition:
        'Two strong wills, and neither likes to back down first. You both push, and a row can pick up speed on its own. This pair gets to practise stopping before it does.',
      affirmation: 'I can stop first without having lost.',
      smallThing:
        'Agree a pause word with {name} while you are both calm. Whoever says it, you both stop for twenty minutes.',
      move: 'Agree a pause word with {name}, and a twenty-minute break.',
    },
  },
  'mars-jupiter': {
    easy: {
      tradition:
        'One of you has the drive and the other the confidence, and together you tend to say yes to things. Tradition calls this a pair that cheers each other on.',
      affirmation: "I can cheer for someone else's effort as loudly as my own.",
      smallThing:
        'Ask {name} what they are working toward right now, and offer one specific bit of help or one honest cheer.',
      move: 'Ask {name} what they are working toward, and offer a hand.',
    },
    hard: {
      tradition:
        'Things get bigger between you: plans, dares, and arguments too. A small disagreement can pull in everything else. This pair gets to practise keeping it the size it is.',
      affirmation: 'I can keep a disagreement the size it actually is.',
      smallThing:
        'Agree with {name} on one topic per disagreement. If a second one turns up, write it down for another day.',
      move: 'Agree with {name}: one topic per disagreement, park the rest.',
    },
  },
  'mars-saturn': {
    easy: {
      tradition:
        'Drive meets discipline, and they get on. One of you supplies the push and the other the plan and the staying power, so effort between you tends to get finished.',
      affirmation: 'I can pace myself and still get there.',
      smallThing:
        'Finish one small thing with {name} that the two of you left half done, or agree out loud to drop it.',
      move: 'Finish one half-done thing with {name}, or agree to drop it.',
    },
    hard: {
      tradition:
        'One of you wants to go and the other says wait. Push can feel like pressure, and caution like being told off. This pair gets to practise saying where the line is.',
      affirmation: 'I can say what is and is not okay with me, calmly and once.',
      smallThing:
        'Tell {name} plainly: "Shouting is not okay with me. If a row gets loud I step out, and I come back in twenty minutes."',
      move: 'Tell {name} that if a row gets loud you step out, then return.',
    },
  },
  'mars-asc': {
    easy: {
      tradition:
        'One of you gives the other a lift just by turning up. An inviting manner meets get-up-and-go, and you tend to get each other moving.',
      affirmation: 'I can lend my get-up-and-go without taking over.',
      smallThing:
        'Ask {name} to keep you company for ten minutes while you start something you have been putting off.',
      move: 'Ask {name} to sit with you while you start a put-off task.',
    },
    hard: {
      tradition:
        'One of you comes on strong and the other reacts fast, so sparks can fly before much has been said. Neither is the cause. This pair gets to practise picking the moment.',
      affirmation: 'I can choose when I respond, not only how.',
      smallThing:
        'Agree with {name} that no argument starts after 10pm. If one does, either of you can say "tomorrow" and name a time.',
      move: 'Agree with {name}: no arguing after 10pm, name a time tomorrow.',
    },
  },
  'jupiter-jupiter': {
    easy: {
      tradition:
        'You are hopeful about the same sorts of things. You share a sense of what matters and what is funny, and each leaves the other feeling more is possible.',
      affirmation: "I can be plainly glad at someone else's good news.",
      smallThing:
        'Tell {name} one thing you are looking forward to, and ask what they are looking forward to.',
      move: 'Trade with {name} one thing each of you is looking forward to.',
    },
    hard: {
      tradition:
        'You each believe in big things, and not the same ones. Views on what matters can differ, and both like to be right. This pair gets to practise curiosity.',
      affirmation: 'I can hold my view and be curious about another.',
      smallThing:
        'Ask {name} about one belief you do not share: "How did you come to see it that way?" Listen without answering it.',
      move: 'Ask {name} how they came to a view you do not share. Listen.',
    },
  },
  'jupiter-saturn': {
    easy: {
      tradition:
        'Hope and caution balance well here. One of you sees what could be and the other sees what it takes. Tradition calls that the pair that builds things to last.',
      affirmation: 'I can welcome both the big idea and the careful question.',
      smallThing:
        'Thank {name} for one time their optimism or their caution was exactly what you needed.',
      move: 'Thank {name} for a time their hope or caution helped you.',
    },
    hard: {
      tradition:
        'One of you says "why not" and the other says "how, exactly". Hope can look naive and caution like a wet blanket. This pair gets to practise hearing both before deciding.',
      affirmation: 'I can hear a doubt about my idea as care, not as a no.',
      smallThing:
        'Say one thing you like about the next plan {name} brings you before you say one worry.',
      move: "Say one thing you like about {name}'s plan before one worry.",
    },
  },
  'jupiter-asc': {
    easy: {
      tradition:
        'One of you tends to feel bigger and more welcome around the other. Tradition says this pair encourages: one comes across well, and the other is quick to see it.',
      affirmation: 'I can take up a little more room and let others do the same.',
      smallThing:
        'Introduce {name} to someone this week, or mention them to someone, with one line of honest praise.',
      move: 'Introduce or mention {name} with one line of honest praise.',
    },
    hard: {
      tradition:
        'Enthusiasm on one side can come across as too much on the other: big advice, big promises, big opinions. This pair gets to practise offering instead of assuming.',
      affirmation: 'I can offer my encouragement and let it be turned down.',
      smallThing:
        'Catch one piece of advice before you give it to {name} this week, and ask about their plan instead.',
      move: "Swap one piece of advice for a question about {name}'s plan.",
    },
  },
  'saturn-saturn': {
    easy: {
      tradition:
        'You take the same things seriously. Similar ideas about duty, time and keeping your word make each of you easy for the other to rely on. Tradition calls this quiet respect.',
      affirmation: 'I can be relied on, and I can rely on someone too.',
      smallThing: 'Tell {name} one way you rely on them that you have never mentioned.',
      move: 'Tell {name} one way you rely on them that you never said.',
    },
    hard: {
      tradition:
        'You each have firm rules, and neither set bends easily. What one calls responsible the other may call rigid, and score gets kept. This pair gets to practise a fair split.',
      affirmation: 'I can ask for a fair split instead of keeping score.',
      smallThing:
        'List the chores or duties you share with {name}, and re-split one of them so it feels fair to both of you.',
      move: 'List what you and {name} share, and re-split one job fairly.',
    },
  },
  'saturn-asc': {
    easy: {
      tradition:
        'One of you steadies the other. An open manner on one side meets patience and good sense on the other, and people tend to take the two of you seriously together.',
      affirmation: 'I can be steady company without being stern.',
      smallThing:
        'Ask {name} which small job they are dreading this week, and offer to do it with them or keep them company.',
      move: 'Ask {name} which small job they dread, and offer to join in.',
    },
    hard: {
      tradition:
        'One of you can feel watched or graded, and the other can feel that honest advice is taken as a telling-off. This pair gets to practise saying plainly what is welcome.',
      affirmation: 'I can say what is welcome, and ask before I correct.',
      smallThing:
        'Tell {name} plainly one kind of comment you would like less of, and ask what they would like less of from you.',
      move: 'Tell {name} one comment you want less of, and ask for theirs.',
    },
  },
  'asc-asc': {
    easy: {
      tradition:
        'You meet the world in ways that suit each other. Your manners match or fit together, so ease tends to come early, and other people find you good company as a pair.',
      affirmation: 'I can be at ease with someone and not have to perform.',
      smallThing:
        'Go somewhere with people in it with {name} this week, even a shop, and say what is easier with them beside you.',
      move: 'Go out among people with {name}, and say what they make easier.',
    },
    hard: {
      tradition:
        'You arrive differently: loud and quiet, or brisk and slow. Each manner can look like a comment on the other. This pair gets to practise a second look.',
      affirmation: 'I can let someone be different from my first impression of them.',
      smallThing:
        'Ask {name} one question about themselves that you have never asked, and let the answer surprise you.',
      move: 'Ask one question about {name} that you have never asked.',
    },
  },
};
