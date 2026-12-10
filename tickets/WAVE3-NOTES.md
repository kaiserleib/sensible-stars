# Wave 3 notes: how waves 1 and 2 landed

Read `tickets/WAVE1-NOTES.md` and `tickets/WAVE2-NOTES.md` first: they still apply. This page adds wave 2 and the seams between this wave's six tickets.

## Who owns what in this wave
Six tickets run together. Stay in your files; these are the shared edges:
- **`src/scenes/flow.ts` is T30's.** Every route already exists (`title`, `course`, `launch`, `chart`, `people`, `pair`, `tonight`, `stats`, `about`, `onboarding`, `birthForm`, `journal`, `page`, `top`). T32 adds exactly one route, `cast(personId, onDone?)`, at the end of the file. Nobody else edits it: fill your stub scene files instead.
- **`src/scenes/GameScene.ts`, `BootScene.ts`, `TitleScene.ts`, `SettingsOverlay.ts` are T30's.** T30 does these things for the others: calls `loadJournal()` beside `loadSave()` at boot (and `useMemoryJournal()` wherever `?save=` uses a memory save); makes DELETE EVERYTHING call `clearJournal()`; replaces `recordRun` with `recordLesson`; removes the `fixturePeople()` fallback (no player → onboarding); draws the night sky behind a reading (`drawNight` at z 0: today the reading's background is flat).
- **The director (T27) is the only thing that emits `vesperSays`, `lessonProgress`, `itemGraded`, `scoreChanged`, `lifeLost`, `bookClosed`, `runOver`.** Scenes outside a reading draw Vesper themselves with `drawBubble` and `pickLineAvoiding`.
- **PeopleScene and BirthFormScene are finished (T29).** T32 may add the one call that sends a newly added person through the short cast only if it is a one-line change in `PeopleScene`'s add-completion handler; say so under Contract changes.

## The question maker (`src/game/quiz`, T18)
`zodiacItems()`, `personItems(p)`, `pairItems(you, other)`, `allItems(people)`, `groupOf(item, people?)` (needs `people` for `c.<P>.house.*`), `groupItems(group, people)`, `itemBody(item)`, `itemExists(item, people)`, `makeAsk(item, people, rng)`, `makeTeach(group, people)`, `lessonSpec(id, people)`, `unitLessons(people, person?)` (a flat list of lesson ids in order, each unit ending in its `.cp`), `tonightSpec(people, memory, today)` (null when nothing is due; `questions` is the pool size: **the director applies the cap of `TONIGHT.reviewMax`**), `stargazingSpec(people, memory)`.
- A pool smaller than `LESSON.minPool` is the director's to fill from `review`. A pair with nothing in orb has a four-item "two of you" unit and no `p<P>.2.2`.
- A player with planets in more than six houses has `c.0.house.*` items no lesson teaches (the design caps the cards at six). They can still be drawn as questions: when the director draws an item at strength 0 whose group was never taught, it shows that group's teach card first.
- Sign questions (`c.*.sign.*`) show the bare zodiac on the mini wheel, so the wheel can't give the answer away. The element question reads "Your strongest element is...".
- T30 needs a short label for an item on the results screen: add a pure `itemLabel(item, people)` to `src/game/quiz` (additive; say so).

## The card (`src/game/card`, T19)
`showCard(w, card)`, `clearCard(w)`. It emits `cardShown` then `sfx page`; on an answer: state → `feedback`, then `cardGraded`, then `chime`/`chime_hi`/`hm` and the haptic. The streak is read before `cardGraded`, so update `lesson.streak` inside your `cardGraded` listener. A director sound emitted inside `cardGraded` plays before `hm`. `showCard` does not check `world.phase`. The system adds `dt` before reading a press: locks pass on the 24th tick (teach), 15th (ask), 30th (feedback). `t` keeps running in `idle`.

## The card view (`src/game/cardview`, T21)
`choiceAt(w, x, y)` (buffer px), `choiceForKey(w, code)`, `viewLayout(w)` (the rects on screen now: `card`, `options[i]`, `cont`), `cardLayout`, `layoutCard`. In teach and feedback only the card or CONTINUE means `next`. On screens taller than 440 the reading stays in the centred 400 px playfield with bands above and below (the spread layout exists and is switched off); leave that as it is.

## The wheel (`src/ui/wheel.ts`, T20)
`drawWheel(r, spec)`, `wheelHit(spec, x, y)`; import from the file. `WheelSpec`: `cx`, `cy`, `radius` (40..100), `chart` (null = the bare zodiac), `other?`, `tints?` (per body; ignored on a bi-wheel), `slot?`, `otherSlot?` (slot numbers), `aspects?` (**nothing is drawn unless you pass `chart.aspects` or `synastry(a, b)`**), `focus?: { bodies?, otherBodies?, sign?, aspect? }` (`aspect` is an `Aspect` object), `signs?: 'all' | 'near' | 'none'`, `only?`, `otherOnly?`, `mini?`, `t`, `progress?`. `wheelHit` returns a body, or a sign on the band, or null in the empty middle.
- The cast: `progress = t < 2.4 ? t / 4.8 : 0.5 + (t - 2.4) / (13 * 0.15) / 2`; `castCount(progress, 13)` tells you how many bodies have landed, for timing `sfx drop` (at least 30 ms apart, pitched up G major pentatonic so they sit on `sfx cast`).

## Vesper (`src/game/vesper`, `src/ui/bubble.ts`, T26)
In a reading she reacts to events by herself; the director only chooses words. Emit `vesperSays` with text already `fill()`ed; if a line and the first `cardShown` land in the same tick, emit the line first. In a reading her words wrap at 128 px (every `VESPER` line fits three rows at that width; a test checks). Outside a reading: `drawBubble(r, x, y, layoutBubble(text), { chars, tail, tailAt, alpha })`, `typedChars`, `TYPE_RATE`; import from `src/ui/bubble`. Draw her with `frame: Math.floor(t / 1.2) % 2`, on the night sky.

## HUD and juice (T28)
`hudLayout()`, `hudPauseHit(x, y)`, `hudTap(world, x, y)` (emits `pauseRequested`; `GameScene` should call it). Candles follow `world.run.lives` and `lifeLost`. Juice plays `candle` and `close_book`; the card plays `page`, `chime`, `chime_hi`, `hm`. The scaffold's shake and popups are deleted; `hitstop.ts` survives only because `main.ts` imports `setHitstopSink` (T34 removes both).

## The birth form and People (T29)
`flow.birthForm({ personId: number | null, isPlayer?, onDone?(personId | null) })`: `onDone(null)` means CANCEL. The form does not set `onboarded`; the player is saved with kind `friend`. People's BACK goes to `flow.title()`; its CHART and THE TWO OF YOU go to `flow.chart(id)` and `flow.pair(id)`. A glyph whose sign depends on an unknown birth time is left out (that can be the Moon as well as rising). Menu item ids and the `field-name` / `field-place` test ids are listed in T29's Notes.

## Things each ticket must not forget
- **T27:** apply `TONIGHT.reviewMax`; choose `checkpointPass` lines only on a first pass (T30 knows whether it is one: the director just avoids that set, and T30 picks the results line); never the same item twice in a row; `world.run.time` advances only while a card is up.
- **T30:** at 400 px tall the title's eighth row ends at y 371 and the sill starts at 376: lay the menu out so all eight rows, the logo, the streak line and Vesper fit at 400, and check it. Use `checkpointPass` only when a constellation was just earned and it was not the last unit. The reset dialogs name what is kept and what goes (people, progress, journal). Credit GeoNames (CC BY 4.0) and astronomy-engine (MIT) on About.
- **T31:** for anyone but the player, show cards only for Sun, Moon, rising, Mercury, Venus, Mars and the element (the slow planets, `mc` and `node` have no text about another person; list their placements, without cards). Listen for `wheel` yourself.
- **T32:** the form is opened with `isPlayer: true`; decide what CANCEL does in onboarding (go back to Vesper's second page). Set `onboarded` only at BEGIN.
- **T33:** each Moon `mood` already names its sign, so the heading shouldn't repeat it. Four `skipped` lines point at tonight's small thing: the check-in comes before it, as the design orders.
- **T39:** open the text field straight from the tap handler; `autocapitalize: 'sentences'`; `await` `listPages()` / `recentPages()`; show `lastJournalError()` after a rejected flush; pass `journalPromptText` to `exportText`; the routes and stub scenes (`JournalScene`, `PageScene`) already exist.
- **Everyone:** nobody has run any of this on a real phone. Keep every tap target at 44 CSS px or more on a 360 px wide screen (that is 33 buffer px at 3×, not 30).
