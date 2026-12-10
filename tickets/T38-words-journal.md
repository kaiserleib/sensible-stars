# T38 — Words: the journal prompts
Status: done
Wave: 1 · Depends on: T00 · Blocks: T33, T39

## Goal
The 84 prompts a player writes to, the breathing script, the weather names and Vesper's few lines around the page. A prompt is the whole feature on the nights it works.

## Owns
- `src/content/journal.ts` (`JOURNAL_TEXT`)
- `tests/content-journal.test.ts`

Everything else is read-only.

## Read first
- `docs/design.md` → "Vesper's rules", "The journal"
- `tickets/README.md` → "Rules for the words tickets"
- `src/content/journal.ts` (the shape, as stubbed in wave 0), `src/content/limits.ts`, `tests/contentRules.ts` (the shared checker)

## Requirements
1. `phase`: twelve prompts for each of the four groups. `new` (phases 0, 1): beginnings, one small intention, what you want more of. `waxing` (2, 3): effort, what is growing, something you did well, what help you could ask for. `full` (4, 5): noticing, three good things, who you are grateful to and for what exactly, what feels loud tonight and where you feel it. `waning` (6, 7): putting things down, what can wait, what you forgive yourself for today, what tomorrow-you will thank you for.
2. `moon`: three prompts for each natal Moon sign, each opening by naming it ("Your Moon is in Capricorn.") and asking the question that sign most needs asked: an earth Moon about rest and what was enough today; a water Moon about what the feeling is called and whose it is; a fire Moon about what lit you up and what burned you out; an air Moon about the thought that keeps circling and what it looks like written down.
3. Every prompt is one question (a second short sentence of setup is fine), in the second person, answerable in two sentences or twenty, at most three lines (`LIMITS.journalPrompt`). They draw on what journaling research supports: three good things; naming a feeling and where it sits in the body; the worry, the evidence, and a kinder reading; writing to yourself as to a friend; something done well; a boundary kept or wished for; one thing for tomorrow.
4. Never: a prompt that asks the player to relive the worst thing that happened to them; a prompt about another person's faults; a prompt that presumes the day was bad or good; a prompt with a right answer; "why" questions about feelings ("why are you sad") where "what" works ("what is the sadness about").
5. `weather`: five names for the icons, one or two words each: Clear, Breezy, Cloudy, Rain, Storm. `weatherLine`: one Vesper line for each, said after it is picked; the line for Storm is steady and kind and makes no suggestion beyond the page itself ("Then tonight we write small. One line is a page.").
6. `breath`: the three lines shown during the breathing ("Breathe in as she fills.", "Out as she empties.", and one for the end), and `skipLine`.
7. `vesper`: `start` (6 lines, when the page opens), `done` (6, when a page is saved; pleased, never grading what was written, which she has not read: "That's yours now. I don't read them."), `notTonight` (4, wholly without reproach), `empty` (2, when DONE is pressed on an empty page: nothing is saved and that is fine).
8. `tests/content-journal.test.ts`: run the shared checker over every string with its limit (prompts → `journalPrompt`; Vesper and weather lines → `vesper`), the counts above, no duplicate prompts, every `moon` prompt names its sign, and no prompt contains "why".
9. No two prompts ask the same question in different words. Read the 84 in a row: it must not feel like one question asked 84 ways.

## Tests
As above.

## Acceptance criteria
- [x] 84 prompts, 5 weather names and lines, the breathing lines, 18 Vesper lines
- [x] No string starts with `STUB`
- [x] You re-read every prompt asking "could this make a bad night worse?" and list in Notes any you softened
- [x] build, test, lint pass; committed

## Out of scope
Choosing which prompt (T03). The screens (T39).

## Contracts touched
None.

## Contract changes
None. `JournalText`, `JOURNAL_TEXT`, `PHASE_GROUPS`, `phaseGroup()` and `WEATHER_COUNT` keep their names and shapes; `journal.ts` no longer imports `stub.ts`. The Vesper lists are now 6/6/4/2 long (the stub had 2 each), which the shape already allowed.

## Notes
Calls made with the user away:

- **A phase group covers two phases** (`new` is new and crescent, `full` is full and just past it), so the one prompt in each group that mentions the Moon describes her loosely: "young", "growing", "bright", "gives back a little light each night". No prompt says "the Moon is new" or "full", which would be wrong half the time.
- **Every prompt is literally one question**: exactly one question mark, and the prompt ends on it. Setup, where there is any, comes first. The test checks this, and that each prompt says "you".
- **"Three good things" and "something you did well" are asked with "however small"** so they still work on a poor day. The worry prompt is conditional ("If a worry is up with you tonight...") so it presumes none.
- **American spelling** ("color"), to match the docs.
- **The Capricorn prompt from `docs/design.md`** is kept word for word as `moon.capricorn.0`.
- **The weather lines** do not rank the weathers: Clear gets no praise and Storm gets the ticket's own line, with no suggestion beyond the page.
- **`done` lines never comment on what was written.** "Saved. It stays on this device, with you." relies on the design's privacy rule (pages leave only through EXPORT); if that ever changes, change the line.
- **`empty` lines** say plainly that nothing was saved. Neither says the night "counts", since no XP or streak is given for an empty page.
- The test adds three checks the ticket did not ask for: one question mark per prompt, no repeated question once "Your Moon is in X." is taken off, and a short list of loaded words (worst, blame, fault...) that no prompt may contain.

**Softened on the "could this make a bad night worse?" read:**

- `phase.full.7`: "What moment from today would you keep, if you could keep just one?" became "Which moment of today was the easiest one for you to be in?" The first has the answer "none" on a bad day; a comparison always has an answer.
- `moon.aries.0`: "What lit you up today, even for a minute?" became "What came closest to lighting you up today?", for the same reason.
- `moon.aries.2`: "What used up your spark today..." became "What took the most out of you today, and what would put a little back?", which no longer presumes the spark is gone.
- `moon.leo.0`: "...that you would have liked someone to notice?" became "...that you would like noticed, if only by this page?", so it does not land on nobody having noticed.
- `moon.scorpio.1`: "would weigh less" became "might weigh less": no promise, and no push to write down more than the player wants to.
- `moon.sagittarius.2`: "learn today" became "learn lately", so an empty day is not a wrong answer.
- Dropped in drafting: "Where did you keep the peace today, and what did it cost you?" (leading, and points at someone else), "Who do you trust with the real version?" (cruel on a lonely night), "Where did you feel like a visitor today?" (the same), "What ordinary thing would you miss if it were gone?" (became "...are you glad to have?"), and "What did you practise today, on purpose or by accident?" (invites a self-insult).

**Left in knowingly:** `phase.waning.5` (a boundary "you wish you had") and `moon.capricorn.0` (presumes something was carried) both lean a little on regret. Both are the ticket's and the design's own wording.

**Follow-up for T03 (prompt choice), not a words problem:** the index is `(day * 5 + sunSignIndex) mod size`, and phase prompts are only used on even days, so `day * 5` is always even there and a given player's default phase prompt only ever lands on six of the twelve in each group (the even indices or the odd ones, by Sun sign). NEW PROMPT still reaches all twelve. I ordered each group so that either half covers all of the group's themes, but T03 or T34 may want an index that uses all twelve, for example `(floor(day / 2) * 5 + sunSignIndex) mod size`.

**Not verified:** the prompts were measured by the content checker (`wrapText` at `LIMITS.journalPrompt`), not looked at on the page screen, which T39 builds. The Vesper and weather lines were measured against `LIMITS.vesper`; the ticket names that limit for them, and I used it for the breathing lines and the weather names too.
