# T37 — The journal store
Status: todo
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
- [ ] A page saved and flushed is read back by a new store instance
- [ ] Writing a page touches exactly one month key and the index
- [ ] `clearJournal()` removes every journal key
- [ ] build, test, lint pass; committed

## Out of scope
The screens (T39). XP and the streak for a page (T05's `recordJournal`). Choosing a prompt (T03).

## Contracts touched
None.

## Contract changes
*(Filled in by the implementer.)*

## Notes
*(Filled in by the implementer.)*
