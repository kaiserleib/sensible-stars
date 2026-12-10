/**
 * sfxr-style voice parameters. A preset layers one or more voices; punchy
 * hits pair a pitched transient with a noise body.
 */
export interface SfxVoice {
  wave: 'square' | 'saw' | 'triangle' | 'sine' | 'noise';
  /** Start pitch in Hz. For noise: playback rate, 1 = full-band white noise. */
  freq: number;
  /** Pitch at the end of `slide` seconds (exponential). */
  freqEnd?: number;
  /** Defaults to the whole envelope. */
  slide?: number;
  /** Square only. */
  duty?: 0.125 | 0.25 | 0.5;
  attack?: number;
  decay: number;
  /** Fraction of `vol` held for `hold` seconds after the decay. */
  sustain?: number;
  hold?: number;
  release?: number;
  vol: number;
  /** Vibrato as a fraction of the pitch, e.g. 0.05. */
  vibrato?: number;
  vibratoRate?: number;
  /** Low-pass cutoff, optionally swept to `lowpassEnd` over the envelope. */
  lowpass?: number;
  lowpassEnd?: number;
  highpass?: number;
  /** Semitone offsets applied every `arpRate` seconds, like sfxr's "change". */
  arp?: number[];
  arpRate?: number;
  /** Re-triggers the whole voice this many times in total. */
  repeat?: number;
  repeatRate?: number;
  /** Per-repeat pitch multiplier, for rising or falling repeats. */
  repeatPitch?: number;
  /** Seconds after the preset starts. */
  delay?: number;
}

export type SfxPreset = readonly SfxVoice[];

export function voiceLength(v: SfxVoice): number {
  return (v.attack ?? 0) + v.decay + (v.hold ?? 0) + (v.release ?? 0.01);
}

/** Seconds from start until the last layer and repeat has finished. */
export function presetDuration(p: SfxPreset): number {
  let end = 0;
  for (const v of p) {
    const reps = v.repeat ?? 1;
    const t = (v.delay ?? 0) + (reps - 1) * (v.repeatRate ?? 0) + voiceLength(v);
    if (t > end) end = t;
  }
  return end;
}

export const PITCH_MIN = 0.25;
export const PITCH_MAX = 8;

/** Sanitises an `sfx` event's pitch: missing or nonsense plays as written. */
export function clampPitch(pitch: number | undefined): number {
  if (pitch === undefined || !(pitch > 0) || !Number.isFinite(pitch)) return 1;
  return pitch < PITCH_MIN ? PITCH_MIN : pitch > PITCH_MAX ? PITCH_MAX : pitch;
}

/**
 * Frequency multiplier for one voice on its `rep`-th repeat. Noise layers
 * ignore the event pitch so a pitched-up pluck keeps the same click.
 */
export function voicePitch(v: SfxVoice, pitch: number, rep = 0): number {
  const base = v.repeatPitch === undefined || rep === 0 ? 1 : Math.pow(v.repeatPitch, rep);
  return v.wave === 'noise' ? base : base * pitch;
}

// Nothing in this app is allowed to startle: sines and triangles only, a few ms of
// attack on everything, and no layer louder than the scaffold's old confirm (0.24).
// `chime` is the reference level; `hm`, `candle` and `tick` sit 6 dB or more under it,
// and the breaths sit under everything.

const FIFTH = 3 / 2;
const FOURTH = 4 / 3;
const MAJOR_THIRD = 5 / 4;
const WHOLE_TONE = 9 / 8;

/** One struck glass-bell note: a sine with a faint octave that dies first. */
function bell(freq: number, vol: number, delay = 0, decay = 0.35): SfxVoice[] {
  return [
    { wave: 'sine', freq, attack: 0.004, decay, vol, delay },
    { wave: 'sine', freq: freq * 2, attack: 0.004, decay: decay * 0.35, vol: vol * 0.15, delay },
  ];
}

const CHIME_ROOT = 783.99; // G5
const CHIME_GAP = 0.09;
// C6 D6 E6 G6 A6
const PENTATONIC = [0, 2, 4, 7, 9];
const SHIMMER_GAP = 0.14;
const BREATH_LOW = 293.66; // D4: low enough to be calm, high enough for a phone speaker

export const SFX = {
  // --- Menus (used by src/ui). Lower and softer than the scaffold's. ---
  ui_move: [{ wave: 'triangle', freq: 587, attack: 0.004, decay: 0.04, vol: 0.1, lowpass: 2400 }],
  ui_confirm: [
    {
      wave: 'triangle',
      freq: 440,
      attack: 0.004,
      decay: 0.05,
      sustain: 0.6,
      hold: 0.06,
      release: 0.08,
      vol: 0.14,
      arp: [0, 5],
      arpRate: 0.05,
      lowpass: 2600,
    },
    { wave: 'sine', freq: 880, attack: 0.004, decay: 0.09, vol: 0.03, delay: 0.05 },
  ],
  ui_back: [
    {
      wave: 'triangle',
      freq: 587,
      attack: 0.004,
      decay: 0.05,
      sustain: 0.5,
      hold: 0.04,
      release: 0.07,
      vol: 0.11,
      arp: [0, -5],
      arpRate: 0.05,
      lowpass: 2200,
    },
  ],
  // A stepper's detent, 20 ms: a dry click with a little body under it.
  tick: [
    {
      wave: 'noise',
      freq: 1,
      attack: 0.001,
      decay: 0.012,
      release: 0.007,
      vol: 0.04,
      highpass: 1800,
      lowpass: 6000,
    },
    { wave: 'triangle', freq: 1100, attack: 0.001, decay: 0.012, release: 0.007, vol: 0.04 },
  ],

  // --- A reading. ---
  // A card arrives: paper, not a whoosh.
  page: [
    {
      wave: 'noise',
      freq: 0.8,
      freqEnd: 1.2,
      attack: 0.02,
      decay: 0.09,
      vol: 0.1,
      highpass: 900,
      lowpass: 5000,
      lowpassEnd: 1800,
    },
  ],
  // Right: a rising fifth on a glass bell.
  chime: [...bell(CHIME_ROOT, 0.17), ...bell(CHIME_ROOT * FIFTH, 0.17, CHIME_GAP)],
  // Right, on a run: the same a fourth up, and the octave on top.
  chime_hi: [
    ...bell(CHIME_ROOT * FOURTH, 0.16),
    ...bell(CHIME_ROOT * FOURTH * FIFTH, 0.16, CHIME_GAP),
    ...bell(CHIME_ROOT * FOURTH * 2, 0.15, CHIME_GAP * 2),
  ],
  // Wrong: a soft wooden knock. The slow attack is what removes the click, and it is
  // quieter than `chime` on purpose: a miss is information, not a telling-off.
  hm: [
    {
      wave: 'triangle',
      freq: 186,
      freqEnd: 172,
      attack: 0.012,
      decay: 0.14,
      release: 0.03,
      vol: 0.055,
      lowpass: 900,
    },
    { wave: 'sine', freq: 360, freqEnd: 344, attack: 0.012, decay: 0.07, vol: 0.025 },
  ],
  // A Checkpoint miss: a small puff, falling.
  candle: [
    {
      wave: 'noise',
      freq: 0.9,
      freqEnd: 0.25,
      attack: 0.03,
      decay: 0.3,
      vol: 0.08,
      highpass: 200,
      lowpass: 2400,
      lowpassEnd: 500,
    },
  ],
  // The third miss: the cover coming down, with the room after it.
  close_book: [
    { wave: 'sine', freq: 110, freqEnd: 62, attack: 0.006, decay: 0.16, vol: 0.15 },
    {
      wave: 'noise',
      freq: 0.35,
      attack: 0.005,
      decay: 0.07,
      vol: 0.06,
      lowpass: 500,
      lowpassEnd: 180,
    },
    { wave: 'sine', freq: 82, attack: 0.02, decay: 0.3, release: 0.05, vol: 0.05, delay: 0.03 },
  ],
  // The check-in: a warm major third, F4 to A4.
  kept: [
    { wave: 'sine', freq: 349.23, attack: 0.008, decay: 0.4, vol: 0.13 },
    { wave: 'triangle', freq: 349.23, attack: 0.008, decay: 0.25, vol: 0.04, lowpass: 1400 },
    { wave: 'sine', freq: 349.23 * MAJOR_THIRD, attack: 0.008, decay: 0.4, vol: 0.13, delay: 0.14 },
    {
      wave: 'triangle',
      freq: 349.23 * MAJOR_THIRD,
      attack: 0.008,
      decay: 0.25,
      vol: 0.04,
      lowpass: 1400,
      delay: 0.14,
    },
  ],

  // --- The sky. ---
  // A constellation: five bells up a major pentatonic, each struck (an arp would
  // slur them), the last a little brighter.
  shimmer: PENTATONIC.flatMap((semis, i) =>
    bell(1046.5 * Math.pow(2, semis / 12), i === 4 ? 0.13 : 0.11, i * SHIMMER_GAP, 0.32),
  ),
  // A glyph brightens.
  star: [
    { wave: 'sine', freq: 2093, attack: 0.003, decay: 0.18, vol: 0.07 },
    { wave: 'sine', freq: 4186, attack: 0.003, decay: 0.06, vol: 0.012 },
  ],
  // The wheel spinning up: an octave's slow rise for the drops to land on.
  cast: [
    {
      wave: 'sine',
      freq: 196,
      freqEnd: 392,
      attack: 0.8,
      decay: 0.2,
      sustain: 0.85,
      hold: 0.8,
      release: 0.6,
      vol: 0.07,
    },
    {
      wave: 'triangle',
      freq: 294,
      freqEnd: 588,
      attack: 1.1,
      decay: 0.2,
      sustain: 0.8,
      hold: 0.5,
      release: 0.6,
      vol: 0.02,
      lowpass: 1800,
      vibrato: 0.004,
      vibratoRate: 4,
    },
  ],
  // A planet lands. Ten in a row at rising pitch, so it is over in an eighth of a second.
  drop: [
    {
      wave: 'triangle',
      freq: 523.25,
      attack: 0.003,
      decay: 0.11,
      vol: 0.12,
      lowpass: 2600,
      lowpassEnd: 900,
    },
    { wave: 'sine', freq: 1046.5, attack: 0.003, decay: 0.05, vol: 0.03 },
  ],

  // --- The journal's breathing: six rounds, so barely there. The in-breath ends on
  // the note the out-breath starts from.
  breath_in: [
    {
      wave: 'sine',
      freq: BREATH_LOW,
      freqEnd: BREATH_LOW * WHOLE_TONE,
      attack: 2.4,
      decay: 0.4,
      sustain: 0.7,
      release: 1.2,
      vol: 0.03,
    },
    {
      wave: 'sine',
      freq: BREATH_LOW * 2,
      freqEnd: BREATH_LOW * 2 * WHOLE_TONE,
      attack: 2.4,
      decay: 0.4,
      sustain: 0.7,
      release: 1.2,
      vol: 0.006,
    },
  ],
  breath_out: [
    {
      wave: 'sine',
      freq: BREATH_LOW * WHOLE_TONE,
      freqEnd: BREATH_LOW,
      attack: 1.2,
      decay: 1.5,
      sustain: 0.6,
      hold: 0.3,
      release: 3,
      vol: 0.03,
    },
    {
      wave: 'sine',
      freq: BREATH_LOW * 2 * WHOLE_TONE,
      freqEnd: BREATH_LOW * 2,
      attack: 1.2,
      decay: 1.5,
      sustain: 0.6,
      hold: 0.3,
      release: 3,
      vol: 0.006,
    },
  ],
} satisfies Record<string, SfxPreset>;

export type SfxId = keyof typeof SFX;

/** Per-id voice limits tighter than the limiter's defaults (3 voices, 30 ms apart). */
export const SFX_LIMITS: Partial<Record<SfxId, { perId: number; minGap: number }>> = {
  // A swell that overlapped itself would beat; one at a time.
  breath_in: { perId: 1, minGap: 0.5 },
  breath_out: { perId: 1, minGap: 0.5 },
  cast: { perId: 1, minGap: 0.5 },
};
export const SFX_IDS = Object.keys(SFX) as SfxId[];
