import { expect, test } from '@playwright/test';
import { collectErrors, playReading, save, scene, tapItem, waitForScene, world } from './helpers';

/** The lesson the `mid` save is up to, and the one after it. */
const NEXT = 'u3.2';
const AFTER = 'u3.3';

const nodeState = (id: string): string =>
  `s.model.units.flatMap((u) => [...u.lessons, u.checkpoint]).find((n) => n.id === '${id}').state`;

// A whole lesson by touch, every answer read from `world.card`.
test('a lesson: from the course, every question right, results, done', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('/?mute&save=mid&seed=e2e');
  await tapItem(page, 'course', 'TitleScene');
  await waitForScene(page, 'CourseScene');
  expect(await scene<string>(page, 's.sel')).toBe(NEXT);
  expect(await scene<string>(page, nodeState(NEXT))).toBe('open');
  const before = await save(page);
  expect(before.progress.finished).not.toContain(NEXT);

  await tapItem(page, 'start', 'CourseScene');
  await waitForScene(page, 'GameScene');
  expect((await world(page)).lesson).toBe(NEXT);

  const end = await playReading(page);
  expect(end.phase).toBe('over');
  expect(end.asked).toBeGreaterThanOrEqual(10);
  expect(end.right).toBe(end.asked);
  expect(end.misses).toBe(0);
  // A first pass shows teach cards as well as questions.
  expect(end.cards).toBeGreaterThan(end.asked);

  // Saved the moment it ended, before CONTINUE.
  const after = await save(page);
  expect(after.progress.finished).toContain(NEXT);
  expect(after.progress.best[NEXT]).toBe(end.right);
  expect(after.xp).toBeGreaterThan(before.xp);

  await tapItem(page, 'continue', 'ResultsOverlay');
  await waitForScene(page, 'CourseScene');
  expect(await scene<string>(page, nodeState(NEXT))).toBe('done');
  expect(await scene<string>(page, 's.sel')).toBe(AFTER);
  expect(errors).toEqual([]);
});
