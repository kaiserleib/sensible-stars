import { expect, test } from '@playwright/test';
import {
  collectErrors,
  hasItem,
  playReading,
  save,
  scene,
  tapItem,
  waitForScene,
  world,
} from './helpers';

const CP = 'u3.cp';

// A Checkpoint the `mid` save has not passed: three misses close the book, and reading it
// again with every answer right earns the unit's constellation.
test('a Checkpoint: failed on the third miss, then passed', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto(`/?mute&save=mid&seed=e2e&lesson=${CP}`);
  await waitForScene(page, 'GameScene');
  expect((await world(page)).lives).toBe(3);

  const closed = await playReading(page, { wrong: 3 });
  expect(closed.misses).toBe(3);
  expect(closed.asked).toBe(3);
  expect(closed.lives).toBe(0);
  expect(await scene<string>(page, 's.model.title')).toBe('BOOK CLOSED');
  expect(await scene<unknown>(page, 's.model.constellation')).toBeNull();
  expect(await hasItem(page, 'again')).toBe(true);
  expect((await save(page)).progress.passed).not.toContain(CP);

  await tapItem(page, 'again', 'ResultsOverlay');
  await waitForScene(page, 'GameScene');
  // A fresh reading, not the closed one carried on.
  await expect.poll(async () => (await world(page)).asked).toBe(0);
  expect((await world(page)).lives).toBe(3);

  const passed = await playReading(page);
  expect(passed.misses).toBe(0);
  expect(passed.right).toBe(passed.asked);
  expect(await scene<string>(page, 's.model.title')).toBe('PASSED');
  expect(await scene<unknown>(page, 's.model.constellation')).not.toBeNull();
  expect(await hasItem(page, 'again')).toBe(false);
  expect((await save(page)).progress.passed).toContain(CP);

  await tapItem(page, 'continue', 'ResultsOverlay');
  await waitForScene(page, 'CourseScene');
  expect(await scene<boolean>(page, 's.model.units[2].earned')).toBe(true);
  expect(errors).toEqual([]);
});
