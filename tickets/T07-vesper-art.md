# T07 — Vesper: her sprites
Status: todo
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
- [ ] You looked at every pose at 1× and 4× (rule 12) and she reads as a moth in a cardigan with glasses, not a butterfly or a fairy: describe what you saw in Notes
- [ ] The four moods are distinguishable at 1×
- [ ] build, test, lint pass; committed

## Out of scope
Her lines (T25). Her bubble and placement in a reading (T26).

## Contracts touched
None.

## Contract changes
*(Filled in by the implementer.)*

## Notes
*(Filled in by the implementer.)*
