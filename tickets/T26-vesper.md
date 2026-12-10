# T26 — Vesper in a reading
Status: todo
Wave: 2 · Depends on: T07, T25 · Blocks: T27, T34

## Goal
Vesper beside the wheel during a reading: her pose, her idle animation, and the speech bubble that carries `vesperSays`.

## Owns
- `src/game/vesper/**`
- `src/ui/bubble.ts` (the bubble, for other screens too) and its test

Everything else is read-only.

## Read first
- `docs/art-direction.md` → the `vesper_*` sprites, "Sprite sizes" (Vesper in a reading), the reading layout
- `docs/design.md` → "Vesper"
- `tickets/WAVE2-NOTES.md`: how wave 1's APIs landed
- `../spotter-school/src/game/mirage/` (`index.ts`, `bubble.ts`): port the bubble's typing and paging

## Requirements
1. `src/ui/bubble.ts`: `layoutBubble(text, maxWidth = 150)` (wrapped rows, size) and `drawBubble(r, x, y, layout, opts)`: a `PAPER.light` panel with a 1 px `PAPER.dark` edge and a small tail toward Vesper, text in `NIGHT.dark`, an optional typed-in reveal (`opts.chars`).
2. The module's layer at z 50: Vesper at (212, 44) in a reading, pose from the last `vesperSays` mood (default `calm`), idling between her two frames every 1.2 s; the bubble from x 100 to 236 under her, typing in at 60 characters a second, staying until the next `cardShown` or 6 s, whichever is later, then fading over 0.3 s.
3. React without being told: `cardGraded` right → `pleased` for 1.5 s; wrong → `thinking`; `bookClosed` → `sleepy` and stay. These are poses only; the words always come from `vesperSays` (the director chooses lines).
4. One or two `fx_mote` sprites drift near her, slowly, from a presentation rng.
5. On tall screens she and the bubble keep their positions relative to the wheel.

## Tests
Bubble layout for one, two and three lines and the widest legal line; the typing reveal; pose changes on each event and their timeouts, through `createHeadlessGame()` by emitting events; no crash with no line yet.

## Acceptance criteria
- [ ] You looked at her in a running reading (`/?lesson=u1.1&mute`) saying a three-line line (rule 12)
- [ ] The bubble never covers the card or the wheel at 400 px tall
- [ ] build, test, lint pass; committed

## Out of scope
Choosing lines (T27 emits `vesperSays`). Her sprites (T07) and words (T25).

## Contracts touched
Listens to `vesperSays`, `cardShown`, `cardGraded`, `bookClosed`.

## Contract changes
*(Filled in by the implementer.)*

## Notes
*(Filled in by the implementer.)*
