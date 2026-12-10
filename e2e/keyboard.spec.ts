import { expect, test } from '@playwright/test';
import { collectErrors, playReading, save, scene, waitForScene, world } from './helpers';

// A desktop browser: a mouse, a keyboard, no touch.
test.use({
  viewport: { width: 1280, height: 800 },
  deviceScaleFactor: 1,
  isMobile: false,
  hasTouch: false,
  userAgent:
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
});

test('keyboard: a lesson played with 1-4 and Enter', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('/?mute&save=mid&seed=e2e');
  await waitForScene(page, 'TitleScene');
  // The menus take the keys too: down to THE COURSE, Enter, and Enter on the lesson.
  await expect.poll(() => scene<string>(page, 's.menu.focused?.id ?? ""')).toBe('tonight');
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => scene<string>(page, 's.menu.focused?.id ?? ""')).toBe('course');
  await page.keyboard.press('Enter');
  await waitForScene(page, 'CourseScene');
  await page.keyboard.press('Enter');
  await waitForScene(page, 'GameScene');
  expect((await world(page)).lesson).toBe('u3.2');

  const end = await playReading(page, { keys: true });
  expect(end.right).toBe(end.asked);
  expect(end.asked).toBeGreaterThanOrEqual(10);
  expect((await save(page)).progress.finished).toContain('u3.2');

  // Enter is CONTINUE on the results.
  await page.keyboard.press('Enter');
  await waitForScene(page, 'CourseScene');
  // Escape is BACK.
  await page.keyboard.press('Escape');
  await waitForScene(page, 'TitleScene');
  expect(errors).toEqual([]);
});
