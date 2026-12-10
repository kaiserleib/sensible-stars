# T33 — Tonight's Sky
Status: todo
Wave: 3 · Depends on: T03, T05, T11 · Blocks: T34

## Goal
The daily loop: yesterday's small thing checked in without judgement, tonight's Moon and transit read the usual three ways, one affirmation, one small thing to do, and a short review of whatever is due.

## Owns
- `src/scenes/TonightScene.ts`, `tonightModel.ts` and tests

Everything else is read-only.

## Read first
- `docs/design.md` → "Tonight's Sky" (the seven steps are the spec), "Scoring", "Vesper" (`kept`, `skipped`, `quiet`)
- `docs/art-direction.md` → UI, icons (`icon_moon0`–`7`, sign glyphs)
- `tickets/WAVE3-NOTES.md`: how the earlier waves' APIs landed
- `src/lore` (`tonightReading`, `smallThingText`), `src/meta` (`smallOpen`, `checkInSmall`, `recordTonight`, `tonightRead`, `streak`), `src/game/quiz` (`tonightSpec`), `src/ui/reading.ts`, `src/ui/bubble.ts` if present (T26, wave 2), `src/astro` (`skyAt`), `src/meta` (`noonMs`)

## Requirements
1. `tonightModel.ts`, pure: given the save's view (open small thing, whether tonight was read), `tonightReading(...)` and the due count, the ordered pages of the scene: `checkin` (only when a small thing from an earlier day is open), `moon`, `transit` (or `quiet`), `retro` (only when there is a note), `affirmation`, `small`, `page` (only when tonight has no journal page yet), `review` (only when something is due) and `done`.
2. `TonightScene` (`flow.tonight()`), one page at a time, each advanced by a tap, over the night sky with the Moon's phase icon large at the top and the Moon's sign glyph beside it. Check-in: the small thing's text on a paper card, DID IT and NOT THIS TIME, then Vesper's `kept` or `skipped` line (and "+15" for kept). Moon: phase name, the sign's mood, the phase note. Transit: the `transitLine` as a heading and the tradition text; or a `quiet` line with Vesper. Retrograde note. Affirmation: large, alone on the page, labelled SAY IT. Small thing: on a paper card labelled THE SMALL THING, with "I'll ask you about it tomorrow." beneath; reaching this page calls `recordTonight(today, small.id)` once (XP and streak; show "+30" and the streak the first time that day).
3. Last page: REVIEW (n) → `flow.launch({ lessonId: 'tonight' })`, or DONE → title. When Tonight was already read today, the scene opens on the Moon page with no rewards and no check-in, and the small thing page shows today's small thing again.
4. The `nightcap` song. BACK leaves at any page; leaving before the small-thing page does not count the day.
5. `?scene=tonight&day=N` works for looking at different nights.
6. The journal page offer, after the small thing: "Tonight's page is ready when you are." with tonight's prompt shown beneath (`journalPrompt` from `src/lore`), WRITE → `flow.page(today, onDone)` (T39 adds the route in this wave; return to this scene's next page when it finishes) and NOT TONIGHT → the next page, with no comment at all. `pageFor(today)` from `src/meta/journalStore` says whether it is already written.

## Tests
The model: page lists for a first visit with and without an open small thing, a quiet sky, a retrograde night, nothing due, already read today; an expired small thing produces no check-in. That `recordTonight` is called exactly once per day however the pages are tapped (test through the scene with a memory save).

## Acceptance criteria
- [ ] You walked through three different nights in a browser (`?day=`), including a check-in each way (rule 12)
- [ ] NOT THIS TIME leads to a line with no reproach in it
- [ ] The affirmation and small thing differ across consecutive days
- [ ] build, test, lint pass; committed

## Out of scope
The selection rules (T03) and the words (T24). The review reading itself (T27).

## Contracts touched
None.

## Contract changes
*(Filled in by the implementer.)*

## Notes
*(Filled in by the implementer.)*
