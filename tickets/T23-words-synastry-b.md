# T23 — Words: synastry, the other pairs
Status: done
Wave: 1 · Depends on: T00 · Blocks: T18

## Goal
The synastry readings for the 21 pairs that don't involve a Sun or a Moon: how two people talk, show affection, argue, grow and commit.

## Owns
- `src/content/synastryB.ts` (`SYNASTRY_B`: the keys `mercury-mercury`, `mercury-venus`, `mercury-mars`, `mercury-jupiter`, `mercury-saturn`, `mercury-asc`, `venus-venus`, `venus-mars`, `venus-jupiter`, `venus-saturn`, `venus-asc`, `mars-mars`, `mars-jupiter`, `mars-saturn`, `mars-asc`, `jupiter-jupiter`, `jupiter-saturn`, `jupiter-asc`, `saturn-saturn`, `saturn-asc`, `asc-asc`)

Everything else is read-only.

## Read first
- `docs/design.md` → "Vesper's rules", "Readings: the three-part card", "The tables", "Zodiac facts"
- `tickets/README.md` → "Rules for the words tickets" (binding, with a worked example)
- `src/content/types.ts`, `src/content/limits.ts`, `src/content/zodiac.ts`, `tests/content-rules.test.ts`

## Requirements
1. Everything in T22's requirements applies word for word: both tones for each key; text that reads true whichever person holds which body; works for any kind of relationship, with romance only in `smallThingPartner`; easy = don't take it for granted, hard = a skill to practise; `move` as a two-line option starting with a verb; no blame; nothing that tolerates bad treatment; no duplicates. Read `tickets/T22-words-synastry-a.md` for the full list.
2. Mercury pairs are about how the two talk and listen. Venus pairs, how they show liking and what they enjoy together. Mars pairs, pace, competition and conflict: every hard Mars entry's small thing is about arguing well (the pause word, one topic at a time, no arguing after 10pm). Jupiter pairs, encouragement and overdoing it together. Saturn pairs, responsibility, criticism and commitments: the small thing is often dividing a chore fairly or saying one appreciation for each criticism. `asc` pairs, first impressions and how each comes across to the other.
3. Venus–Mars is the pair tradition calls attraction. Keep the main text fit for a colleague or a sibling (liveliness, banter, wanting to do things together) and put anything romantic in `smallThingPartner`.

## Tests
`npx vitest run tests/content-rules.test.ts` passes for your table with no `STUB` strings left in your file. Add the duplicate check your requirements ask for beside your file.

## Acceptance criteria
- [x] 42 complete entries (21 keys × 2 tones)
- [x] Every entry reads correctly with the bodies assigned either way round: you checked each
- [x] No string in your file starts with `STUB`
- [x] You re-read every entry against Vesper's rules after writing it, and list in Notes any you were unsure of
- [x] build, test, lint pass; committed

## Out of scope
The Sun and Moon pairs (T22).

## Contracts touched
Reads `src/content/types.ts`. No code contracts.

## Contract changes
None. `src/content/synastryB.ts` no longer imports `synastryStub.ts` (the helper stays for whoever deletes it with `stub.ts`). One file added outside the single owned path, as the ticket asks: `src/content/synastryB.test.ts`.

## Notes
- **`{name}` is used in every `smallThing`, `move` and `smallThingPartner`, never in a `tradition` or an `affirmation`.** The first draft avoided `{name}` altogether; T22's committed half uses it in small things and ends each `move` with a full stop, so this half was matched to it. If the quiz does not fill `{name}` in an option, both halves need the same fix. `{name}'s plan` and `{name}'s advice` appear; no body is ever given an owner (a test checks).
- **Both ways round.** Each tradition says "one of you ... the other ..." or describes the pair. Each was re-read with the player holding the earlier body, then the later one. The small things are all something the player does, so they hold either way.
- **Hard conjunctions.** A conjunction with Mars or Saturn is `hard`, so the hard text for `mars-mars` and `saturn-saturn` does not claim the two are different (two people of the same age have Saturn conjunct): it says both push, or both have firm rules.
- **Checked against T22 for overlap**, since the two halves are one table on screen. Eight of my first small things repeated T22's ideas (two minutes each, "what makes you feel appreciated", a small promise kept, "help or company", one good thing from the week, a regular ten minutes, say back what you heard, "not okay in an argument"), and were rewritten. No string is shared with `SYNASTRY_A` as committed on branch T22 (checked by script, not by a kept test, because T22 is not on this branch). Two themes still appear in both halves on purpose, because the ticket names them for hard Mars and Saturn pairs: the pause word (`mars-mars` here, `sun-mars` there) and saying that shouting is not okay (`mars-saturn` here, `moon-mars` there). The wording differs. A merged-table duplicate test would be a good addition in T34.
- **Hard Mars small things**, one each: ask a question about their point before making yours (`mercury-mars`), the repair line (`venus-mars`), the pause word and twenty minutes (`mars-mars`), one topic at a time (`mars-jupiter`), "shouting is not okay with me, I step out and come back" (`mars-saturn`), no arguing after 10pm (`mars-asc`).
- **`smallThingPartner`** only on `mercury-venus` easy, `venus-venus` easy and `venus-mars` easy. Venus-Mars main text talks about liveliness, banter and spark; "attractive" appears only in the partner line.
- The test also checks that no small thing or move opens with a hedge ("Try", "Maybe", "Next time").

**Entries I was least sure of:**
- `mercury-venus` hard: "Tell {name} one true thing you have been softening or holding back." It is the right skill for the tactful half of the pair and a bolder ask than the rest; "begin with what you value about them" is the guard.
- `venus-jupiter` hard: "one more round, one more treat" hints at drink and spending. The small thing is a limit agreed beforehand, never a purchase, but a reviewer may want it plainer.
- `mars-saturn` easy: "or agree out loud to drop it" is a decision, though a very small one.
- `mars-asc` hard: "One of you comes on strong and the other reacts fast ... Neither is the cause." Meant to name a style without excusing a temper; worth a second reader.
- `saturn-asc` hard affirmation, "I can say what is welcome, and ask before I correct", covers both seats at once and reads a little doubled for that reason.
- `venus-venus` easy partner line (a slow dance or a long hug) assumes a partner who welcomes touch.
- `mercury-asc` hard: "can miss" is terse; "can miss each other" ran to five lines.

**Not verified:** nothing was looked at on screen (words tickets need no dev server), so line breaks were checked only by the pixel-measuring test. `npm run e2e` was not run.
