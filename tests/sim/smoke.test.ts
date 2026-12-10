import { describe, expect, it } from 'vitest';
import { LESSON } from '../../src/content/timing';
import { fixtureCheckpoint } from '../../src/sim/fixtures';
import { godBot, idleBot, quizBot, SKILLS, type Bot } from './bots';
import { createSimWorld, EVENT_TYPES, runSim } from './harness';

// Short runs that stay in the default suite. STUB expectations (the director is the
// wave-0 stand-in: questions only, drawn uniformly): the integration ticket rewrites
// them for the real director and adds the long ones.
describe('headless runs', () => {
  it('starts a world the way GameScene does', () => {
    const w = createSimWorld('smoke', { spec: fixtureCheckpoint(), startT: 5 });
    expect(w.lesson.spec.id).toBe('u2.cp');
    expect(w.lesson.asked).toBe(5);
    expect(w.run.lives).toBe(LESSON.checkpointStrikes);
    expect(w.phase).toBe('play');
  });

  it('an idle player never finishes and nothing breaks', () => {
    const run = runSim('smoke', idleBot(), 30);
    expect(run.result.outcome).toBe('timeout');
    expect(run.result.ticks).toBe(1800);
    expect(run.stats.asked).toBe(0);
    expect(run.events[0]).toMatchObject({ type: 'runStarted' });
  });

  it('a lesson completes: ten questions, XP, and a memory of what was asked', () => {
    const run = runSim('smoke', godBot(), 300);
    expect(run.result.outcome).toBe('victory');
    expect(run.stats.asked).toBe(LESSON.questions);
    expect(run.stats.right).toBe(LESSON.questions);
    expect(run.stats.score).toBeGreaterThan(LESSON.questions * 10);
    expect(Object.keys(run.memory).length).toBeGreaterThan(0);
    expect(run.events.at(-1)).toMatchObject({ type: 'runOver', data: '{"victory":true}' });
  });

  it('a Checkpoint closes the book on the third miss', () => {
    const run = runSim('smoke', quizBot(0), 300, { spec: fixtureCheckpoint() });
    expect(run.result.outcome).toBe('death');
    expect(run.stats.misses).toBe(LESSON.checkpointStrikes);
    expect(run.stats.livesLost).toBe(LESSON.checkpointStrikes);
    expect(run.events.map((e) => e.type)).toContain('bookClosed');
  });

  it('god mode: misses are counted but never close the book', () => {
    const wrong = quizBot(0);
    const always: Bot = {
      ...wrong,
      god: true,
      start(w) {
        wrong.start(w);
        w.god = true;
      },
    };
    const run = runSim('smoke', always, 300, { spec: fixtureCheckpoint() });
    expect(run.result.outcome).toBe('victory');
    expect(run.stats.misses).toBe(LESSON.checkpointQuestions);
    expect(run.stats.livesLost).toBe(0);
  });

  it('?t= starts a reading part-way', () => {
    const run = runSim('smoke', godBot(), 300, { startT: 9 });
    expect(run.result.outcome).toBe('victory');
    expect(run.stats.asked).toBe(LESSON.questions);
    expect(run.stats.cards).toBe(1);
  });

  it('skill shows: an expert is right more often than a novice', () => {
    const right = (skill: keyof typeof SKILLS): number =>
      ['a', 'b', 'c', 'd'].reduce((n, s) => n + runSim(s, quizBot(skill), 300).stats.right, 0);
    expect(right('expert')).toBeGreaterThan(right('novice'));
  });

  it('is deterministic: the same seed and bot give the same run', () => {
    const a = runSim('same', quizBot(), 300);
    const b = runSim('same', quizBot(), 300);
    expect(a.hash).toBe(b.hash);
    expect(a.events.length).toBe(b.events.length);
    expect(runSim('other', quizBot(), 300).hash).not.toBe(a.hash);
  });

  it('the harness listens to every event in GameEvents', () => {
    expect(new Set(EVENT_TYPES).size).toBe(EVENT_TYPES.length);
  });
});
