# T39 — The journal: tonight's page and every page before it
Status: done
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
- [x] You wrote a page in a browser at phone size through all three steps, reopened it, edited it, exported, and deleted it (rule 12)
- [x] With an on-screen keyboard's worth of height removed (resize the viewport to 390×480 while the field is focused) the text field and DONE are both visible
- [ ] The breathing runs a full minute, evenly, and SKIP works at any moment. *Even and sixty seconds on the app's clock (unit tests: `breathAt`, `breathTurn` over 3,600 ticks, the lit area rising and falling without a jump), and SKIP worked wherever it was tapped. Not seen at sixty seconds on a wall clock: the only browser here was a headless one getting about 10 frames a second, where the loop drops time and the minute took 73 s. Nobody has heard `breath_in` / `breath_out`.*
- [x] Closing the tab mid-sentence and reopening shows the sentence
- [x] build, test, lint pass; committed

## Out of scope
The store (T37), the prompts (T38), the Tonight's Sky page offer (T33), the title item and DELETE EVERYTHING (T30).

## Contracts touched
Adds `flow.journal` and `flow.page` (additive).

## Contract changes
None to a contract file, and nothing outside Owns was edited (`flow.ts` is untouched).
- `PageScene`'s constructor takes an optional `typing = true`; `flow.page` still calls `new PageScene()`. The gallery passes `false` so no DOM field is laid over its cards.
- New exports, all in owned files: `src/ui/breath.ts` (`breathAt`, `breathTurn`, `breathLine`, `drawBreath`, `BREATH_CYCLE`, `BREATH_TOTAL`), `pageModel.ts`, `journalModel.ts` (including `ensureJournal()` and `phaseOf(day)`).
- Menu item ids, for e2e (T36): Journal `tonight`, `night.<day>` (only nights with a page), `list` (the whole scrolling list, one item to the keys), `back`; with no pages `tonight`, `heavy`, `back`. Page `skip`; `weather.0`..`4` and `write`; `prompt` and `done`; `leave`; `edit`, `ask`, `back`; `keep`, `delete`. The text field's test id is `field-page`.

## Notes
**What was looked at.** Headless Chromium by touch at 390×844, 360×640 and 390×480, and the gallery's Journal section (breath stills, ten page states, three journal states). No real phone, no real on-screen keyboard, no sound.

**Decisions the ticket left open**
- **A page that exists always opens read-only first**, also from tonight's row, whose button still says EDIT as the design asks: so that is two taps to the keyboard. The scene change runs a frame after the tap, and a phone raises its keyboard only inside a gesture, so the field has to be opened by a tap on the page screen itself (EDIT there).
- **The weather step ends with a button for the same reason.** Picking an icon shows Vesper's line and turns SKIP into WRITE; that tap opens the field. The choice can be changed until then.
- **Vesper's lines.** Over the weather she says `skipLine` if the breathing was skipped, otherwise one of `vesper.start` (the Moon has already said `breath[2]` and rests on it for 2.5 s). `done`, `empty` and `start` are picked by day number, not at random, so the model stays pure. The Journal's empty state uses `vesper.start[0]`.
- **Saving.** Every change goes to the store as it is typed; a pause of 0.8 s flushes and shows the "saved" tick; leaving the screen flushes too. A rejected flush shows "not saved" by the tick and `lastJournalError()` under DONE. A page typed empty is deleted, also an existing one.
- **XP is given at DONE, not while typing.** A page typed and abandoned without DONE is kept but has not earned yet; DONE on a later edit that day earns it. `recordJournal` is called on every DONE of today's page and is what makes it count once (the test asserts +20 once, one journal night, over three DONEs); the model has no way to know about earlier visits.
- **Back (Esc, Android back)** leaves from the breath, the weather and the read-only page, and means DONE while writing. There is no BACK button on the breath or the weather: by touch the way out is SKIP, SKIP, DONE, which saves nothing.
- **The keyboard.** The writing step is laid out against `TextField.viewportHeight()` (`writeRects(w, visible)`, tested down to 240 px), and the layout holds still while a finger is down, because a press on the canvas blurs the field and the keyboard starts to leave under the tap. NEW PROMPT gives the field its focus back.
- **Icons on paper** sit in a small window of night: the weather clouds are paper-coloured and vanished on the card.
- **The strip** draws nights without a page at 55% alpha; a page with no weather picked gets a small dot. Tonight's cell is tappable only once it has a page. Cells are 30×26 buffer px; `hitTest` grows them to the 44 CSS px minimum.
- **The list** holds the pages, then EXPORT, then the line about About, as its last two rows (so they scroll with it, as the design's "at the bottom of the list"). The line about an export, or a read error, takes EXPORT's row for a few seconds.
- **EXPORT** is a Blob download built from the pages already on screen, inside the tap. On the native shell it only shows "Export arrives with the app version."
- **A page for an earlier day with no page** (not reachable from the Journal, but `flow.page(day)` allows it) gets all three steps and no XP. A day after today is treated as today.
- **Before there is a player** (`?scene=page` on an empty save) the prompt comes from the Moon's phase set on every day.
- **Text the font can't draw** (accents, emoji) is stored and exported as typed, but shows as gaps on the read-only page and in the list. A word wider than the paper is split across rows.
- No music change: these screens keep whatever song is playing.

**A bug the tests caught:** the waning Moon was drawn inverted at first (a thin crescent where it should have been nearly full). The stills in the gallery are worth a glance after any change to `drawBreath`.

**Follow-ups**
- **T30 / T34: `loadJournal()` is not idempotent** (each call swaps in a new store and drops unwritten changes), so the scenes go through `ensureJournal()` in `journalModel.ts`: flush, then load, once per session. With T30's call at boot the journal is therefore read twice on the first visit: harmless, but T34 should either make `loadJournal` idempotent in the store and delete `ensureJournal`, or have these scenes trust the boot.
- **T30:** until boot calls `useMemoryJournal()` for `?save=`, a dev save still reads and writes the real journal in `localStorage`.
- **T33:** `flow.page(today, onDone)` opens the read-only page when tonight already has one; the offer is only made when it has none, so this should not come up.
- **T36:** a journal e2e (write, reopen, delete) can use the ids above; `walk*.mjs`-style taps through `__scene.items()` work for everything but list rows, which are not menu items.
- **Stage 7:** EXPORT on the native shell (share sheet or Filesystem).
- **A real phone:** the keyboard path through `visualViewport`, whether NEW PROMPT's refocus keeps the keyboard up on iOS, and the feel of the breathing with sound.
- The breath runs on the app's fixed-step clock, which falls behind real time when frames take longer than 83 ms. On a device that slow the minute would be longer than a minute.
