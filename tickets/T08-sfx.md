# T08 — Sound effects
Status: todo
Wave: 1 · Depends on: T00 · Blocks: T28

## Goal
The app's seventeen sounds, all soft: nothing in this app is allowed to startle.

## Owns
- `src/audio/presets.ts`, `src/audio/presets.test.ts`
- `tools/audio.ts` only if the audio page needs a tweak to audition them

Everything else is read-only.

## Read first
- `docs/design.md` → "Audio" (the id list is a contract)
- `src/audio/presets.ts`, `sfx.ts`, `waves.ts` for the preset format
- `../spotter-school/src/audio/presets.ts`, `../book-smart-blackjack/src/audio/presets.ts` for worked presets

## Requirements
1. Presets for exactly these ids: `ui_move`, `ui_confirm`, `ui_back` (retuned softer and lower than the scaffold's), `page`, `chime`, `chime_hi`, `hm`, `candle`, `close_book`, `shimmer`, `star`, `cast`, `drop`, `kept`, `tick`, `breath_in`, `breath_out`. Remove the scaffold's presets that nothing in this app plays.
2. Character: `chime` a two-note glass bell (a rising fifth, sine or triangle, 0.35 s decay); `chime_hi` the same a fourth higher with a third note; `hm` a low soft wooden knock around 180 Hz with no attack click, deliberately quieter than `chime`; `page` filtered noise, 0.12 s; `candle` a breath of noise falling in pitch; `close_book` a soft low thud with a short tail; `shimmer` an arpeggio of five bell notes up a major pentatonic over 0.9 s; `star` one tiny high bell; `cast` a slow rising tone over 2.4 s that the `drop`s land on; `drop` a soft pluck (played ten times in a row at rising `pitch`, so keep it short); `kept` a warm two-note major third; `tick` a 20 ms click for steppers.
3. Loudness: nothing peaks above the scaffold's `ui_confirm`; `hm`, `candle` and `tick` sit at least 6 dB under `chime`. No preset uses a hard square wave above 1.5 kHz.
4. `breath_in` (4 s) and `breath_out` (6 s): a very soft sine swell, rising a whole tone on the in-breath and falling on the out-breath, quieter than everything else in the app; they play six times in a row during the journal's breathing and must not tire the ear.

## Tests
The preset test: every id above exists and no others; each preset's duration and peak gain are within the bounds above (compute from the preset data as the existing test does).

## Acceptance criteria
- [ ] The fifteen ids exist; `tests/ids.test.ts` still passes
- [ ] You auditioned them if you could; if not, say plainly in Notes that no one has heard them (the user will)
- [ ] build, test, lint pass; committed

## Out of scope
Music (T09). Deciding when each plays (T28, T26, T30).

## Contracts touched
None.

## Contract changes
*(Filled in by the implementer.)*

## Notes
*(Filled in by the implementer.)*
