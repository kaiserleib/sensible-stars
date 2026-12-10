# T37 — The journal store
Status: done
Wave: 1 · Depends on: T00 · Blocks: T33, T39

## Goal
Where journal pages live: one page per night, stored on the device apart from the main save so that writing tonight never rewrites last year, with export and delete.

## Owns
- `src/meta/journal.ts`, `src/meta/journalStore.ts` and their tests (T05 owns the rest of `src/meta`; do not edit `src/meta/index.ts`: screens import the journal from `src/meta/journal`)

Everything else is read-only.

## Read first
- `docs/design.md` → "The journal" (a page, privacy and safety, the Journal screen's export)
- `docs/tech-stack.md` → "Mobile-port requirements" (persistence only through `platform.storage`)
- `src/meta/save.ts` (the scaffold's debounced `SaveStore`: the pattern to follow), `src/platform` (the storage interface), `src/meta/day.ts`, `src/content/timing.ts` (`JOURNAL`)

## Requirements
1. `journal.ts`, pure: `JournalPage { day, weather: 0..4 | null, promptId, text, updated }`; `normalizePage(raw)` (drops anything malformed; trims text to `JOURNAL.maxChars`; an empty text after trimming is no page); `monthKey(day)` → `journal.2026-12` from a day number (local calendar month); `firstLine(page, maxChars)`; `exportText(pages, promptText)` → one plain-text document, oldest first, each page as its date written out ("Thursday 10 December 2026"), its prompt, its text, separated by a rule of dashes, with a one-line header saying what the file is.
2. `journalStore.ts`: a store over `platform.storage` holding one JSON array per month under `monthKey`, plus an index key `journal.index` listing the months that exist. API: `loadJournal()` (reads the index and the current month eagerly; other months on demand), `pageFor(day)`, `savePage(page)` (creates or replaces that day's page; saving an empty text deletes it), `deletePage(day)`, `listPages()` (every page, newest first; loads all months), `recentPages(fromDay, toDay)`, `pageCount()`, `clearJournal()` (removes every month key and the index), `useMemoryJournal(pages?)` and `resetJournalForTests()`, `onJournalChange(fn)`. Writes are debounced like the main save (same delay) and flushed by `flushJournal()`, on `visibilitychange` hidden and on `pagehide`: a page being typed must survive the tab being closed.
3. A corrupt month is backed up under `<key>.corrupt` and treated as empty, never thrown. Storage that is full or refuses a write surfaces as a rejected promise from `flushJournal()` and a `lastError` the screen can show ("This page couldn't be saved: the device's storage is full."); it never loses what is in memory.
4. Nothing in these files inspects a page's text beyond trimming and length. No analytics, no word lists, no network. Say so in a comment at the top: it is a promise the privacy page makes.

## Tests
Pure: normalization of hostile input, the month key across month and year ends and for both hemispheres' time zones (it works from the local day number), first lines, the export format for zero, one and many pages. Store, over the in-memory storage the platform tests use: save, replace, delete, empty-text deletes, pages landing in the right month keys, the index staying true, `listPages` order across months, `clearJournal` leaving no key behind, a corrupt month, a failing write, debounce and flush.

## Acceptance criteria
- [x] A page saved and flushed is read back by a new store instance
- [x] Writing a page touches exactly one month key and the index
- [x] `clearJournal()` removes every journal key
- [x] build, test, lint pass; committed

## Out of scope
The screens (T39). XP and the streak for a page (T05's `recordJournal`). Choosing a prompt (T03).

## Contracts touched
None.

## Contract changes
None: the five contract files and the dev hooks are untouched, and nothing outside `src/meta/journal*.ts` was edited. Two places where the API differs from the wording in Requirements, both on purpose:

- `listPages()` and `recentPages(from, to)` return promises, because they may have to read months from storage. `pageFor(day)` is synchronous and sees only months already read (this month after `loadJournal()`); `loadPage(day)` is its reading twin, added.
- `lastError` is `lastJournalError()` at module level (and `store.lastError` on the class). `savePage` takes `updated` as optional and stamps the clock when it is left out; it returns the page kept, or null.

## Notes
- **Keys.** `journal.<YYYY-MM>` holds a plain JSON array of pages, sorted by day. `journal.index` holds `{ v: 1, months: { "2026-12": 3 } }`: the months that exist with their page counts, so `pageCount()` needs no reads. The keys carry no app prefix (the save's is `sensible-stars.save`) because the ticket and the docs name them this way.
- **What touches what.** A new page writes its month and the index (the count changed); rewriting a page writes its month only; deleting a month's last page removes the month key and rewrites the index; an empty journal has no keys at all. Write order is removals, then the index, then months, so a crash part-way can leave the index listing a missing month (read as empty) but not a stored month unlisted.
- **Months not read yet.** A page saved into one is held as an edit and laid over the month when it is read, which the next write does first, so older pages there are never overwritten. The same covers pages saved before `loadJournal()` on a real store.
- **Corruption.** An unreadable month is copied to `<key>.corrupt`, treated as empty, and removed or overwritten at the next write (only if the copy succeeded). Malformed pages, pages filed under the wrong month and a second page for the same day inside a readable month are dropped quietly. An unreadable index is copied to `journal.index.corrupt` and rebuilt by looking for every month key from 2000 to next year (about 330 reads, once). `clearJournal()` removes the `.corrupt` copies too, since they hold what the player wrote.
- **Failed writes.** `flushJournal()` rejects and `lastJournalError()` returns the line from `JOURNAL_ERRORS` (in `journal.ts`); pages stay in memory, the store stays `pending`, and the next flush tries again. The debounced and lifecycle paths log and swallow the rejection. A failed read sets `JOURNAL_ERRORS.read` and never rejects from the read functions; a write into a month that could not be read is refused rather than risk overwriting it.
- **`WebStorage` hides quota errors**: it swallows the throw and falls back to memory for the session, so `set()` resolves. The store therefore also treats `storage.volatile === true` after a write as a failed write. Side effect: in a browser with no localStorage at all (some private modes) every flush reports the storage-full line. Left alone because `src/platform` is not mine.
- **The time zone** never enters `monthKey`: a day number is already a local calendar day, so its month is plain calendar arithmetic. The tests check that under seven zones by setting `process.env.TZ`.
- **Text is kept as typed**, cut to `JOURNAL.maxChars` UTF-16 units (what a textarea's `maxlength` counts) without splitting a surrogate pair. A page whose text is only white space is no page.
- **Export** uses English day and month names from a table, not `Intl`, so the file is the same on every device. Weather is not in the export (the ticket lists date, prompt and text). `JOURNAL_EXPORT_FILE` is the file name from the design doc.
- **Not verified:** nothing was run in a browser (there is no screen yet, and nothing calls `loadJournal()`), so real localStorage, a real quota error, and the flush on `pagehide` in an actual tab are covered only by the unit tests with fake storage and a fake lifecycle. `npm run e2e` was not run: no shipped code path changed.

### Follow-ups
- **Boot (T39 or T34):** call `loadJournal()` next to `loadSave()` in `BootScene`, and `useMemoryJournal(pages)` wherever `?save=` uses `useMemorySave`, so dev saves never touch the real journal. Until then the journal lives in memory and is lost on reload.
- **Settings, DELETE EVERYTHING (T30):** call `clearJournal()`; RESET PROGRESS must not.
- **T39:** `recentPages` and `listPages` are async; show `lastJournalError()` after a rejected `flushJournal()`; pass `journalPromptText` from `src/lore` to `exportText`. `JOURNAL_ERRORS` are player-facing strings living outside `src/content`, so `tests/content-rules.test.ts` does not walk them (my own test checks ASCII and no exclamation mark); move them into content if that matters.
- **T35 (privacy page):** storage keys are `journal.<YYYY-MM>`, `journal.index` and their `.corrupt` copies.
- `docs/tech-stack.md`'s feature table lists the journal's exports without `loadPage`, `pageCount`, `lastJournalError`, `onJournalChange`, `useMemoryJournal`.
