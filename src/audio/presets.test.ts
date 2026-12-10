import { describe, expect, it } from 'vitest';
import {
  clampPitch,
  PITCH_MAX,
  PITCH_MIN,
  presetDuration,
  SFX,
  SFX_IDS,
  SFX_LIMITS,
  voiceLength,
  voicePitch,
  type SfxPreset,
  type SfxVoice,
} from './presets';

const presets = SFX as Record<string, SfxPreset>;

const IDS = [
  'ui_move',
  'ui_confirm',
  'ui_back',
  'page',
  'chime',
  'chime_hi',
  'hm',
  'candle',
  'close_book',
  'shimmer',
  'star',
  'cast',
  'drop',
  'kept',
  'tick',
  'breath_in',
  'breath_out',
];

// The scaffold's menu sounds, before this app retuned them: the loudness ceiling and
// the pitches to stay under.
const SCAFFOLD = {
  ui_move: { freq: 880, vol: 0.2 },
  ui_confirm: { freq: 659, vol: 0.24 },
  ui_back: { freq: 880, vol: 0.2 },
};
const CEILING = SCAFFOLD.ui_confirm.vol;
const HALF = Math.pow(10, -6 / 20);

/** The gain sfx.ts schedules for one voice, `t` seconds after it starts. */
function envelope(v: SfxVoice, t: number): number {
  const len = voiceLength(v);
  if (t < 0 || t >= len) return 0;
  const attack = Math.max(v.attack ?? 0, 0.001);
  const sus = Math.max(v.vol * (v.sustain ?? 0), 0.0001);
  if (t < attack) return (v.vol * t) / attack;
  if (t < attack + v.decay) return v.vol * Math.pow(sus / v.vol, (t - attack) / v.decay);
  const releaseAt = attack + v.decay + (v.hold ?? 0);
  if (t < releaseAt) return sus;
  return (sus * (len - t)) / (len - releaseAt);
}

/** Worst case: every layer and repeat in phase. */
function peak(p: SfxPreset): number {
  let max = 0;
  const end = presetDuration(p);
  for (let t = 0; t <= end; t += 0.0005) {
    let sum = 0;
    for (const v of p) {
      for (let r = 0; r < (v.repeat ?? 1); r++) {
        sum += envelope(v, t - (v.delay ?? 0) - r * (v.repeatRate ?? 0));
      }
    }
    if (sum > max) max = sum;
  }
  return max;
}

/** The highest pitch a voice reaches, in Hz. */
function top(v: SfxVoice): number {
  const arp = Math.max(0, ...(v.arp ?? []));
  const reps = Math.pow(Math.max(v.repeatPitch ?? 1, 1), (v.repeat ?? 1) - 1);
  return Math.max(v.freq, v.freqEnd ?? 0) * Math.pow(2, arp / 12) * reps;
}

const dur = (id: string): number => presetDuration(presets[id]!);
const pk = (id: string): number => peak(presets[id]!);
const tonal = (id: string): SfxVoice[] => presets[id]!.filter((v) => v.wave !== 'noise');

describe('sfx presets', () => {
  it('are exactly the ids in docs/design.md', () => {
    expect([...SFX_IDS].sort()).toEqual([...IDS].sort());
  });

  it('only limit ids that exist', () => {
    for (const id of Object.keys(SFX_LIMITS)) expect(IDS).toContain(id);
  });

  it('have the durations the ticket asks for', () => {
    expect(dur('page')).toBeCloseTo(0.12, 2);
    expect(dur('tick')).toBeCloseTo(0.02, 3);
    expect(dur('shimmer')).toBeGreaterThan(0.8);
    expect(dur('shimmer')).toBeLessThanOrEqual(0.95);
    expect(dur('cast')).toBeCloseTo(2.4, 1);
    expect(dur('breath_in')).toBeCloseTo(4, 1);
    expect(dur('breath_out')).toBeCloseTo(6, 1);
    // Ten in a row.
    expect(dur('drop')).toBeLessThanOrEqual(0.15);
    for (const id of IDS) {
      expect(dur(id), id).toBeGreaterThan(0);
      if (id !== 'cast' && !id.startsWith('breath')) expect(dur(id), id).toBeLessThan(1);
    }
  });

  it('never peak above the scaffold confirm', () => {
    for (const id of IDS) expect(pk(id), id).toBeLessThanOrEqual(CEILING);
  });

  it('keep hm, candle and tick 6 dB under chime', () => {
    const chime = pk('chime');
    for (const id of ['hm', 'candle', 'tick']) expect(pk(id), id).toBeLessThanOrEqual(chime * HALF);
  });

  it('keep the breaths under everything else', () => {
    const others = IDS.filter((id) => !id.startsWith('breath')).map(pk);
    const floor = Math.min(...others);
    expect(pk('breath_in')).toBeLessThan(floor);
    expect(pk('breath_out')).toBeLessThan(floor);
  });

  it('retune the menu sounds lower and softer than the scaffold', () => {
    for (const [id, was] of Object.entries(SCAFFOLD)) {
      expect(pk(id), id).toBeLessThan(was.vol);
      expect(presets[id]![0]!.freq, id).toBeLessThan(was.freq);
    }
  });

  it('use no hard square wave above 1.5 kHz', () => {
    for (const id of IDS)
      for (const v of presets[id]!) if (v.wave === 'square') expect(top(v), id).toBeLessThan(1500);
  });

  it('soften every attack: no instant onsets', () => {
    for (const id of IDS)
      for (const v of presets[id]!) expect(v.attack ?? 0, id).toBeGreaterThanOrEqual(0.001);
    for (const v of presets.hm!) expect(v.attack, 'hm').toBeGreaterThanOrEqual(0.01);
  });

  it('tune the bells and thirds as written', () => {
    const [c1, , c2] = tonal('chime');
    expect(c2!.freq / c1!.freq).toBeCloseTo(3 / 2);
    expect(c1!.decay).toBeCloseTo(0.35);
    expect(['sine', 'triangle']).toContain(c1!.wave);
    const hi = tonal('chime_hi');
    expect(hi).toHaveLength(6);
    expect(hi[0]!.freq / c1!.freq).toBeCloseTo(4 / 3);
    expect(hi[2]!.freq / hi[0]!.freq).toBeCloseTo(3 / 2);
    const [k1, , k2] = tonal('kept');
    expect(k2!.freq / k1!.freq).toBeCloseTo(5 / 4);
    const hm = tonal('hm')[0]!;
    expect(hm.freq).toBeGreaterThan(160);
    expect(hm.freq).toBeLessThan(200);
    // Five struck notes, each with its octave partial.
    const starts = new Set(presets.shimmer!.map((v) => v.delay ?? 0));
    expect(starts.size).toBe(5);
  });

  it('move the breaths a whole tone, up then down, meeting in the middle', () => {
    const inV = presets.breath_in![0]!;
    const outV = presets.breath_out![0]!;
    expect(inV.wave).toBe('sine');
    expect(inV.freqEnd! / inV.freq).toBeCloseTo(9 / 8);
    expect(outV.freqEnd! / outV.freq).toBeCloseTo(8 / 9);
    expect(outV.freq).toBeCloseTo(inV.freqEnd!);
  });

  it('let candle fall and cast rise', () => {
    const candle = presets.candle![0]!;
    expect(candle.wave).toBe('noise');
    expect(candle.freqEnd!).toBeLessThan(candle.freq);
    for (const v of presets.cast!) expect(v.freqEnd!).toBeGreaterThan(v.freq);
  });

  it('never slide to a zero pitch or cutoff (exponential ramps need > 0)', () => {
    for (const id of SFX_IDS) {
      for (const v of presets[id]!) {
        expect(v.freq).toBeGreaterThan(0);
        if (v.freqEnd !== undefined) expect(v.freqEnd).toBeGreaterThan(0);
        if (v.lowpassEnd !== undefined) expect(v.lowpassEnd).toBeGreaterThan(0);
      }
    }
  });
});

describe('presetDuration', () => {
  it('accounts for delay and repeats', () => {
    expect(
      presetDuration([{ wave: 'square', freq: 100, decay: 0.1, release: 0, delay: 0.2, vol: 1 }]),
    ).toBeCloseTo(0.3);
    expect(
      presetDuration([
        { wave: 'noise', freq: 1, decay: 0.1, release: 0, repeat: 3, repeatRate: 0.05, vol: 1 },
      ]),
    ).toBeCloseTo(0.2);
  });
});

describe('pitch', () => {
  const tone: SfxVoice = { wave: 'triangle', freq: 440, decay: 0.1, vol: 0.2, repeatPitch: 2 };
  const noise: SfxVoice = { wave: 'noise', freq: 1, decay: 0.1, vol: 0.2 };

  it('scales tonal voices and leaves noise alone', () => {
    expect(voicePitch(tone, 1.5)).toBe(1.5);
    expect(voicePitch(tone, 1.5, 2)).toBe(6);
    expect(voicePitch(noise, 1.5)).toBe(1);
  });

  it('clamps nonsense to something playable', () => {
    expect(clampPitch(undefined)).toBe(1);
    expect(clampPitch(NaN)).toBe(1);
    expect(clampPitch(-2)).toBe(1);
    expect(clampPitch(0.001)).toBe(PITCH_MIN);
    expect(clampPitch(1000)).toBe(PITCH_MAX);
  });
});
