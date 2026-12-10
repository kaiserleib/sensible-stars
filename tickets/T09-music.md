# T09 — Music: three quiet loops
Status: todo
Wave: 1 · Depends on: T00 · Blocks: T30

## Goal
Three slow chiptune loops that can be left on for twenty minutes: a menu theme, a sparser one for readings, and a nightcap for results and Tonight's Sky.

## Owns
- `src/audio/songs/**`

Everything else is read-only.

## Read first
- `docs/design.md` → "Audio"
- `src/audio/song.ts`, `src/audio/songs/theme.ts`, `src/audio/music.ts` for the format (one step string per channel: `p1`, `p2`, `tri`, `noise`)
- `../spotter-school/src/audio/songs/` for a slow worked example

## Requirements
1. `theme` (replace the scaffold's): 68 bpm, a major key, a music-box lead on `p1` with a thin duty cycle, soft sustained thirds on `p2`, a slow triangle bass, a noise channel that is silent or a tick on beat one. 16 to 32 bars, looping seamlessly.
2. `reading`: 64 bpm, the same key or its relative minor, sparser: long notes, rests, no noise channel at all. It must not pull attention from text. At least 24 bars so the loop isn't noticed.
3. `nightcap`: 60 bpm, a lullaby in 3/4 or 6/8, resolving. 16 to 24 bars.
4. Register all three in `src/audio/songs/index.ts` (`SONG_IDS`). Mix the lead at least 6 dB under the scaffold theme's lead; nothing here is energetic.
5. Each song is original. Do not transcribe an existing lullaby or tune.

## Tests
The song tests the scaffold has (every channel the same length, every note parses) extended to the three songs; a test that `reading` has an empty noise channel and that each tempo is as specified.

## Acceptance criteria
- [ ] Three songs registered and loopable
- [ ] You auditioned them if you could; if not, say plainly in Notes that no one has heard them
- [ ] build, test, lint pass; committed

## Out of scope
Which screen plays which (T30). Sound effects (T08).

## Contracts touched
None.

## Contract changes
*(Filled in by the implementer.)*

## Notes
*(Filled in by the implementer.)*
