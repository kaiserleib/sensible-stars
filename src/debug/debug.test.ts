import { describe, expect, it } from 'vitest';
import { DebugOverlay } from './overlay';

describe('DebugOverlay', () => {
  it('reports a window and the running total', () => {
    const o = new DebugOverlay();
    let now = 0;
    // 100 frames at 60 Hz, one 2 ms tick and a 3 ms render each; one catch-up frame of 3 ticks.
    for (let i = 0; i < 100; i++) {
      o.recordTick(2);
      if (i === 10) {
        o.recordTick(30);
        o.recordTick(30);
      }
      o.recordFrame(3, now);
      now += 1000 / 60;
    }
    const s = o.stats();
    expect(s.fps).toBeGreaterThan(59);
    expect(s.fps).toBeLessThan(62);
    expect(s.simMax).toBe(30);
    expect(s.render).toBeCloseTo(3);
    expect(s.frameMax).toBe(65);
    expect(s.run.frames).toBe(100);
    expect(s.run.ticks).toBe(102);
    expect(s.run.slowFrames).toBe(1);
    expect(s.run.frame).toBeCloseTo((100 * 5 + 60) / 100);
    o.reset();
    expect(o.stats().run.frames).toBe(0);
  });

  it('keeps the median and the 95th percentile of ticks, renders and frames', () => {
    const o = new DebugOverlay();
    expect(o.stats().run.frameP95).toBe(0);
    // 100 frames: ticks of 1 ms with ten of 9 ms, renders of 2 ms with two of 20 ms.
    for (let i = 0; i < 100; i++) {
      o.recordTick(i % 10 === 0 ? 9 : 1);
      o.recordFrame(i === 40 || i === 41 ? 20 : 2, i * 16);
    }
    const run = o.stats().run;
    expect(run.simP50).toBe(1);
    expect(run.simP95).toBe(9);
    expect(run.renderP50).toBe(2);
    // Two slow renders in a hundred are past the 95th percentile.
    expect(run.renderP95).toBe(2);
    expect(run.frameP50).toBe(3);
    expect(run.frameP95).toBe(11);
    o.reset();
    expect(o.stats().run.simP95).toBe(0);
  });

  it('keeps only the latest samples once the ring is full', () => {
    const o = new DebugOverlay();
    for (let i = 0; i < 5000; i++) o.recordTick(50);
    for (let i = 0; i < 4096; i++) o.recordTick(1);
    expect(o.stats().run.simP95).toBe(1);
  });
});
