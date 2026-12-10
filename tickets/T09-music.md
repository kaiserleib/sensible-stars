# T09 — Music: three quiet loops
Status: done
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
- [x] Three songs registered and loopable
- [ ] You auditioned them if you could; if not, say plainly in Notes that no one has heard them. **Not auditioned: no one has heard these songs** (see Notes)
- [x] build, test, lint pass; committed

## Out of scope
Which screen plays which (T30). Sound effects (T08).

## Contracts touched
None.

## Contract changes
None. `SONG_IDS` is now `theme`, `reading`, `nightcap` (the ids in `docs/design.md` → "Audio").

## Notes
- **No one has heard these songs.** They were written by an agent with no audio output. What was checked: every pattern compiles, every bar is whole, each melody note was chosen as a tone of the bar's chord, and a one-off scan found no semitone or tritone between any two voices at any note start. That says the harmony is not wrong; it says nothing about whether the tunes are pleasant or the levels are right. Listen to all three (the audio tools page, or `songRequested`) before T30 ships them, and expect to adjust the instrument levels by ear.
- `theme`: D major, 68 bpm, 24 bars of 4/4 (about 85 s a loop), form A B C A2 B D. The noise channel is one hat tick on beat one of each bar at `drums: 0.08`; set `drums` to 0 if the tick is unwanted.
- `reading`: B minor (the relative minor), 64 bpm, 32 bars (two minutes a loop), no noise channel and `drums: 0`. One or two lead notes a bar, with a silent bar in most phrases. Its last chord is F# minor (the natural v), which leads back to B minor at the top.
- `nightcap`: G major, 60 bpm, 3/4, 24 bars (72 s a loop), ending with two bars on G. It stays on `stepsPerBeat: 4`, so a bar is 12 steps; patterns are four bars (48 steps) because `src/audio/song.test.ts` (not mine to edit) requires every pattern to be a multiple of 16 steps. Keep to four-bar patterns if this song is edited.
- Key choice for `nightcap`: the ticket fixes the key only for `reading`; G is the theme's subdominant, picked so the move from menus to results settles rather than lifts.
- Levels: leads are 0.055 to 0.07 against the scaffold lead's 0.16 (7 to 9 dB under), 12.5% duty; pads 0.024 to 0.03; triangle 0.11 to 0.14 against the scaffold's 0.45.
- `src/audio/songs/score.ts` is a small authoring helper (`score(stepsPerUnit, 'F#5*3 . | ...')`, `ticks(bars, stepsPerBar)`): tokens carry their length, so slow songs are readable. Tests are in `src/audio/songs/songs.test.ts`.
- All three are original; none is transcribed from an existing tune.
- The dev server was not started (wave-1 notes: audio tickets do not need it), so playback in a browser is unverified beyond the compile tests.
