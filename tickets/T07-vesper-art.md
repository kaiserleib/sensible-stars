# T07 — Vesper: her sprites
Status: done
Wave: 1 · Depends on: T00 · Blocks: T26, T30, T32

## Goal
Vesper, the luna moth astrologer, in four moods at 32×32 and once full-length at 48×56. She is the face of the app and of its icon.

## Owns
- `src/art/vesper.sprites.ts`
- one registration line in `src/art/index.ts`
- `tools/sections/vesper.ts`

Everything else is read-only.

## Read first
- `docs/art-direction.md` → Rules, Palette, the `vesper_*` rows of "Sprite list"
- `docs/design.md` → "Vesper"
- `../spotter-school/src/art/mirage.sprites.ts` and `../book-smart-blackjack/src/art/vig.sprites.ts`: how the siblings drew and animated their guides

## Requirements
1. `vesper_calm`, `vesper_pleased`, `vesper_thinking`, `vesper_sleepy`: 32×32, two frames each (follow the scaffold's frame convention). Chest up, three-quarter view facing left (she sits right of the wheel and looks toward the card): pale green wings (`MOTH`) with the luna moth's eyespots and long tails, feathery antennae, round reading glasses with a glint, a plum cardigan (`PLUM`), a cream mug (`PAPER`). 1 px outline in the darkest step of each material's own ramp; lit from the top-left.
2. The moods read at a glance from the eyes, the antennae and one prop: calm (level gaze, mug held), pleased (eyes closed in a smile, antennae lifted), thinking (eyes up and to the side, a hand at her chin), sleepy (lids half down, antennae drooping, steam off the mug). The second frame of each is a small idle change: a wing settle, a blink, the steam moving.
3. `vesper_full`, 48×56, two frames: all of her, wings spread, tails trailing, cardigan and mug, for the title and onboarding.
4. A gallery section: every pose at 1×, 2× and 4×, animated at 1.2 s a frame, on `NIGHT.dark` and on `PAPER.light`.

## Tests
A test that the five ids exist with the right sizes and frame counts and use only palette colors.

## Acceptance criteria
- [x] You looked at every pose at 1× and 4× (rule 12) and she reads as a moth in a cardigan with glasses, not a butterfly or a fairy: describe what you saw in Notes
- [x] The four moods are distinguishable at 1×
- [x] build, test, lint pass; committed

## Out of scope
Her lines (T25). Her bubble and placement in a reading (T26).

## Contracts touched
None.

## Contract changes
None. Two additions outside the Owns list, both new files or exports: the test asked for under "Tests" lives at `src/art/vesper.sprites.test.ts`, and `vesper.sprites.ts` exports `VESPER_SPRITES` (the five ids) for the gallery section and the test.

## Notes
**How she is drawn.** Not typed grids: each part (wing, head, cardigan, mug, hand) is a shape plotted into a char grid at import time, given a 1 px rim in its own ramp's outline and lit from the top-left, then the face, eyespots and antennae are placed pixel by pixel. All five sprites share the same head and torso code, so the silhouette holds still when a mood changes. The result is still an ordinary `defineSprite` grid. Ramps used: `MOTH`, `PLUM`, `PAPER`, plus `NIGHT.light` for the glasses frames, `NIGHT.outline` for pupils and `DUSK.hot` for the glint. No gold (gold means learned).

**Calls made without the user.**
- The second frame is a wing settle (tips sink 1 px) for calm, pleased, thinking and full, not a blink: at 1.2 s a frame a blink would hold her eyes shut half the time and read as dozing. Pleased also lifts her antennae a little; thinking moves her eyes from up-and-right to up; sleepy closes her half-shut eyes, droops further and moves the steam.
- The mug is in every pose (it is part of who she is); steam only when sleepy, a hand at her chin only when thinking, and thinking cocks one antenna up.
- Anchor is the default `center`. T26 and T30 place her; nothing in the ticket asked for another.
- The far wing's tail is hidden behind the mug in the busts; the near one runs off the bottom of the frame.

**What I saw** (gallery section "Vesper", Chromium via Playwright at `deviceScaleFactor: 1`, every pose at 1×, 2× and 4× on both grounds, and both frames of each at 10×):
- At 4× she reads as a pale, round-headed moth: green forewings with a plum leading edge and a dark eyespot, round navy-rimmed glasses, a plum cardigan with a V of chest fuzz and cream buttons, a cream mug held out to the left, comb-toothed antennae. `vesper_full` is the clearest luna moth: spread forewings, hindwings narrowing into two long tails, abdomen and two thin legs under the hem. Not a butterfly (tails, eyespots, feathered antennae, fuzzy body) and not a fairy (no human face or limbs).
- At 1× the moods are told apart by silhouette, not by the eyes: pleased has tall upright antennae, sleepy has them flat and a pale wisp of steam at the left, thinking has the diagonal sleeve across her front and one antenna up, calm has neither. The eye shapes (arcs, raised pupils, lowered lids) only become legible from 2×.
- Weak spots, honestly: on `PAPER.light` the antennae are faint (tan on cream), though still visible. In the busts the wings fill the frame behind her, so the "long tails" are only a strip at the lower right. The chin hand is a small pale oval on her jaw; it reads as a hand at 4× and mostly as "arm raised" below that. The level antennae are a little tangled next to the pleased ones.
- Looked at as stills. I did not watch the two frames alternate in a live browser; the gallery animates them and both frames of each were checked side by side.

**Follow-ups.** T26/T30/T32: draw her with `frame: Math.floor(t / 1.2)`. If she sits on a paper card, consider a `NIGHT` or `PLUM` disc behind her for the antennae. The icon (T35) can crop `vesper_calm`.
