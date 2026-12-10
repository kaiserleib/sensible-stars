# T32 — Onboarding and the cast
Status: todo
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
- [ ] You ran onboarding from a fresh save in a browser at phone size, start to course, with a real city and with I DON'T KNOW for the time (rule 12)
- [ ] The cast runs at 60 fps on the dev machine and can be skipped with a tap
- [ ] Nothing Vesper says in onboarding promises a prediction
- [ ] build, test, lint pass; committed

## Out of scope
The form (T29), the wheel (T20), the course (T30).

## Contracts touched
Adds `flow.cast` to `src/scenes/flow.ts` (additive; T30 owns that file in this wave: add only the one route and its import, at the end, and list it).

## Contract changes
*(Filled in by the implementer.)*

## Notes
*(Filled in by the implementer.)*
