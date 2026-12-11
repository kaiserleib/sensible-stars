import { describe, expect, it } from 'vitest';
import { parseFlags } from './flags';

describe('parseFlags', () => {
  it('reads every flag in a dev build', () => {
    const f = parseFlags(
      '?debug&god&sandbox&seed=abc&t=90&h=480&save=all&mute&lesson=u3.cp&scene=pair&day=20801',
      true,
    );
    expect(f).toEqual({
      debug: true,
      perf: true,
      god: true,
      sandbox: true,
      seed: 'abc',
      t: 90,
      lesson: 'u3.cp',
      scene: 'pair',
      day: 20801,
      h: 480,
      save: 'all',
      mute: true,
    });
  });

  it('defaults to everything off', () => {
    const f = parseFlags('', true);
    expect(f.debug || f.perf || f.god || f.sandbox || f.mute).toBe(false);
    expect([f.seed, f.t, f.h, f.save]).toEqual([null, null, null, null]);
    expect([f.lesson, f.scene, f.day]).toEqual([null, null, null]);
  });

  it('?scene=firstrun is a screen', () => {
    expect(parseFlags('?scene=firstrun&step=add', true).scene).toBe('firstrun');
    expect(parseFlags('?scene=firstrun', false).scene).toBeNull();
  });

  it('?perf measures without the overlay', () => {
    const f = parseFlags('?perf', true);
    expect(f.perf).toBe(true);
    expect(f.debug).toBe(false);
  });

  it('ignores cheats in production but keeps the seed', () => {
    const f = parseFlags(
      '?debug&god&sandbox&seed=abc&t=90&save=all&mute&perf&lesson=u1.1&scene=chart&day=3',
      false,
    );
    expect(f).toEqual({
      debug: false,
      perf: false,
      god: false,
      sandbox: false,
      seed: 'abc',
      t: null,
      lesson: null,
      scene: null,
      day: null,
      h: null,
      save: null,
      mute: false,
    });
  });

  it('rejects malformed numbers and unknown save presets', () => {
    const f = parseFlags('?t=soon&h=&save=everything', true);
    expect([f.t, f.h, f.save]).toEqual([null, null, null]);
  });

  it('reads the reading, the screen and the day', () => {
    const f = parseFlags('?lesson=p1.2.cp&scene=form&day=20800.7', true);
    expect(parseFlags('?scene=journal', true).scene).toBe('journal');
    expect(parseFlags('?scene=page', true).scene).toBe('page');
    expect([f.lesson, f.scene, f.day]).toEqual(['p1.2.cp', 'form', 20800]);
    const g = parseFlags('?lesson=&scene=nowhere&day=soon', true);
    expect([g.lesson, g.scene, g.day]).toEqual([null, null, null]);
  });

  it('is frozen', () => {
    expect(Object.isFrozen(parseFlags('', true))).toBe(true);
  });
});
