# T17 — Words: the scenarios and the unhelpful moves
Status: todo
Wave: 1 · Depends on: T00 · Blocks: T18

## Goal
The 96 scenario questions that turn a placement into a practice, and the pool of tempting, unhelpful moves that are their wrong answers. These are the questions that matter most in the whole course.

## Owns
- `src/content/scenarios.ts` (`SCENARIOS`)

Everything else is read-only.

## Read first
- `docs/design.md` → "Vesper's rules", "Readings: the three-part card", "The tables", "Zodiac facts"
- `tickets/README.md` → "Rules for the words tickets" (binding, with a worked example)
- `src/content/types.ts`, `src/content/limits.ts`, `src/content/zodiac.ts`, `tests/content-rules.test.ts`

## Requirements
1. `self`: for Moon, Mercury, Venus and Mars × 12 signs, a situation the player is in and the move that suits how they are built. `ask` names the placement and the moment: "Your Moon is in Capricorn and the day went badly. What helps?" `right`: "Finish one small task, then stop for the night." `why`: one or two sentences in Vesper's voice tying the move to the placement.
2. `care`: the same four bodies × 12 signs, about `{name}`: "{name}'s Moon is in Cancer and {name} has gone quiet. Your first move?" `right`: "Ask, don't guess: 'Rough day, or is it us?'" The right answer is always something the player does and can do today. It is never "give them space" alone: space is offered and named ("I'll be in the next room when you want company").
3. Moments by body: Moon, when they are upset, tired or overwhelmed. Mercury, a misunderstanding, a hard message to send, a decision to talk through. Venus, feeling unappreciated or wanting to show appreciation. Mars, anger, a disagreement, a boundary.
4. The right answers embody: ask instead of guess; say the need in one plain sentence; name the feeling; pause when flooded and say when you'll be back; repair early; listen without fixing; say no without a speech; thank specifically. Match the skill to the sign honestly (a fire Mars needs the pause; an earth Moon needs the task finished; an air Mercury needs to talk it through; a water Venus needs it said out loud).
5. `unhelpfulSelf` (30) and `unhelpfulOther` (30): moves that are tempting and plainly unhelpful, each a full option of at most two lines, each funny or at least recognisable, none cruel, none dangerous, and none a slur on a sign. Self: "Scroll until 2am", "Decide you're the problem", "Send the long text now", "Cancel on everyone, indefinitely", "Move to the desert and sell crystals". Other: "Guess what they meant", "Fix it without asking", "Keep score for later", "Wait for them to read your mind", "Say 'calm down'". No right answer anywhere in the table may be confusable with a pool entry, and no pool entry may be good advice in any scenario: check the pools against all 96.
6. No two scenarios share a `right`.

## Tests
`npx vitest run tests/content-rules.test.ts` passes for your table with no `STUB` strings left in your file. Add the duplicate check your requirements ask for beside your file.

## Acceptance criteria
- [ ] 96 scenarios and two pools of 30
- [ ] You checked every pool entry against the question "could this ever be the kind thing to do?" and removed any that could
- [ ] No string in your file starts with `STUB`
- [ ] You re-read every entry against Vesper's rules after writing it, and list in Notes any you were unsure of
- [ ] build, test, lint pass; committed

## Out of scope
The readings themselves (T13, T14). Building the question cards (T18).

## Contracts touched
Reads `src/content/types.ts`. No code contracts.

## Contract changes
*(Filled in by the implementer.)*

## Notes
*(Filled in by the implementer.)*
