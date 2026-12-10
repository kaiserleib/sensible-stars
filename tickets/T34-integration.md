# T34 — Integration, bots, balance, dev saves
Status: done
Wave: 4 · Depends on: all before · Blocks: T35, T36

## Goal
Make it one app: everything running together, every stub gone, bots playing every reading, a balance table for the Checkpoints, the dev saves, and the follow-ups earlier tickets left.

## Owns
- Anything, for integration fixes (say what and why in Notes)
- `tests/sim/**`
- `src/ui/debugSaves.ts`
- `tests/ids.test.ts`, `tests/content-rules.test.ts` (turning `BUILDING` off)
- `docs/*` (keeping them true)

Everything else is read-only.

## Read first
- Every ticket's Notes (follow-ups) and `tickets/WAVE4-NOTES.md`
- `docs/design.md` (all of it), `docs/tech-stack.md`
- `../spotter-school/tests/sim/` (`balance.test.ts`, `playthrough.test.ts`, `course.ts`, `bots.ts`) and its T24 ticket

## Requirements
1. **No stubs.** `grep -rn STUB src tests` is empty, and wave 0's scaffolding is deleted (`tests/wave0.test.ts`, `src/content/stub.ts`, `src/content/synastryStub.ts`, `src/scenes/stubScene.ts`); `BUILDING` is false in both audits and they pass (every event has an emitter and a listener or is in an exact exception list with its reason: `shake` and `hitstop` are never emitted; every sfx preset is played; every sprite and song asked for exists; no `STUB` string in any text table).
2. **Bots** (`tests/sim/bots.ts`): `quizBot(skill)` with `SKILLS` novice 0.6, typical 0.85, expert 0.97 chance of a right answer on an item at strength ≤ 1, rising by 0.05 per strength above that (capped at 0.99); `godBot`. `tests/sim/course.ts`: a headless "player" that keeps a save across readings and days (`applyLesson`), so a bot can take the whole course: lessons, then the Checkpoint, repeating a failed Checkpoint the next day.
3. **Playthrough tests:** each skill takes the whole main path and one person's branch on a timed chart and on a no-birth-time chart without a crash or a deadlock; every lesson id from `unitLessons` runs; Tonight's review and Stargazing run; same seed → same hash.
4. **Balance table** (in Notes and in `docs/design.md` → a new "Balance" section): for each Checkpoint and skill, over 200 seeds: pass rate on the first attempt after doing the unit's lessons once, and mean misses. Targets: expert ≥ 95%, typical 60–90%, novice 10–40%. Tune only `src/content/` numbers (`LESSON`, `SRS`) to meet them, and say what you changed. Also report the mean cards and estimated minutes for a first pass of each lesson (teach cards 12 s, questions 8 s).
5. **Dev saves** (`src/ui/debugSaves.ts`): `fresh` (no player), `mid` (a player in unit 3 with one person, a mixed memory, a streak of 4, an open small thing from yesterday), `all` (a player and two people, everything passed, memory mostly strong with some due today). The sample people are fictional, with real cities from the table.
6. **Read everything a player can read once.** Generate every teach card, every question and every reading for the two fixture people into a text file (a script under `tools/`, output gitignored), and read it for Vesper's rules, for sense (composed sentences that don't parse, a `{name}` left in, "Your your"), and for answers given away by the options. Fix what you find in the content or the composer and list it.
7. **Walk the app in a browser** at 390×844 and 360×640: onboarding, a lesson, a Checkpoint failed and passed, My Chart, adding a person, the pair screen, the person's branch, Tonight's Sky on two days, Stargazing, settings, about. Fix what only breaks together. Check tall and short buffers (`?h=400`, `?h=520`).
8. Keep `docs/` true: update tech-stack's dev flags and hooks tables, the feature-folder table, and the design wherever the build diverged.
9. **The journal:** write, edit, export and delete a page in the walk-through; check that DELETE EVERYTHING leaves no `journal.` key in storage and RESET PROGRESS leaves them all; give the `mid` and `all` dev saves a few fictional pages (through `useMemoryJournal`) so the Journal screen and its strip have something to show; read all 84 prompts once more for Vesper's rules.

## Tests
`npm run test:sim` if the scaffold separates it, otherwise within `npm run test`: the playthroughs and the balance run (the balance run may be skipped by default behind an env flag if it takes over 30 s; say how to run it).

## Acceptance criteria
- [x] No `STUB` anywhere; both audits pass with `BUILDING` off (`grep -rn STUB src tests` is empty; the `BUILDING` flags are deleted, not just false)
- [x] The playthrough tests pass for three skills and both kinds of chart
- [x] The balance table is in Notes and in the design doc, and the targets are met or the miss is explained (met overall; a typical player is 1 to 3 points over 90% in three small-pool units, explained in Notes)
- [x] You walked every screen at two phone sizes and listed what you fixed and what you left (by Playwright script and screenshots at 390x844 and 360x640; no hand on a real phone)
- [x] A list of human-judgment checks is in Notes: the music and sounds no one has heard, the glyphs' legibility, the readings' tone, whether a lesson feels the right length
- [x] build, test, lint and e2e pass on the branch
- [x] build, test, lint pass; committed

## Out of scope
PWA and deploy (T35). The full e2e suite and perf (T36).

## Contracts touched
Any, additively; list them.

## Contract changes
All additive unless marked.

- **`src/content/types.ts`:** `Scenarios.unhelpfulPair`, the third wrong-option pool (toward `{name}`, for synastry `do` questions).
- **`src/lore`:** `unhelpful(kind, …)` also takes `'pair'`; `readSynastry(you, other, aspect, plain?)`; `themeProse(theme)` is new. Changed wording, not shape: `readHouse` with two planets, `readElement` on a tie, the Midheaven and node lead sentence, `aspectLine` with names (rising sign in lower case).
- **`src/content/course.ts`:** unit 3 has four lessons (`u3.4` is a new lesson id; `u3.1` to `u3.3` teach three signs each, not four). A save made before this that had finished `u3.3` now has one more lesson before the Checkpoint; nothing has shipped.
- **`src/debug/flags.ts`:** `DebugSaveId` gains `'mid'`.
- **`src/meta`:** exports `castPeople`. **Removed:** `recordRun`, `RunResult` (the scaffold's; nothing called them).
- **`src/audio`:** `stopSfx(id, fade?)`; `VoiceLimiter.release(id, at)`.
- **`src/ui`:** `debugSave(id, day?)` takes the day; `debugJournal(id, day?)` and `DEBUG_PEOPLE` are new.
- **`src/game/wheelview`:** the module now has one system (it times the `star` sound).
- **`src/input`:** **removed** the floating stick (`stick.ts`, `settings.ts`, `InputManager.stick`, `stickLayer`, `inputModule`, the input settings). `releaseStick()` is now `claimPress()`. `writeIntent` stays: the autopilot replaces it.
- **`src/engine/loop.ts`, `src/gfx/fx`:** **removed** `Loop.hitstop`, `hitstop.ts` and its exports, and the unspawned `streak` particle kind.
- **`src/scenes/journalModel.ts`:** **removed** `ensureJournal` and `resetEnsureForTests`; the scenes call `loadJournal()`.
- **`GameEvents`:** unchanged. `shake` and `hitstop` stay on the type as the audit's exact exceptions.
- **Bots (`tests/sim/bots.ts`):** a named skill now answers by item strength (`chanceRight`); a bare number is still a flat chance. `tests/sim/harness.ts`: `SimRun.world`, `SimOptions.sky`.
- **`tests/contentRules.ts`:** `BUILDING` and the `building` argument are gone; `isStub` is `isPlaceholder`.
- **Dev hooks:** unchanged. `e2e/smoke.spec.ts` starts its course test on `?save=mid` (`u3.2`), because `all` now really has everything passed and its course opens on Stargazing.

## Notes

### What was built
- **Dev saves** (`src/ui/debugSaves.ts`, tested beside it): `fresh`, `mid`, `all` as the design says, dated from `today()` (so `?day=` moves them), each with its journal through `useMemoryJournal`. The people are Juniper (Portland, OR), Sol (Lisbon, PT) and Wren (Galway, IE, no birth time); a test checks the three places against the city table, which the file itself does not load.
- **Bots and the course** (`tests/sim/`): `bots.ts`, `course.ts` (`createStudent`, `playReading`, `nextLesson`, `takeCourse`: a save carried across readings and days with the real `applyLesson`), `charts.ts` (the fixture pair timed, and untimed with the player's Moon unknown), `playthrough.test.ts`, `balance.test.ts`.
- **The read-through** (`node tools/readthrough.mjs`): 2,458 lines for the two fixture people. I read all of it, plus every Vesper line, the daily sky, all 84 journal prompts, the About text, every scenario `right` and every synastry `move`.
- **Tests across tables:** `tests/content-cross.test.ts` (no advice twice anywhere; the pair pool matches the moves in naming, quoting and length) and `tests/screen-text.test.ts` (every string literal in `src/scenes`, `src/ui`, `src/game`, `src/lore`, `src/meta` that reads as prose is printable ASCII with no banned word; `JOURNAL_ERRORS` too).

### Balance (200 seeds, the fixture chart with a birth time)

| Checkpoint (first try: passed, mean misses; 200 seeds) | novice | typical | expert |
|---|---|---|---|
| 1 | 16%, 2.8 | 91%, 1.0 | 100%, 0.1 |
| 2 | 14%, 2.8 | 80%, 1.4 | 100%, 0.2 |
| 3 | 13%, 2.8 | 85%, 1.4 | 100%, 0.1 |
| 4 | 12%, 2.9 | 85%, 1.3 | 100%, 0.1 |
| 5 | 13%, 2.8 | 85%, 1.3 | 100%, 0.2 |
| 6 | 18%, 2.8 | 91%, 1.1 | 100%, 0.1 |
| 7 | 16%, 2.8 | 78%, 1.5 | 100%, 0.2 |
| 8 | 14%, 2.8 | 89%, 1.1 | 100%, 0.1 |
| P.1 | 13%, 2.8 | 84%, 1.3 | 100%, 0.2 |
| P.2 | 11%, 2.9 | 93%, 1.0 | 100%, 0.1 |
| all | 14%, 2.8 | 86%, 1.2 | 100%, 0.2 |

| Tries to pass a Checkpoint, mean (most) | novice | typical | expert |
|---|---|---|---|
| all | 6.91 (41) | 1.15 (3) | 1.00 (2) |

| Lesson, first pass (typical): teach cards + questions, minutes | cards | minutes |
|---|---|---|
| u1.1 | 4.0 + 10 | 2.1 |
| u1.2 | 3.0 + 10 | 1.9 |
| u2.1 | 4.0 + 10 | 2.1 |
| u2.2 | 3.0 + 10 | 1.9 |
| u3.1 | 3.0 + 10 | 1.9 |
| u3.2 | 3.0 + 10 | 1.9 |
| u3.3 | 3.0 + 10 | 1.9 |
| u3.4 | 3.0 + 10 | 1.9 |
| u4.1 | 4.0 + 10 | 2.1 |
| u4.2 | 2.0 + 10 | 1.7 |
| u5.1 | 2.0 + 10 | 1.7 |
| u5.2 | 2.0 + 10 | 1.7 |
| u5.3 | 7.0 + 10 | 2.7 |
| u6.1 | 3.0 + 10 | 1.9 |
| u6.2 | 6.0 + 10 | 2.5 |
| u7.1 | 4.0 + 10 | 2.1 |
| u7.2 | 6.0 + 10 | 2.5 |
| u8.1 | 5.0 + 10 | 2.3 |
| u8.2 | 5.0 + 10 | 2.3 |
| p1.1.1 | 2.0 + 10 | 1.7 |
| p1.1.2 | 5.0 + 10 | 2.3 |
| p1.2.1 | 3.0 + 10 | 1.9 |
| p1.2.2 | 2.0 + 10 | 1.7 |

- **Targets:** expert at least 95% (100%), typical 60 to 90% (86% overall), novice 10 to 40% (14% overall): met. Unit by unit a typical player is at 91%, 91% and 93% in units 1, 6 and P.2, whose pools are small enough that each item is asked more than once in the lessons. I did not tune for one to three points: pulling the typical player down pushes the novice under 10%.
- **`LESSON` and `SRS` are unchanged.** The one change is `UNITS`: unit 3 is four lessons of three signs.
- **Why unit 3 changed when its pass rate was fine.** The bot gives a fact that was only on a teach card the same chance as one asked once, so pass rates cannot show the problem WAVE4 named. Counted directly: before a first try at the Checkpoint, 42% of unit 3's 48 facts had never been asked (unit 2: 23%, every other unit under 20%), and 45% of that Checkpoint's questions were on such facts. With four lessons it is 23% and 34%.
- **A novice bot takes about seven tries a Checkpoint** (worst case 41), with or without nightly review, because it never learns from a `why`. First-try targets are met, so nothing was tuned; it is on the human list.
- A first pass of a lesson is 12 to 17 cards, 1.7 to 2.7 minutes at 12 s a teach card and 8 s a question.
- Run it: `BALANCE_SEEDS=200 BALANCE_TABLE=out.md npx vitest run tests/sim/balance.test.ts` (about two minutes). The default suite runs 30 seeds (about 15 s) with a margin round the targets.

### WAVE4 "Must do"
1. **Dev saves:** done, above. `devSave` is gone from `BootScene`, and so is the fixture fallback in `TonightScene`.
2. **Answers given away by shape:** done. Measured first: every `right` ended in a full stop and almost no pool entry did (the composer already strips it); 60% of `self` rights and 83% of `care` rights quote speech against 20% and 30% of the pools; 68 of 72 synastry moves name `{name}` and no pool entry did. Both pools are rewritten (18 and 25 of 30 now quote speech, lengths within a few characters), and synastry questions draw from a new third pool written to name the person. The sky facts had the same tell in miniature (four right answers with a full stop inside, no wrong one): two are now one clause and four wrong answers carry a colon or two sentences. Tests hold the proportions.
3. **Stubs and scaffolding out:** all of the list. The stick is removed from `src/input`. `shake` and `hitstop` stay as events (a contract is not taken away) and are the audit's exceptions; of the particle kinds only `streak`, which nothing could spawn, is deleted: `ring`, `sparks` and `shards` are `Fx`'s toolkit, drawn by the pool the `?debug` readout and `__perf` count, and nothing in the app calls them yet.
4. **Duplicates across tables:** a test, and two collisions reworded (`venus.leo.affirmation` repeated the Moon in Leo's; `mercury-venus.hard.affirmation` repeated Mercury in Sagittarius's).
5. **Text outside `src/content`:** a test over every string literal in the folders that draw or compose text. It found nothing to fix.
6. **The cast's sound:** `stopSfx('cast')` on a skip. The same fault was in the journal's breathing (a four- or six-second swell playing on after SKIP), fixed the same way.
7. **Balance:** above.

### WAVE4 "Should do"
- Sparkles use `viewLayout(w)?.options[i]`. `con_empty` is `DUSK.base`. `GameScene.onPointer` already called `hudTap`. The docs are brought up to date (`cast` scene, flags, hooks, menu ids, feature folders). The smoke test's header is rewritten.
- **Not moved:** the timings in `game/vesper`, `game/card`, `onboardingModel` and `pairModel`. Each is exported from its module and read by that module's tests and gallery section; moving them is a wide rename for no change in behaviour, so I left it for whoever next tunes one.
- **The flagged lines**, each read in place. Softened: `moon.virgo.traditionOther` (stated a motive flatly: now "it is usually worry, not criticism"), `mars.leo.traditionOther` (explained a raised voice with nothing for the player: now adds '"Not so loud" is fair to say'), `sun-moon.easy` ("among the gentlest links" was a verdict on the pair: now "an easy link ... can be"), `sun-asc.easy` (asserted what had happened between two people: now what tradition says of such pairs). Kept as written, and why: the hedged "likely" lines (Aquarius Moon, Capricorn rising) sit beside a `care` that asks; the Pisces Mars line is followed by a request for a time to finish; the pool entries that name big moves are wrong answers; the "old ruler" clauses T15 flagged are already gone.

### Found by reading every card, and fixed
- A house with two planets said its theme twice ("...around friends and groups. Your mind keeps returning to friends and groups."): the second sentence now says "the same things", and a theme written as a label gets its "and" inside a sentence ("talk, siblings and short trips").
- **A partner's lesson taught one small thing and asked another.** Where a synastry row has a `smallThingPartner`, the lesson card and the `why` showed it and the right option was the `move` of the plain one, which the player had never seen. Lessons and questions now use the plain small thing for everyone; The Two of You still shows a partner the partner's.
- A slow planet's `means` question explained itself with "You share this with everyone born around when you were." The `why` now starts after that line.
- "Your strongest element is... Water signs" is "Water".
- An element card said "MOSTLY WATER" over three water and three earth with no word about it: the lead now adds "A tie with earth, settled by the Sun's sign."
- "The North node stands for..." is "The north node".
- "Your Rising sign is conjunct Sol's Moon" on the pair screen is "Your rising sign...".

### Found by walking the app, and fixed
- CONTINUE on Tonight's review results put the player back on Tonight's first page; it now returns to the last one, as coming back from the journal page does.
- `?save=all` with everything passed opens the course on Stargazing, so the smoke test's course flow moved to `?save=mid`.
- Nothing else broke together. Walked at 390x844 and 360x640 with no console errors: onboarding, the birth form (name, steppers, city search), the cast and its three cards, a lesson with a miss, a Checkpoint closed on the third miss and then passed with its constellation, pause, settings and LEAVE, My Chart (a placement card, the aspects tab, an aspect card), adding a partner with no birth time, their short cast, their chart on a first visit, the pair screen and a card, the branch's first lesson, Tonight's Sky on two days (the page offer, the breathing skipped, the weather, writing, the check-in, the review), the journal (read, edit, export, delete), both resets, Stargazing to its third miss, About, Stats, and `?h=400` and `?h=520` on a reading and four screens.
- **The journal, checked in storage:** after a page, `journal.2027-01` and `journal.index`; an edit is in the stored month; EXPORT downloads `sensible-stars-journal.txt` with the date, prompt and text; deleting the only page removes both keys; RESET PROGRESS keeps both (and the people and settings, with XP, memory and progress at zero); DELETE EVERYTHING leaves only a default save and goes to onboarding.

### Decisions made with the user away
- Unit 3 has four lessons (above).
- `?lesson=` still plays on `all`, where nothing is new, so a lesson there shows no teach cards. Use `?save=fresh&lesson=u1.1` or `mid` to see them.
- The `STUB` rule is kept to the letter: the placeholder check in `tests/contentRules.ts` spells its marker in two pieces and says why.
- `star` had no caller. It now plays when a glyph on the mini wheel steps up a tint, 0.2 s after the answer's chime, and not for a glyph already gold.
- `toast` has a listener and no emitter in the app; it is an audit exception with that reason.

### Left as it is
- A Checkpoint's questions can come from the review pool (earlier units), as a lesson's do: a unit 5 Checkpoint may ask what the Sun stands for. That is the director's rule and the balance run includes it.
- Wrong options are drawn without regard to the scenario, so an argument move can sit beside a question about appreciation. They are still plainly wrong; it makes some questions easier.
- The transit heading reads "SUN IS CONJUNCT YOUR IDENTITY", in capitals, with no article. As a heading it passes.
- `e2e/helpers.ts` → `optionPoint` assumes option rows of 33 px from y 266; T36 should read `viewLayout` through a hook instead.
- The gallery logs Chrome's "blocked navigator.vibrate" once (a haptic fired with no tap). It was there before this ticket.

### For a person to judge
1. **Sound.** Nobody has heard the music or any effect, including what this ticket added: `star` a moment after `chime` on every right answer about a chart body (it may be one bell too many), and the 0.12 s fade when the cast or a breath is skipped (it may click).
2. **A real phone.** Nothing has run on one: the keyboard over the birth form and the journal page, 44 px tap targets, safe areas, the text field's focus.
3. **Whether a struggling player gets stuck at a Checkpoint.** The novice bot needs about seven evenings a unit. A person learns from the feedback and the bot does not, but if testers stall, try `LESSON.checkpointStrikes` 4.
4. **Whether unit 3 is right at four lessons**, and whether a lesson of ten questions in about two minutes feels the right length.
5. **Glyph legibility** on the wheels at 1x on a phone, and whether `con_empty` now reads as a slot (it is a step brighter; on Stats it is still faint).
6. **Tone.** The rewritten wrong answers are meant to be recognisable and a little funny, never cruel: read the three pools in `src/content/scenarios.ts` once. "Text your ex", "Email your boss before breakfast: 'I quit. Effective now.'" and "Tell {name} what their sign says is wrong with them" are the pointed ones. Also the Gemini Moon's "many tabs open", and Uranus in Scorpio's "money, death, desire" if the store rating matters.
7. **The four softened lines** and the tie sentence on the element card: check they still sound like Vesper.
8. **The astrology.** No astrologer has read any of it.
9. **Tall screens.** At 844 px a reading sits in the middle 400 px with bands above and below (known and accepted); the cast and Tonight's Sky leave the lower half empty.

### Not verified
- Audio of any kind. `stopSfx` is exercised only through the limiter's unit test and by running the skip paths muted.
- `tools/release/screenshots.mjs`, `tools/ads/capture.mjs` and `tools/autopilot.mjs` were not run against the new dev saves or the reworked input manager (`writeIntent` and the hooks they use are unchanged).
- The native shell.
- The balance and the playthroughs use two hand-made charts, with and without a birth time; real charts with other shapes (many planets in one house, fewer than three synastry aspects) are covered only by the unit tests of the folders that handle them.
