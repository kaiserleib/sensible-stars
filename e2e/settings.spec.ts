import { expect, test } from '@playwright/test';
import { collectErrors, reload, save, scene, storedPlayer, tapItem, waitForScene } from './helpers';

const LINE_988 =
  'If you are in danger or thinking of harming yourself, call your local emergency number. In the US, call or text 988.';

// On the real store (this context's own localStorage): what Settings changes must still
// be there after the page is opened again, and DELETE EVERYTHING must leave nothing.
test('settings persist across a reload, About carries the 988 line, DELETE EVERYTHING starts over', async ({
  page,
}) => {
  const errors = collectErrors(page);
  await storedPlayer(page);
  const before = (await save(page)).settings;

  await tapItem(page, 'settings', 'TitleScene');
  await waitForScene(page, 'SettingsOverlay');
  await tapItem(page, 'haptics', 'SettingsOverlay');
  await tapItem(page, 'clock24', 'SettingsOverlay');
  await expect
    .poll(async () => (await save(page)).settings)
    .toMatchObject({ haptics: !before.haptics, clock24: !before.clock24 });
  await tapItem(page, 'done', 'SettingsOverlay');
  await waitForScene(page, 'TitleScene');

  await reload(page);
  await waitForScene(page, 'TitleScene');
  const kept = await save(page);
  expect(kept.settings).toEqual({
    ...before,
    haptics: !before.haptics,
    clock24: !before.clock24,
  });
  expect(kept.people.map((p) => p.name)).toEqual(['Juniper']);

  // About: the line is in the text, word for word, and scrolling brings it on screen.
  await tapItem(page, 'about', 'TitleScene');
  await waitForScene(page, 'AboutScene');
  const text = await scene<string>(page, `s.rows.map((r) => r.text ?? '').join(' ')`);
  expect(text.replace(/\s+/g, ' ')).toContain(LINE_988);
  const row = await scene<number>(page, `s.rows.findIndex((r) => (r.text ?? '').includes('988'))`);
  expect(row).toBeGreaterThanOrEqual(0);
  const inView = (): Promise<boolean> =>
    scene(page, `${row} >= s.scroll.first && ${row} <= s.scroll.last`);
  const size = page.viewportSize() ?? { width: 390, height: 844 };
  await page.mouse.move(size.width / 2, size.height / 2);
  for (let i = 0; i < 40 && !(await inView()); i++) {
    await page.mouse.wheel(0, 60);
    await page.waitForTimeout(80);
  }
  expect(await inView()).toBe(true);
  await tapItem(page, 'back', 'AboutScene');
  await waitForScene(page, 'TitleScene');

  // DELETE EVERYTHING asks twice; KEEP at the second question changes nothing.
  await tapItem(page, 'settings', 'TitleScene');
  await tapItem(page, 'delete', 'SettingsOverlay');
  await tapItem(page, 'go', 'SettingsOverlay');
  await tapItem(page, 'keep', 'SettingsOverlay');
  await expect.poll(() => scene<unknown>(page, 's.asking')).toBeNull();
  expect((await save(page)).people).toHaveLength(1);

  await tapItem(page, 'delete', 'SettingsOverlay');
  await tapItem(page, 'go', 'SettingsOverlay');
  await expect.poll(() => scene<number>(page, 's.asking?.step ?? -1')).toBe(1);
  await tapItem(page, 'go', 'SettingsOverlay');
  await waitForScene(page, 'OnboardingScene');
  const wiped = await save(page);
  expect(wiped.people).toEqual([]);
  expect(wiped.seen).toEqual({});
  expect(wiped.xp).toBe(0);

  // And it is gone from storage too: a reload is a first launch.
  await reload(page);
  await waitForScene(page, 'OnboardingScene');
  expect((await save(page)).people).toEqual([]);
  expect(errors).toEqual([]);
});
