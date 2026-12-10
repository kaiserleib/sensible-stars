import { expect, test } from '@playwright/test';
import { collectErrors, glyphPoint, hasItem, scene, tapAt, tapItem, waitForScene } from './helpers';

// My Chart: the large wheel, a glyph tapped by touch, its reading card, CLOSE.
test('my chart: tap a glyph, read its card, close it', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('/?mute&save=mid');
  await tapItem(page, 'chart', 'TitleScene');
  await waitForScene(page, 'ChartScene');
  expect(await scene<string>(page, 's.person.name')).toBe('Juniper');
  expect(await scene<boolean>(page, 's.card.isOpen')).toBe(false);
  expect(await hasItem(page, 'close')).toBe(false);

  await tapAt(page, await glyphPoint(page, 'moon'));
  await expect.poll(() => scene<boolean>(page, 's.card.isOpen')).toBe(true);
  expect(await scene<unknown>(page, 's.sel')).toEqual({ kind: 'body', body: 'moon' });
  // The card slides up with the three parts of a reading on it.
  await expect.poll(() => scene<number>(page, 's.card.shown')).toBe(1);
  const card = await scene<{ height: number }>(page, '({ height: s.card.layout.height })');
  expect(card.height).toBeGreaterThan(60);
  // The wheel dims everything but the Moon.
  expect(await scene<string[]>(page, 's.spec.focus.bodies')).toEqual(['moon']);

  await tapItem(page, 'close', 'ChartScene');
  await expect.poll(() => scene<boolean>(page, 's.card.isOpen')).toBe(false);
  await expect.poll(() => scene<boolean>(page, 's.card.visible')).toBe(false);
  expect(await scene<unknown>(page, 's.sel')).toBeNull();

  // A row does the same as its glyph.
  await tapItem(page, 'row.body.sun', 'ChartScene');
  await expect.poll(() => scene<boolean>(page, 's.card.isOpen')).toBe(true);
  expect(await scene<unknown>(page, 's.sel')).toEqual({ kind: 'body', body: 'sun' });
  await tapItem(page, 'close', 'ChartScene');
  await expect.poll(() => scene<boolean>(page, 's.card.visible')).toBe(false);

  await tapItem(page, 'back', 'ChartScene');
  await waitForScene(page, 'TitleScene');
  expect(errors).toEqual([]);
});
