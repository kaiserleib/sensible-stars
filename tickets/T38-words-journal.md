# T38 — Words: the journal prompts
Status: todo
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
- [ ] 84 prompts, 5 weather names and lines, the breathing lines, 18 Vesper lines
- [ ] No string starts with `STUB`
- [ ] You re-read every prompt asking "could this make a bad night worse?" and list in Notes any you softened
- [ ] build, test, lint pass; committed

## Out of scope
Choosing which prompt (T03). The screens (T39).

## Contracts touched
None.

## Contract changes
*(Filled in by the implementer.)*

## Notes
*(Filled in by the implementer.)*
