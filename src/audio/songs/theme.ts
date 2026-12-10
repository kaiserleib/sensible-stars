import type { SongDef } from '../song';
import { score, ticks } from './score';

// Menus: D major at 68 bpm, a music box over a held pad. 24 bars of 4/4 (one loop is
// about 85 s), written in eighth notes:
//   A   D  Bm G  A    the tune: up the chord, and back down
//   B   D  F#m G A    the same start, reaching one note higher
//   C   G  D/F# Em A  a middle part that leans on the subdominant
//   A2  D  Bm G  A    the tune again, an octave brighter at its top
//   B   (as before)
//   D   Em A  D  D    home, and a long last note before the top
const EIGHTH = 2;
const BAR = 16;
const m = (src: string): string => score(EIGHTH, src);

export const theme: SongDef = {
  id: 'theme',
  bpm: 68,
  stepsPerBeat: 4,
  // A music box: thin, all attack, a quick fall and a faint ring. Less than half the
  // scaffold lead's level (0.16), so more than 6 dB under it.
  p1: { vol: 0.07, duty: 0.125, attack: 0.002, decay: 0.28, sustain: 0.22, release: 0.2 },
  // The pad swells in under each bar rather than starting.
  p2: { vol: 0.03, duty: 0.5, attack: 0.3, decay: 0.4, sustain: 0.8, release: 0.4 },
  tri: { vol: 0.14, attack: 0.03, decay: 0.3, sustain: 0.75, release: 0.25 },
  drums: 0.08,
  patterns: {
    A: {
      p1: m('F#5*2 A5*2 D6*3 A5 | B5*2 F#5*2 D5*4 | G5*2 B5*2 D6*3 B5 | A5*2 C#6*2 E5*3 .'),
      p2: m('F#4*8 | D4*8 | B3*8 | C#4*8'),
      tri: m('D3*6 A2*2 | B2*6 F#2*2 | G2*6 D3*2 | A2*6 E3*2'),
      noise: ticks(4, BAR),
    },
    B: {
      p1: m('F#5*2 A5*2 D6*2 E6*2 | C#6*3 A5 F#5*4 | G5*2 B5*2 D6*2 B5*2 | A5*6 .*2'),
      p2: m('F#4*8 | A3*8 | B3*8 | C#4*8'),
      tri: m('D3*6 A2*2 | F#2*6 C#3*2 | G2*6 D3*2 | A2*6 E3*2'),
      noise: ticks(4, BAR),
    },
    C: {
      p1: m('B5*3 D6 G5*4 | A5*3 D6 F#5*4 | G5*2 B5*2 E6*3 B5 | C#6*2 A5*2 E5*2 .*2'),
      p2: m('B3*8 | A3*8 | G3*8 | A3*8'),
      tri: m('G2*6 D3*2 | F#2*6 A2*2 | E2*6 B2*2 | A2*6 E3*2'),
      noise: ticks(4, BAR),
    },
    A2: {
      p1: m('F#5 A5 D6*2 F#6*3 D6 | B5*2 D6*2 F#5*4 | G5 B5 D6*2 G6*3 D6 | E6*2 C#6*2 A5*3 .'),
      p2: m('F#4*8 | D4*8 | B3*8 | C#4*8'),
      tri: m('D3*6 A2*2 | B2*6 F#2*2 | G2*6 D3*2 | A2*6 E3*2'),
      noise: ticks(4, BAR),
    },
    D: {
      p1: m('G5*2 E5*2 B5*4 | A5*2 C#6*2 E6*2 C#6*2 | D6*4 A5*2 F#5*2 | D5*6 .*2'),
      p2: m('G4*8 | E4*8 | F#4*8 | F#4*6 .*2'),
      tri: m('E2*6 B2*2 | A2*6 E3*2 | D3*6 A2*2 | D2*6 .*2'),
      noise: ticks(4, BAR),
    },
  },
  order: ['A', 'B', 'C', 'A2', 'B', 'D'],
  loop: 0,
};
