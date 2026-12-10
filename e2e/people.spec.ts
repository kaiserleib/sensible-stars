import { expect, test } from '@playwright/test';
import {
  collectErrors,
  fillBirthForm,
  hasItem,
  itemIds,
  save,
  scene,
  tapItem,
  tapUntil,
  waitForScene,
} from './helpers';

// Someone new, added through the form by touch, their chart cast, then the two charts
// side by side and one of the links between them.
test('people and the pair: add a person, open the two of you, tap an aspect', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('/?mute&save=mid');
  await tapItem(page, 'people', 'TitleScene');
  await waitForScene(page, 'PeopleScene');
  // Juniper and Sol are in the `mid` save.
  expect(await itemIds(page)).toEqual(['add', 'back', 'person.0', 'person.1']);

  await tapItem(page, 'add', 'PeopleScene');
  // 14 November 1993, 9:20 AM, in Galway; a partner.
  await fillBirthForm(page, {
    name: 'Robin',
    city: 'Galway',
    kind: 0,
    day: 13,
    month: -2,
    year: 3,
    hour: -3,
    minute: 20,
    ampm: 'am',
  });

  // The short cast for anyone but the player: the wheel, then CONTINUE.
  await waitForScene(page, 'CastScene');
  const robin = (await save(page)).people.find((p) => p.name === 'Robin');
  expect(robin).toMatchObject({ id: 2, kind: 'partner' });
  expect(robin?.birth).toMatchObject({ year: 1993, month: 11, day: 14, minute: 9 * 60 + 20 });
  await tapUntil(page, 'next', () => hasItem(page, 'continue'));
  await tapItem(page, 'continue', 'CastScene');
  await waitForScene(page, 'PeopleScene');
  await expect.poll(() => hasItem(page, 'person.2')).toBe(true);

  await tapItem(page, 'person.2', 'PeopleScene');
  await tapItem(page, 'pair', 'PeopleScene');
  await waitForScene(page, 'PairScene');
  expect(await scene<string>(page, 's.other.name')).toBe('Robin');
  const rows = (await itemIds(page)).filter((id) => id.startsWith('row.aspect.'));
  expect(rows.length).toBeGreaterThan(0);
  expect(await scene<number>(page, 's.sel')).toBe(-1);

  // An aspect's row: the wheel draws that line and the card comes up.
  const first = await scene<string>(page, '`row.${s.rowId(0)}`');
  await tapItem(page, first, 'PairScene');
  await expect.poll(() => scene<number>(page, 's.sel')).toBe(0);
  await expect.poll(() => scene<boolean>(page, 's.card.isOpen')).toBe(true);
  await expect.poll(() => scene<number>(page, 's.card.shown')).toBe(1);
  await tapItem(page, 'close', 'PairScene');
  await expect.poll(() => scene<boolean>(page, 's.card.visible')).toBe(false);

  await tapItem(page, 'back', 'PairScene');
  await waitForScene(page, 'PeopleScene');
  expect(errors).toEqual([]);
});
