import { expect, test, type Page } from '@playwright/test';
import {
  answer,
  collectErrors,
  hasItem,
  pausePoint,
  reachQuestion,
  save,
  scene,
  tapAt,
  tapItem,
  tapNext,
  waitForPhase,
  waitForScene,
  world,
} from './helpers';

/** What the browser does when the tab is hidden or shown again. */
async function setVisibility(page: Page, state: 'hidden' | 'visible'): Promise<void> {
  await page.evaluate((state) => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state });
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      get: () => state === 'hidden',
    });
    document.dispatchEvent(new Event('visibilitychange'));
  }, state);
}

async function expectFrozen(page: Page): Promise<void> {
  const tick = (await world(page)).tick;
  await page.waitForTimeout(400);
  expect((await world(page)).tick).toBe(tick);
}

async function expectRunning(page: Page): Promise<void> {
  const tick = (await world(page)).tick;
  await expect.poll(async () => (await world(page)).tick, { timeout: 5000 }).toBeGreaterThan(tick);
}

test('pause and resume, the page hidden, and LEAVE', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('/?mute&save=mid&seed=e2e&lesson=u3.2');
  await waitForScene(page, 'GameScene');
  await reachQuestion(page);
  await answer(page, true);
  await waitForPhase(page, 'feedback');

  // The HUD's pause button: the sim stops where it is.
  await tapAt(page, await pausePoint(page));
  await waitForScene(page, 'PauseOverlay');
  await expectFrozen(page);
  expect((await world(page)).card).toBe('feedback');
  await tapItem(page, 'resume', 'PauseOverlay');
  await waitForScene(page, 'GameScene');
  await expectRunning(page);

  // The reading carries on from the same card.
  await tapNext(page);
  await reachQuestion(page);
  expect((await world(page)).asked).toBe(1);

  // The page goes to the background: the pause menu is up when it comes back.
  await setVisibility(page, 'hidden');
  await expect.poll(() => scene<string>(page, 's.constructor.name')).toBe('PauseOverlay');
  await expectFrozen(page);
  await setVisibility(page, 'visible');
  await waitForScene(page, 'PauseOverlay');
  await expectFrozen(page);
  // Hidden again while already paused: still one pause menu, not two.
  await setVisibility(page, 'hidden');
  await setVisibility(page, 'visible');
  expect(await page.evaluate('window.__scene.depth()')).toBe(2);

  // Settings from the pause menu leaves out the resets.
  await tapItem(page, 'settings', 'PauseOverlay');
  await waitForScene(page, 'SettingsOverlay');
  expect(await hasItem(page, 'delete')).toBe(false);
  expect(await hasItem(page, 'reset')).toBe(false);
  await tapItem(page, 'done', 'SettingsOverlay');
  await waitForScene(page, 'PauseOverlay');
  await tapItem(page, 'resume', 'PauseOverlay');
  await waitForScene(page, 'GameScene');
  await expectRunning(page);
  await answer(page, true);
  await waitForPhase(page, 'feedback');

  // LEAVE asks once; STAY goes back to the menu, LEAVE shows what was kept.
  const before = await save(page);
  await tapAt(page, await pausePoint(page));
  await tapItem(page, 'leave', 'PauseOverlay');
  await tapItem(page, 'stay', 'PauseOverlay');
  await tapItem(page, 'leave', 'PauseOverlay');
  await tapItem(page, 'go', 'PauseOverlay');
  await waitForScene(page, 'ResultsOverlay');
  expect(await scene<string>(page, 's.model.title')).toBe('KEPT SO FAR');
  const after = await save(page);
  // The answers count; the lesson does not.
  expect(after.xp).toBeGreaterThan(before.xp);
  expect(after.progress.finished).not.toContain('u3.2');
  await tapItem(page, 'continue', 'ResultsOverlay');
  await waitForScene(page, 'CourseScene');
  expect(errors).toEqual([]);
});
