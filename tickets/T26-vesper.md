# T26 — Vesper in a reading
Status: done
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
- [x] You looked at her in a running reading (`/?lesson=u1.1&mute`) saying a three-line line (rule 12): at 400 and 520 px tall, by emitting `vesperSays` on `__game.world.events`, since the director (T27) says nothing yet
- [x] The bubble never covers the card or the wheel at 400 px tall: by its rectangle (x 100..236, y 59..100 for three rows, tested), and seen over the stub card. **Not seen beside the real wheel**, which is T20's and still a stub here
- [x] build, test, lint pass (and `npm run e2e`); committed

## Out of scope
Choosing lines (T27 emits `vesperSays`). Her sprites (T07) and words (T25).

## Contracts touched
Listens to `vesperSays`, `cardShown`, `cardGraded`, `bookClosed`.

## Contract changes
None to a contract file. Additions:
- `src/game/vesper/index.ts` now exports, beside `vesperModule`: `vesperView(w) → { mood, frame, bubble, chars, alpha }` (what she is doing at `w.time`; the object is reused), and the constants `VESPER_POS`, `BUBBLE_LEFT`, `BUBBLE_RIGHT`, `BUBBLE_TOP`, `BUBBLE_TEXT_W`, `IDLE_FRAME_TIME`, `BUBBLE_HOLD`, `BUBBLE_FADE`, `PLEASED_TIME`.
- `src/ui/bubble.ts` (new; import it from its file, it is not in `src/ui/index.ts`): `layoutBubble`, `drawBubble`, `typedChars`, `typeTime`, `TYPE_RATE`, the `BUBBLE_*` sizes, types `BubbleLayout`, `BubbleOpts`, `BubbleTail`.
- One file outside Owns: `tools/sections/bubble.ts`, the gallery section the definition of done asks for ("Vesper in a reading (T26)").

## Notes
**How it works.** The module has a layer and no system: everything is worked out from `world.time` and four event listeners, so there is nothing to step and nothing allocated per frame (a line is wrapped once, when it is said). Her motes use `createRng(seed + '#vesper')`; a test checks the world's rng is never spent.

**Calls made where the ticket left room:**
- **`maxWidth` is the width the words wrap at**, not the panel's: the panel is 8 px wider. So the default 150 is exactly `LIMITS.vesper.width` and every legal line is three rows at the default. The art doc's "panel up to 150 px wide" would have made the default wrap at 142 and break that.
- **In a reading the words wrap at 128 px**, not 150: the column given (x 100 to 236) is 136 wide, and a 150 px line would run over the wheel. Every line in `VESPER` today still fits three rows at 128 (72 of 146 use all three), and `vesper.test.ts` fails if a new line does not. `JOURNAL_TEXT`'s Vesper lines are not checked: they are not said in a reading. A fourth row would still clear the card (bottom at y 110), so the cost of a miss is looks, not overlap.
- **The bubble is sized to its words** and keeps its right edge at 236 and its top at 62, with the tail's tip at her centre (x 212, y 59). "Mm." in a fixed 136 x 46 box looked empty. Three rows end at y 100.
- **"6 s" is counted from when the line is said**, typing included. A card that came up before the line does not count as "the next `cardShown`".
- **Wrong answer: `thinking` until the next `cardShown`** (the ticket gives no time). Right: `pleased` for 1.5 s.
- **Reaction against the director's mood.** A reaction holds over the said mood until it runs out, whichever order `cardGraded` and `vesperSays` arrive in within a tick; a `vesperSays` on a later tick ends it, so the director's words always get the pose they ask for. After `bookClosed` she is `sleepy` whatever is said.
- **The said mood lasts until the next line**, as the ticket says ("pose from the last `vesperSays` mood"): a `pleased` line leaves her pleased through the next question. T27 can send a `calm` line, or we add a timeout here, if that reads oddly in play.
- **Two motes**, always (the ticket allows one or two): one by her left antenna, one by her right wing, each on two slow sine waves, under 4 px/s, two twinkle frames every 1.6 to 2.6 s. Drawn behind her.
- **Tall screens:** she draws in playfield coordinates, as every layer does, so she moves with whatever else is in the playfield. That is "relative to the wheel" as long as T20 draws the mini wheel in playfield coordinates too (the art doc's layout says it does). If T20 or T21 moves things inside a tall buffer, this needs the same offset.
- **Timings are constants in the module**, not in `src/content/` (not mine to edit). Move them to `content/timing.ts` at integration if wanted.
- The pose tests build `createGame({ modules: [vesperModule] })` rather than `createHeadlessGame()`, so the director (a stub now, T27 later) cannot emit into the timings under test. One test attaches her to a `createHeadlessGame()` and runs beside the real sim.

**For T27:** emit `vesperSays` with text already `fill()`ed. A line said in the same tick as the first `cardShown` shows for 6 s whichever is emitted first... if `cardShown` comes first it stays until the second card instead; emit the line first if that matters. Nothing here plays a sound when she speaks.

**For T32 and the menus:** `drawBubble(r, x, y, layoutBubble(text), { chars: typedChars(layout.chars, elapsed), tail: 'left', tailAt })`. `alpha` sets `ctx.globalAlpha` and puts it back to 1.

**Not verified:** the bubble beside the real mini wheel (T20) and the real card (T21); a real line from the director (T27); a phone. Fade and typing were seen in screenshots mid-way, not as motion.
