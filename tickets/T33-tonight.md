# T33 — Tonight's Sky
Status: done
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
- [x] You walked through three different nights in a browser (`?day=`), including a check-in each way (rule 12)
- [x] NOT THIS TIME leads to a line with no reproach in it
- [x] The affirmation and small thing differ across consecutive days
- [x] build, test, lint pass; committed

## Out of scope
The selection rules (T03) and the words (T24). The review reading itself (T27).

## Contracts touched
None.

## Contract changes
None. `src/scenes/flow.ts` and every other file outside Owns are untouched.

## Notes
**What is here.** `tonightModel.ts` (pure): `tonightPages(view, reading)`, `TonightView`, `resumeIndex`, `TONIGHT_TEXT` (every word the screen adds) and the small label makers. `TonightScene.ts`: the screen. `tonight.test.ts`: the model, the screen's words against the content rules, and the scene driven on a memory save with `./flow` mocked.

**Calls made while the user was away.**
- **The last page is `review` or `done`, never both.** Requirement 1 reads as if `done` always follows `review`, but REVIEW launches a reading, so a page after it could never be seen. The review page has REVIEW (n) and a DONE under it.
- **A tap anywhere turns the page** on pages whose only way on is NEXT (Moon, transit, quiet, retrograde, affirmation, small thing, and the check-in once answered). Pages with a choice (the check-in, the journal offer, the last page) need their buttons. A page ignores a loose tap for its first 0.25 s.
- **The check-in is one page in two states**: the question, then Vesper's line (and "+15 XP" for kept) with NEXT. `checkInSmall` is called at the tap.
- **Coming back from the journal page.** `flow.page(day, onDone)` replaces this scene and `flow.tonight()` takes no data, so `TonightScene.ts` keeps a module-level `resumeDay`, set only inside `onDone`; the next `enter()` on that day opens on the last page. If T39's `PageScene` does not call `onDone` on every way out, the player lands on the journal's default instead and Tonight opens from the Moon next time (nothing is lost: the day already counted at the small thing).
- **No player.** With no player in the save the scene shows one line ("Tonight's Sky is read against your chart. Add yours first.") and BACK. Under `?scene=tonight` (dev only) it falls back to `fixturePeople()` so nights can be looked at before T34's dev saves have a player. T34 may remove that fallback once `?save=all` has people.
- **The sky is read at local noon** (`skyAt(noonMs(day))`), so a night reads the same whenever it is opened.
- **The streak line** shows with "+30 XP" the first time in a day, including when a reading earlier that day already extended the streak.
- **The already-read small thing** is the saved one (`getSave().small`, when its day is today), falling back to tonight's computed one.
- **Sounds:** `kept` on DID IT, the `ui_*` sounds otherwise, the `nightcap` song on entry. Leaving goes to the title, which starts `theme` again.
- **Vesper** is `vesper_pleased` for kept, `vesper_calm` for skipped, `vesper_sleepy` on a quiet sky. Her line is picked with an rng seeded by the day, so a night re-opened says the same thing.
- **Extras not in the ticket:** the transit page draws the three glyphs (planet, aspect, natal body) over its heading; the retrograde page draws the planet's glyph.
- No gallery section: `tools/` is outside Owns, and `?scene=tonight&day=N` shows every page.

**Looked at in a browser** (Playwright, 360 x 640 and 360 x 600, real localStorage save, fixture chart): days 20797, 20798 and 20799 walked end to end, with DID IT on the second and NOT THIS TIME on the third, then 20799 again (opens on the Moon, same small thing, no reward); 20900 to 20902 at 400 px tall; a retrograde night (20830).

**Not verified.**
- **A real quiet sky and a real review page.** The fixture chart has a transit on every one of the 40 nights tried, and nothing is due without a played course, so those two pages were looked at by setting the scene's state from the console. The model and scene tests cover the logic.
- **WRITE, end to end.** `PageScene` is still a stub on this branch; the round trip is tested with `flow` mocked only. Check after T39 merges.
- **REVIEW (n) → the reading.** It calls `flow.launch({ lessonId: 'tonight' })`; whether `GameScene` and the director run it is T27 and T30.
- The journal is not loaded at boot on this branch (T30 adds `loadJournal()`), so `pageFor(today)` is always null here and the offer always shows.
- Not heard: `nightcap` and `kept` (every URL was muted). Not run on a phone.
- Keyboard: focus starts on the page's main button and Escape is tested as BACK, but Enter and the arrow keys were not driven, in tests or in the browser.

**Follow-ups.** T34: give the dev saves a player and drop the `flags.scene` fixture fallback; a dev save with something due and a quiet night would let store screenshots reach those pages. T30: the title's unread dot can use `tonightRead(today())`.
