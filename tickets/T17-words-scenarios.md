# T17 — Words: the scenarios and the unhelpful moves
Status: done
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
- [x] 96 scenarios and two pools of 30
- [x] You checked every pool entry against the question "could this ever be the kind thing to do?" and removed any that could
- [x] No string in your file starts with `STUB`
- [x] You re-read every entry against Vesper's rules after writing it, and list in Notes any you were unsure of
- [x] build, test, lint pass; committed

## Out of scope
The readings themselves (T13, T14). Building the question cards (T18).

## Contracts touched
Reads `src/content/types.ts`. No code contracts.

## Contract changes
None. `SCENARIOS` keeps its name and shape. One file added beside the table: `src/content/scenarios.test.ts`.

## Notes
- **Counts.** 96 scenarios (4 bodies x 12 signs x `self`/`care`), two pools of exactly 30. No `STUB` left; the file no longer imports `stub.ts`.
- **Every ask opens the same way** ("Your Moon is in Aries and ...", "{name}'s Moon is in Aries and ...") and every `why` names the placement ("An Aries Moon ..."). `scenarios.test.ts` checks both, so T18 can rely on it.
- **`{name}` appears once per care scenario, in the `ask`.** After that the text says "they". Twelve wide letters twice would not fit three lines, and the `why` reads better without the name. Care `right` and `why` strings have no placeholder at all.
- **The pools were written long on purpose.** A first draft had one-line wrong answers ("Scroll until 2am") beside two-line right answers, most of them with quoted speech: the right answer could be picked by its shape. The pool entries are now nearly all two lines, and about a third quote something said out loud, so the player has to read them. The ticket's own examples are all still there, lengthened.
- **Care scenarios are written to fit any kind of person** (partner, friend, family, colleague): no shared home is assumed. The one exception is the ticket's own example, "Rough day, or is it us?" (`care.moon.cancer`), which reads oddly about a colleague. T18 has no way to pick by kind, so I left it as the ticket wrote it.
- **Pool check.** Each pool entry was read against all 48 scenarios it can appear beside with the question "could this ever be the kind thing to do?". Changed on that pass: "Go for a long walk and don't come back till late" style entries were never written, since walking is a right answer several times; "Wait until you explode" became holding it in while saying "it doesn't matter", so it cannot be read as the pause. Closest remaining pairs, all judged distinct: "Send the long text now, all eleven paragraphs of it" beside `self.mercury.virgo` (send a two-line message after one read: the ask says two lines, the pool says eleven paragraphs); "Go silent, and stay silent until they apologise" beside `care.moon.scorpio` ("No need to talk yet. I'm here when you want to."); "Storm out without a word about when you will be back" beside the announced pauses.
- **Entries I was least sure of:**
  - `care.venus.sagittarius` ("a night out planned without you" -> "Have a great time. Tell me the best bit tomorrow."). It welcomes someone's freedom; it does not ask the player to accept being left out as a pattern. A reviewer may want a different moment.
  - `care.mars.sagittarius` and `care.mars.virgo` are boundary scenarios where the other person's habit is the trouble. The `why` describes the style and the `right` is the player's line; neither says the habit is fine.
  - `care.moon.capricorn` ("Bring them something to eat") assumes food is to hand; it is not meant as a purchase.
  - `self.venus.leo` ("Praise them in front of someone else") needs a third person present, a little outside "alone or with one person".
  - `unhelpfulSelf`: "Text your ex: 'Quick question, was it me?'" and "Buy something big and expensive to feel better by Friday" name a bad idea, as the pools are allowed to; say if either is too pointed.
  - `unhelpfulOther`: "Say: 'That's just your sign,' and leave it there" and "Check their chart instead of asking them" make the app's own point (rule 4) as wrong answers.
- **A clash for T13 or the coordinator.** The worked example in `tickets/README.md` has the Moon in Capricorn `care` line "Take one job off the list for {name} without being asked", while this ticket's pool example is "Fix it without asking". Both are in the briefs. The pool entry here reads "Fix it for them without asking whether they want it fixed", which is narrower, but a player may still see the two near each other.
- **Not verified:** nothing was looked at on screen (words tickets don't run the dev server). Line limits were measured with the content test's own wrap, not on a device. No second reader has checked the astrology or the tone.
