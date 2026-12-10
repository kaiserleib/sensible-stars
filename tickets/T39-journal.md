# T39 — The journal: tonight's page and every page before it
Status: todo
Wave: 3 · Depends on: T03, T05, T11, T12, T37, T38 · Blocks: T34

## Goal
Mindful journaling: a minute of breathing with the Moon, the weather inside, a prompt from the sky, and a page to write on, plus the screen that keeps every page.

## Owns
- `src/scenes/JournalScene.ts`, `journalModel.ts`, `PageScene.ts`, `pageModel.ts`, `src/ui/breath.ts` and tests
- `tools/sections/journal.ts`

Everything else is read-only.

## Read first
- `docs/design.md` → "The journal" (all of it), "Scoring", "Vesper's rules"
- `docs/art-direction.md` → UI, icons (`icon_w0`–`4`, `icon_moon0`–`7`, `icon_quill`), Rules 6 and 7
- `tickets/WAVE3-NOTES.md`
- `src/meta/journal.ts` and `journalStore.ts` (T37), `src/meta` (`recordJournal`, T05), `src/lore` (`journalPrompt`, `nextJournalPrompt`, `journalPromptText`, T03), `src/content/journal.ts` (T38), `src/ui/textField.ts` (multi-line, T12), `src/ui/reading.ts`, `src/ui/scroll.ts` (T11), `src/astro` (`skyAt`)

## Requirements
1. `src/ui/breath.ts`: `breathAt(t)` (pure: which breath of `JOURNAL.breaths`, in or out, 0..1 through it, done or not) and `drawBreath(r, cx, cy, radius, t)`: a Moon disc of `PAPER.light` on the night sky whose lit part waxes over the in-breath and wanes over the out-breath (pixel-plotted, a terminator ellipse, no anti-aliasing), with the breath line under it and a row of six small dots for progress. `sfx breath_in` / `breath_out` at each turn. Slow and even; nothing else moves.
2. `pageModel.ts`, pure: the steps for writing a page (`breath`, `weather`, `write`), with breath and weather skipped when editing an existing page; the prompt (from `journalPrompt(sky, you, day)` for a new page, the saved `promptId` for an existing one; NEW PROMPT → `nextJournalPrompt`); what DONE does (empty → not saved, Vesper's `empty` line; otherwise `savePage`, and `recordJournal(today)` when the page's day is today).
3. `PageScene` (`flow.page(day?)`, default today). Breath: `drawBreath`, SKIP. Weather: "The weather inside tonight?" and the five icons with their names, each a 44 px target, and SKIP; then Vesper's line for the choice. Write: the prompt on a paper card at the top with NEW PROMPT; under it the multi-line text field filling the rest of the screen above DONE (it must stay usable with the phone keyboard up: lay out against `visualViewport` height if the text field exposes it, and keep DONE reachable); no word count; a quiet "saved" tick when the debounce flushes while typing (the page is saved as it is typed, so nothing is lost if the app closes). DONE: Vesper's `done` line, "+20" the first time that day, then back to where the player came from (Tonight's Sky or the Journal).
4. An existing page opens read-only on paper: date, phase icon, weather icon, prompt, text (scrolling), with EDIT and DELETE ("Delete this page? DELETE / KEEP").
5. `journalModel.ts`, pure: tonight's row (WRITE, or first line and EDIT), the 28-night strip (each night's phase from `skyAt(noonMs(day)).phase`, computed once per day and cached, and its page's weather if any), and the list rows (date as "Thu 10 Dec", phase icon, weather icon, `firstLine`).
6. `JournalScene` (`flow.journal()`): per the design: tonight's row, the strip (7 columns × 4 rows, oldest top-left, tonight ringed in `GOLD.light`; tapping a night with a page opens it), the list in a `ScrollList`, EXPORT at the bottom (builds `exportText` and hands it to the browser as a download of `sensible-stars-journal.txt` through a Blob link; on the native shell, where that does nothing, show "Export arrives with the app version." and note the follow-up for stage 7), and the dim line "If tonight is heavy, About has places to turn." which opens About. With no pages yet: Vesper and one line, and WRITE.
7. Routes: `flow.journal()` and `flow.page(day?, onDone?)` already exist in `src/scenes/flow.ts` (wave 0), pointing at stub scenes `JournalScene` and `PageScene`: fill those two files and leave `flow.ts` alone. `?scene=journal` and `?scene=page` boot into them. The title's JOURNAL item and Tonight's Sky's page are wired by T30 and T33 to these routes.
8. Nothing here reads a page's text except to draw it, save it and export it.

## Tests
`breathAt` across the minute; `pageModel` for a new page, an edit, an empty DONE, a page for an earlier day (no XP); `journalModel` rows, the strip's 28 nights with and without pages, date formatting, the empty state. With memory stores: writing a page today calls `recordJournal` once however many times it is edited.

## Acceptance criteria
- [ ] You wrote a page in a browser at phone size through all three steps, reopened it, edited it, exported, and deleted it (rule 12)
- [ ] With an on-screen keyboard's worth of height removed (resize the viewport to 390×480 while the field is focused) the text field and DONE are both visible
- [ ] The breathing runs a full minute, evenly, and SKIP works at any moment
- [ ] Closing the tab mid-sentence and reopening shows the sentence
- [ ] build, test, lint pass; committed

## Out of scope
The store (T37), the prompts (T38), the Tonight's Sky page offer (T33), the title item and DELETE EVERYTHING (T30).

## Contracts touched
Adds `flow.journal` and `flow.page` (additive).

## Contract changes
*(Filled in by the implementer.)*

## Notes
*(Filled in by the implementer.)*
