# T32 — Onboarding and the cast
Status: done
Wave: 3 · Depends on: T20, T26, T29 · Blocks: T34

## Goal
The first two minutes: Vesper says what this is, the player gives their birth details, and their chart is cast in front of them and its big three named. This is the moment the app has to earn.

## Owns
- `src/scenes/OnboardingScene.ts`, `onboardingModel.ts`, `CastScene.ts` and tests

Everything else is read-only.

## Read first
- `docs/design.md` → "Screens and flow" (Onboarding), "Vesper" (`cast`, `unknownTime`), "Showpiece moments" in `docs/brief.md`
- `docs/art-direction.md` → "The wheel" (the cast uses `progress`), Motion and juice
- `tickets/WAVE3-NOTES.md`: how the earlier waves' APIs landed
- `src/scenes/BirthFormScene.ts` (T29: `flow.birthForm`), `src/ui/wheel.ts` (T20), `src/ui/bubble.ts` (T26), `src/ui/reading.ts`, `src/lore`, `src/meta`
- `../spotter-school/src/scenes/OnboardingScene.ts`

## Requirements
1. `OnboardingScene` (`flow.onboarding()`), two pages with `vesper_full` and her bubble, advanced by a tap. Page 1 introduces her and the idea: she reads charts; the sky part is real astronomy, the meanings are old tradition, and her advice is the kind that is good for anyone. Page 2 asks for the birth details and says they stay on this device. Write the two pages (each up to three bubbles of three lines) in her voice, obeying Vesper's rules. Then `flow.birthForm({ personId: null, isPlayer: true, onDone })`; CANCEL in the form returns to page 2.
2. `CastScene`, shown after the form saves (and reusable: `flow.cast(personId, onDone)` for a newly added person, where it is shorter: no big-three walk, just the cast and CONTINUE): the night sky; `sfx cast`; the large wheel's `progress` runs 0 → 1 over 2.4 s for the rings and then the planets drop in one every 0.15 s, each with `sfx drop` at a rising pitch and Vesper lines from `cast`. Then the big three, one per tap: the wheel focuses the Sun, and a paper card slides up with the player's Sun reading (three parts); tap → the Moon; tap → the rising sign (or, without a birth time, a `unknownTime` line and what a birth time would add). A last tap: "That's the start of it. The course teaches you the rest, a few minutes at a time." → BEGIN → `markSeen('onboarded')` and `flow.course()`.
3. A tap during the cast animation skips to its end; nothing in onboarding can strand the player (BACK from the form works; closing the app mid-way and returning restarts onboarding from the form with the saved person, if one was saved, going straight to the cast).
4. Adding a person from the People screen should pass through the short cast: wire `PeopleScene`'s ADD completion to `flow.cast` if T29 left a hook for it; otherwise note it as a follow-up for T34 rather than editing T29's files.
5. `?scene=onboarding` and `?scene=cast` boot into these with a throwaway save.

## Tests
`onboardingModel` (pure): the sequence of steps for a chart with and without a birth time, skipping, and resuming with a saved player who is not yet onboarded. The cast's timeline: which planet lands at which time, when taps are accepted.

## Acceptance criteria
- [x] You ran onboarding from a fresh save in a browser at phone size, start to course, with a real city and with I DON'T KNOW for the time (rule 12)
- [x] The cast runs at 60 fps on the dev machine and can be skipped with a tap (the skip was run; the frame rate is inferred from frame cost, not watched: see Notes)
- [x] Nothing Vesper says in onboarding promises a prediction
- [x] build, test, lint pass; committed

## Out of scope
The form (T29), the wheel (T20), the course (T30).

## Contracts touched
Adds `flow.cast` to `src/scenes/flow.ts` (additive; T30 owns that file in this wave: add only the one route and its import, at the end, and list it).

## Contract changes
All additive.
- `src/scenes/flow.ts`: one route at the end, `flow.cast(personId, onDone?)`, and its import (`CastScene`, `CastData`). The player (id 0) gets the full walk and BEGIN (`onDone` defaults to `flow.course()`); anyone else gets the short cast and CONTINUE (default `flow.people()`).
- `src/debug/flags.ts`: `'cast'` added to `DEBUG_SCENES`, and `src/scenes/BootScene.ts`: one line, `cast: () => flow.cast(0)`, in `DEV_SCENES`. Requirement 5 asks for `?scene=cast` and there was no other way to get it. BootScene is T30's in this wave, so expect a one-line merge there. `docs/design.md` and `docs/tech-stack.md` still list the `?scene=` values without `cast`.
- `src/scenes/PeopleScene.ts`: the one-line change WAVE3-NOTES allows. ADD's `onDone` is now `(id) => (id === null ? flow.people() : flow.cast(id, () => flow.people()))`.
- `tools/sections/onboarding.ts` is new (the gallery section the definition of done asks for).
- Nothing in `src/sim`, `src/engine`, `src/gfx` or the events changed.

## Notes

**What is where**
- `onboardingModel.ts` (pure): Vesper's two pages (`ONBOARDING_PAGES`), how they type and turn (`pagesTap`, `pagesBack`, `bubbleStart`, `pageTime`), `entryStep`, the cast's numbers (`CAST`), timeline (`landTime`, `landedAt`, `castDuration`, `castProgress`, `dropPitch`), steps (`castSteps`, `createCast`, `castAdvance`, `castTap`, `castFinish`, `acceptsTap`), layout (`castLayout`) and her lines (`castLine`, `OUTRO_LINE`, the no-birth-time card).
- `OnboardingScene.ts`, `CastScene.ts`: both are `MenuScene`s whose one item is the whole screen (`next`), so a tap anywhere, Enter and `__scene.items()` all work the usual way. The last step's item is `begin` or `continue`. For e2e: tap `next` until `begin` appears.

**Calls made while the user was away**
- **Steps.** The player's cast is `cast` (the animation) → `ready` (the finished wheel and "There. Your chart.", until a tap) → `sun` → `moon` → `rising` → `outro` (BEGIN). The `ready` pause is mine: without it the Sun card covers the wheel the moment it is finished.
- **No birth time.** `rising` is replaced by one card, WITH A BIRTH TIME, under her `unknownTime` line: what the hour would add, and that it can be added later under PEOPLE → EDIT. A Moon (or Sun) the chart does not know is left out of the walk, and the card then says the Moon is waiting for the hour too. So the walk is two or three cards, counted on the card ("2 OF 3").
- **Full or short** is decided by the person: id 0 is the full walk, anyone else is short. The short cast says only the one `cast` line without "you" in it, and ends on an `aboutPerson` line with the name.
- **Her lines are chosen by position, not at random**, because each `cast` line suits one moment (rings, planets, finished, headlines). Reordering `VESPER.cast` would move them; a test checks they still fit, not which is which.
- **CANCEL in the form** returns to her second page, already typed in. BACK (Escape) on page 2 goes to page 1; on page 1 and in the cast it does nothing, since there is nowhere behind them.
- **Resuming.** `flow.onboarding()` with a player already saved goes straight to `flow.cast(0)`. `onboarded` is set only at BEGIN, so whatever sends a not-onboarded save to `flow.onboarding()` (T30) gets the resume for free.
- **A tap during the animation** jumps to the finished wheel with one `drop` at the top pitch. `sfx cast` cannot be stopped, so its 2.4 s rise plays out under the finished wheel. Every later step ignores taps for 0.4 s, so a double tap skips nothing.
- **Drops** are pitched up G major pentatonic from G4 (where `cast` ends) to B6: thirteen notes, one per body.
- **The card rises 24 px in 0.3 s** (80 px/s) with its parts fading in, not a slide from off screen: the art rules cap motion at 120 px/s for everything but the cast.
- **Layout.** At 400 px tall the wheel is radius 88 so the tallest big-three card (155 px, plus a 10 px strip for the count and TAP TO GO ON) fits; from 424 px it is 100, and spare height puts the block a third of the way down. A test lays out all 36 Sun, Moon and rising cards and every height from 400 to 520.
- **Vesper is drawn at 2× on her two pages** (`vesper_full`, 96×112), and at 1× (32 px) beside the wheel.
- **Cast timing lives in `onboardingModel.ts`** (`CAST`), not `src/content/timing.ts`, which is outside this ticket's paths. T34 may want to move it.
- **Dev.** `?scene=onboarding` and `?scene=cast` switch to a memory save (and a memory journal) unless `?save=` is given. `?scene=cast` casts a fictional Juniper; `?scene=cast&notime` leaves out her birth time.

**Looked at** (headless Chromium, touch, `deviceScaleFactor: 1`, `?mute`): onboarding from a fresh save to the course at 390×844 with Lisbon and a birth time (both pages, CANCEL back to page 2, the form, the whole cast, three cards, BEGIN → CourseScene), and at 360×600 with I DON'T KNOW (the animation skipped with a tap, a tap inside the lock ignored, the Sun, the birth-time card, BEGIN). `?scene=cast` walked with Enter alone. `?scene=cast&notime`. A person added from People: the short cast, CONTINUE back to People, and CANCEL from ADD back to People. `flow.onboarding()` with a saved player lands on CastScene. The gallery section. No console errors from these screens. `npm run e2e` passes (8 tests).

**Not verified**
- **60 fps was not watched.** Headless Chromium drew about 15 frames a second whatever the load. Measured with `?perf` over the whole animation: 0.64 ms a frame on average, 1.7 ms at worst, no slow frames, so there is room for 60; someone should watch it once on a screen.
- **Nobody has heard it** (`?mute` throughout): `cast`, thirteen `drop`s at these pitches, and whether the drop on a skip sounds right over the still-rising `cast`.
- **No real phone.**
- **The first-launch route.** Title → onboarding for a save with no player is T30's; until it merges, onboarding is reached only by `?scene=onboarding`. BEGIN goes to T30's CourseScene, a stub on this branch.
- The resume was checked by calling `flow.onboarding()` with a saved player, not by closing and reopening a stored save.

**For later tickets**
- **T30 / T34:** send a save that is not `isOnboarded()` to `flow.onboarding()`; it handles both no player and a player saved before BEGIN. `GameScene` still has its `STUB (T32)` fixture fallback (T30's file).
- **T34:** add `cast` to the `?scene=` lists in the docs; the People → cast → People path is wired and has no e2e test.
- **T36:** `next`, `begin`, `continue` as above.
