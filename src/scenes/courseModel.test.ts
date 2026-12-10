import { describe, expect, it } from 'vitest';
import { chartFromLongitudes } from '../astro';
import { unitLessons } from '../game/quiz';
import type { Progress } from '../meta';
import { fixturePeople } from '../sim/fixtures';
import type { PersonChart } from '../sim/types';
import {
  courseModel,
  courseNodes,
  courseRows,
  findNode,
  lockReason,
  nextUp,
  NO_PEOPLE,
  nodeStatus,
  nodeTitle,
  rowNodes,
  unitProgress,
} from './courseModel';

const FRESH: Progress = { finished: [], passed: [], best: {} };
const [juniper, sol] = fixturePeople() as [PersonChart, PersonChart];
const alone = [juniper];

/** Everything up to and including unit `n` of the main path. */
function through(people: readonly PersonChart[], n: number, extra: string[] = []): Progress {
  const ids = [...unitLessons(people).filter((id) => Number(id[1]) <= n), ...extra];
  return {
    finished: ids.filter((id) => !id.endsWith('.cp')),
    passed: ids.filter((id) => id.endsWith('.cp')),
    best: Object.fromEntries(ids.map((id) => [id, 9])),
  };
}

function everything(people: readonly PersonChart[]): Progress {
  const extra = people.filter((p) => p.id !== 0).flatMap((p) => unitLessons(people, p.id));
  return through(people, 8, extra);
}

const states = (m: ReturnType<typeof courseModel>, unit: number): string[] => {
  const u = m.units[unit - 1]!;
  return [...u.lessons, u.checkpoint].map((n) => n.state);
};

describe('courseModel', () => {
  it('a fresh save: only the first lesson is open', () => {
    const m = courseModel(alone, FRESH);
    expect(m.units).toHaveLength(8);
    expect(states(m, 1)).toEqual(['open', 'locked', 'locked']);
    expect(m.units[0]!.open).toBe(true);
    for (const u of m.units.slice(1)) {
      expect(u.open).toBe(false);
      expect([...u.lessons, u.checkpoint].every((n) => n.state === 'locked')).toBe(true);
    }
    expect(m.units.every((u) => !u.earned)).toBe(true);
    expect(m.stargazing.open).toBe(false);
    expect(nextUp(m)).toBe('u1.1');
  });

  it('lessons open in order, and the Checkpoint after them', () => {
    let m = courseModel(alone, { ...FRESH, finished: ['u1.1'] });
    expect(states(m, 1)).toEqual(['done', 'open', 'locked']);
    expect(nextUp(m)).toBe('u1.2');
    m = courseModel(alone, { ...FRESH, finished: ['u1.1', 'u1.2'] });
    expect(states(m, 1)).toEqual(['done', 'done', 'open']);
    expect(nextUp(m)).toBe('u1.cp');
    // The lessons alone do not open the next unit: the Checkpoint does.
    expect(m.units[1]!.open).toBe(false);
  });

  it('mid-course: a passed Checkpoint earns its constellation and opens the next unit', () => {
    const m = courseModel(alone, through(alone, 2, ['u3.1']));
    expect(m.units[0]!.earned).toBe(true);
    expect(m.units[1]!.earned).toBe(true);
    expect(m.units[1]!.sprite).toBe('con_u2');
    expect(m.units[1]!.constellation).toBe('The Hearth');
    expect(states(m, 3)).toEqual(['done', 'open', 'locked', 'locked', 'locked']);
    expect(m.units[2]!.earned).toBe(false);
    expect(m.units[3]!.open).toBe(false);
    expect(nextUp(m)).toBe('u3.2');
    expect(findNode(m, 'u1.1')?.best).toBe(9);
    expect(unitProgress(m.units[2]!)).toBe('1 of 4 lessons');
  });

  it('everything passed: every constellation, Stargazing open and next up', () => {
    const m = courseModel(alone, everything(alone), 14);
    expect(m.units.every((u) => u.earned)).toBe(true);
    expect(courseNodes(m).every((n) => n.state === 'done')).toBe(true);
    expect(m.stargazing).toEqual({ open: true, best: 14, opener: 'The sky today' });
    expect(nextUp(m)).toBe('stargazing');
  });

  it('a player with no birth time has two lessons in unit 5', () => {
    const noTime: PersonChart = {
      ...juniper,
      chart: chartFromLongitudes(
        {
          sun: 95,
          moon: 275,
          mercury: 100,
          venus: 65,
          mars: 185,
          jupiter: 35,
          saturn: 215,
          uranus: 300,
          neptune: 330,
          pluto: 245,
        },
        { timeKnown: false },
      ),
    };
    const m = courseModel([noTime], FRESH);
    expect(m.units).toHaveLength(8);
    expect(m.units[4]!.lessons.map((l) => l.id)).toEqual(['u5.1', 'u5.2']);
    expect(courseModel(alone, FRESH).units[4]!.lessons).toHaveLength(3);
  });

  it('nobody added: no branches, and a word about where to add one', () => {
    const m = courseModel(alone, FRESH);
    expect(m.branches).toEqual([]);
    const rows = courseRows(m);
    expect(rows.map((r) => r.kind)).toEqual([...Array(8).fill('unit'), 'header', 'note']);
    expect(rows[9]).toEqual({ kind: 'note', text: NO_PEOPLE });
  });

  it('one person: their branch opens once unit 1 is passed, its second unit after its first', () => {
    const two = [juniper, sol];
    let m = courseModel(two, FRESH);
    expect(m.branches).toHaveLength(1);
    const b = m.branches[0]!;
    expect(b.name).toBe('Sol');
    expect(b.units.map((u) => u.title)).toEqual(["Sol's chart", 'The two of you']);
    expect(b.units.map((u) => u.sprite)).toEqual(['con_p1', 'con_p2']);
    expect(b.units[0]!.open).toBe(false);
    expect(lockReason(m, 'p1.1.1')).toBe('Finish Your big three first');

    m = courseModel(two, through(two, 1));
    expect(m.branches[0]!.units[0]!.open).toBe(true);
    expect(findNode(m, 'p1.1.1')?.state).toBe('open');
    expect(m.branches[0]!.units[1]!.open).toBe(false);
    expect(lockReason(m, 'p1.2.1')).toBe("Finish Sol's chart first");
    // The main path comes first.
    expect(nextUp(m)).toBe('u2.1');

    m = courseModel(two, through(two, 1, ['p1.1.1', 'p1.1.2', 'p1.1.cp']));
    expect(m.branches[0]!.units[0]!.earned).toBe(true);
    expect(findNode(m, 'p1.2.1')?.state).toBe('open');
  });

  it('five people: five rows, and the branches follow the main path in nextUp', () => {
    const six = [
      juniper,
      ...[1, 2, 3, 4, 5].map((id) => ({ ...sol, id, slot: id, name: `P${id}` })),
    ];
    const m = courseModel(six, through(six, 8));
    expect(m.branches.map((b) => b.person)).toEqual([1, 2, 3, 4, 5]);
    const rows = courseRows(m);
    expect(rows.filter((r) => r.kind === 'branch')).toHaveLength(5);
    expect(rows[rows.length - 1]).toEqual({ kind: 'stargazing' });
    expect(nextUp(m)).toBe('p1.1.1');
    expect(rowNodes(rows.find((r) => r.kind === 'branch')!)).toEqual([
      'p1.1.1',
      'p1.1.2',
      'p1.1.cp',
      'p1.2.1',
      'p1.2.2',
      'p1.2.cp',
    ]);
    expect(nextUp(courseModel(six, everything(six)))).toBe('stargazing');
  });

  it('says what a reading is and what opens a locked one', () => {
    const m = courseModel(alone, { ...FRESH, finished: ['u1.1'], best: { 'u1.1': 8 } });
    expect(nodeTitle(m, 'u1.2')).toBe('Your big three: Lesson 2');
    expect(nodeTitle(m, 'u2.cp')).toBe('Fire, earth, air, water: Checkpoint');
    expect(nodeTitle(m, 'stargazing')).toBe('Stargazing');
    expect(lockReason(m, 'u1.2')).toBe('');
    expect(lockReason(m, 'u1.cp')).toBe("Finish this unit's lessons first");
    expect(lockReason(m, 'u2.1')).toBe('Finish Your big three first');
    expect(lockReason(m, 'u3.2')).toBe('Finish Fire, earth, air, water first');
    expect(lockReason(m, 'stargazing')).toBe('Finish The sky today first');
    expect(nodeStatus(m, 'u1.1', 10)).toBe('Done. Best: 8 of 10');
    expect(nodeStatus(m, 'u1.2', 10)).toBe('Ready when you are');
    expect(nodeStatus(m, 'u2.1', 10)).toBe('Finish Your big three first');
    const two = courseModel(alone, { ...FRESH, finished: ['u3.1'] });
    expect(lockReason(two, 'u3.1')).toBe('');
  });

  it('no player: nothing is next', () => {
    expect(nextUp(courseModel([], FRESH))).toBeNull();
  });
});
