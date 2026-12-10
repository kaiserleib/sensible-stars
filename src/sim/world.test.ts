import { describe, expect, it } from 'vitest';
import { fixtureCheckpoint } from './fixtures';
import { createWorld, DEFAULT_SEED, DEFAULT_TODAY } from './world';

describe('createWorld', () => {
  it('builds an empty, seeded world on the fixture lesson', () => {
    const w = createWorld({ seed: 'abc' });
    expect(w.tick).toBe(0);
    expect(w.run.seed).toBe('abc');
    expect(w.phase).toBe('play');
    expect(w.god).toBe(false);
    expect(w.input.choice).toBeNull();
    expect(w.today).toBe(DEFAULT_TODAY);
    expect(w.lesson.spec.kind).toBe('lesson');
    expect(w.lesson.asked).toBe(0);
    expect(w.run.lives).toBe(0);
    expect(w.card).toEqual({ phase: 'idle', card: null, picked: -1, right: false, t: 0 });
    expect(w.memory).toEqual({});
    expect(w.people.map((p) => p.name)).toEqual(['Juniper', 'Sol']);
    expect(w.sky.phase).toBeGreaterThanOrEqual(0);
    expect(createWorld().run.seed).toBe(DEFAULT_SEED);
  });

  it('a Checkpoint starts with its strikes as lives', () => {
    const w = createWorld({ spec: fixtureCheckpoint(), today: 20000 });
    expect(w.run.lives).toBe(3);
    expect(w.today).toBe(20000);
  });

  it('copies the memory it is given', () => {
    const m = { 'z.element.leo': { s: 3, due: 5, seen: 2, wrong: 0 } };
    const w = createWorld({ memory: m });
    w.memory['z.element.leo']!.s = 4;
    expect(m['z.element.leo'].s).toBe(3);
  });

  it('the same seed gives the same random stream; ids count up from 1', () => {
    const a = createWorld({ seed: 's' });
    const b = createWorld({ seed: 's' });
    expect([a.rng.next(), a.rng.next()]).toEqual([b.rng.next(), b.rng.next()]);
    expect(createWorld({ seed: 't' }).rng.next()).not.toBe(createWorld({ seed: 's' }).rng.next());
    expect([a.nextId(), a.nextId()]).toEqual([1, 2]);
  });

  it('worlds do not share state', () => {
    const a = createWorld();
    const b = createWorld();
    a.run.score = 5;
    a.lesson.asked = 3;
    a.events.on('toast', () => {});
    expect(b.run.score).toBe(0);
    expect(b.lesson.asked).toBe(0);
    expect(a.events).not.toBe(b.events);
  });
});
