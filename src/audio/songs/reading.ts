import type { SongDef } from '../song';
import { score } from './score';

// Readings: B minor (the menu theme's relative) at 64 bpm, and mostly space. One or two
// notes a bar at most, a bar of nothing in most phrases, a pad and a bass that each move
// once every two bars, and no noise channel: it sits under text. 32 bars of 4/4 (one
// loop is two minutes), written in quarter notes:
//   P1 Bm Bm G  G     P2 D  D  A  A     P3 Em Em Bm Bm     P4 G  G  F#m F#m
// played twice, with P1 and P3 answered differently the second time.
const QUARTER = 4;
const m = (src: string): string => score(QUARTER, src);

const PAD = {
  one: m('D4*4 | D4*3 . | B3*4 | B3*3 .'),
  two: m('F#4*4 | F#4*3 . | E4*4 | E4*3 .'),
  three: m('G4*4 | G4*3 . | F#4*4 | F#4*3 .'),
  four: m('B3*4 | B3*3 . | A3*4 | A3*3 .'),
};
const BASS = {
  one: m('B2*4 | B2*3 . | G2*4 | G2*3 .'),
  two: m('D3*4 | D3*3 . | A2*4 | A2*3 .'),
  three: m('E2*4 | E2*3 . | B2*4 | B2*3 .'),
  four: m('G2*4 | G2*3 . | F#2*4 | F#2*3 .'),
};

export const reading: SongDef = {
  id: 'reading',
  bpm: 64,
  stepsPerBeat: 4,
  // The same box as the menu, softer at the front and lower in the mix.
  p1: { vol: 0.055, duty: 0.125, attack: 0.012, decay: 0.5, sustain: 0.25, release: 0.4 },
  p2: { vol: 0.024, duty: 0.5, attack: 0.5, decay: 0.5, sustain: 0.8, release: 0.6 },
  tri: { vol: 0.11, attack: 0.25, decay: 0.5, sustain: 0.8, release: 0.6 },
  drums: 0,
  patterns: {
    P1: { p1: m('F#5*3 . | D5*2 .*2 | B4*3 . | .*4'), p2: PAD.one, tri: BASS.one },
    P2: { p1: m('A4*2 D5*2 | .*4 | E5*3 . | C#5*2 .*2'), p2: PAD.two, tri: BASS.two },
    P3: { p1: m('G4*2 B4*2 | E5*3 . | D5*4 | .*4'), p2: PAD.three, tri: BASS.three },
    P4: { p1: m('B4*3 . | D5*2 .*2 | C#5*4 | .*4'), p2: PAD.four, tri: BASS.four },
    P1b: { p1: m('.*2 B4*2 | F#5*3 . | G5*3 . | D5*2 .*2'), p2: PAD.one, tri: BASS.one },
    P3b: { p1: m('.*4 | B4*2 E5*2 | F#5*4 | D5*2 .*2'), p2: PAD.three, tri: BASS.three },
  },
  order: ['P1', 'P2', 'P3', 'P4', 'P1b', 'P2', 'P3b', 'P4'],
  loop: 0,
};
