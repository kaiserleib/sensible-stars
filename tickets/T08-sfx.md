# T08 — Sound effects
Status: done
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
- [x] The fifteen ids exist; `tests/ids.test.ts` still passes (seventeen: the list in Requirements and `docs/design.md` has seventeen, and all are present)
- [ ] You auditioned them if you could; if not, say plainly in Notes that no one has heard them (the user will). **Not auditioned: no one has heard these sounds.** See Notes.
- [x] build, test, lint pass; committed

## Out of scope
Music (T09). Deciding when each plays (T28, T26, T30).

## Contracts touched
None.

## Contract changes
None. `SFX_IDS` and `SfxId` now name the seventeen ids in `docs/design.md`; the scaffold's `catch`, `hit` and `game_over` are gone (nothing in `src`, `tests`, `tools` or `e2e` played them). `SFX_LIMITS` lost its `catch` entry and gained `breath_in`, `breath_out` and `cast` (one voice at a time each).

## Notes
- **No one has heard these sounds.** They were written by an agent with no ears, from the numbers. What was checked: the preset test (ids, durations, worst-case summed envelope peaks, intervals), and a headless Chromium run of `tools/audio.html?mute` that pressed all seventeen buttons and played `drop` ten times at rising pitch with no Web Audio errors or warnings and no limiter refusals. Audition them at `/tools/audio.html` and expect to retune by ear, most likely `hm`, `candle`, the breaths and `cast`, whose levels were set by rule, not by listening.
- The ticket says "seventeen" in the Goal and "fifteen" in the acceptance box; the id list has seventeen, which is what was built and what the test demands.
- Loudness is measured in the test as the worst-case sum of every layer's envelope (all in phase), sampled every 0.5 ms, using the same envelope maths as `sfx.ts`. Peaks: `chime` 0.22, `chime_hi` 0.21, `close_book` 0.21, `kept` 0.18, `shimmer` 0.16, `drop` 0.15, `ui_confirm` 0.14 (the scaffold's was 0.24, the ceiling), `ui_back` 0.11, `ui_move` 0.10, `page` 0.10, `cast` 0.085, `star` 0.08, `hm` 0.08, `candle` 0.08, `tick` 0.08, breaths 0.036. That is gain, not perceived loudness: noise and low sines read quieter than a bell at the same gain, so `hm` (186 Hz) may be close to silent on a phone speaker. It has a triangle layer and a 360 Hz partial for that reason; if it still vanishes, raise the partial before the fundamental.
- The envelope format decays exponentially to near silence (about -64 dB) over `decay`, so the bells' "0.35 s decay" is the written decay time; the audible ring is shorter than that. If the chime sounds clipped, give the bell a little `sustain` and `release` instead of a longer decay.
- No preset uses a square wave at all, which satisfies "no hard square above 1.5 kHz" with room; the test still checks the rule so a later retune cannot break it.
- The breaths sit at D4 to E4 (294 to 330 Hz), not lower, with a very faint octave on top, because a sine much below that does not come out of a phone speaker. The in-breath ends on the note the out-breath starts on.
- `chime_hi`'s third note is the octave above its first (a fourth above its second).
- `drop` is 0.12 s and plays under the default limiter (3 voices, 30 ms apart): ten in a row need to be at least 30 ms apart, which T32's cast should easily be. `voicePitch` clamps `pitch` to 0.25 to 8.
- `cast` rises an octave, G3 to G4, over 2.4 s. If the `drop`s should land in tune with it, pitch them from a C5 base (`drop` is C5 at pitch 1) along G major or pentatonic steps; that is T32's call.
- `tools/audio.ts` needed no change: it lists `SFX_IDS`.

### Follow-ups
- T28, T26, T30, T32, T39: play these ids; `tests/ids.test.ts` turns strict in T34 and will then fail for any id nothing plays.
- The user: listen to all seventeen on a phone, not only on headphones.
