import '../../src/art';
import type { Place } from '../../src/astro/types';
import { CanvasRenderer } from '../../src/gfx/canvasRenderer';
import { createDefaultSave, useMemorySave, type SaveData } from '../../src/meta';
import { BirthFormScene } from '../../src/scenes/BirthFormScene';
import { PeopleScene } from '../../src/scenes/PeopleScene';
import type { BirthFormData } from '../../src/scenes/flow';
import { MAX_PEOPLE, type Person } from '../../src/sim/types';
import type { MenuScene } from '../../src/ui';
import { el, pixelCanvas, registerGallerySection } from '../galleryRegistry';

const HELENA: Place = {
  name: 'Helena, MT',
  lat: 46.59,
  lon: -112.04,
  tz: 'America/Denver',
  offsetMin: 0,
};
const BY_HAND: Place = { name: '-33.90, 151.20', lat: -33.9, lon: 151.2, tz: null, offsetMin: 600 };

const CAST: readonly Person[] = [
  {
    id: 0,
    name: 'Juniper',
    kind: 'friend',
    birth: { year: 1990, month: 7, day: 2, minute: 845, place: HELENA },
  },
  {
    id: 1,
    name: 'Sol',
    kind: 'partner',
    birth: { year: 1988, month: 11, day: 7, minute: 380, place: HELENA },
  },
  {
    id: 2,
    name: "Mum O'Neil",
    kind: 'family',
    birth: { year: 1961, month: 2, day: 28, minute: null, place: BY_HAND },
  },
  {
    id: 3,
    name: 'Ash',
    kind: 'colleague',
    birth: { year: 1995, month: 4, day: 19, minute: 60, place: HELENA },
  },
  {
    id: 4,
    name: 'Wren',
    kind: 'friend',
    birth: { year: 2001, month: 9, day: 30, minute: null, place: HELENA },
  },
  {
    id: 5,
    name: 'Bo',
    kind: 'family',
    birth: { year: 1975, month: 12, day: 25, minute: 1200, place: HELENA },
  },
];

function saveWith(count: number): SaveData {
  const s = createDefaultSave();
  s.people = CAST.slice(0, count).map((p) => ({ ...p }));
  s.nextPersonId = count;
  return s;
}

type Key = 'down' | 'confirm';

// The People screen and the birth form, drawn by the real scenes. Display only: the keys
// listed per card are pressed once to reach its state. To use them, open `/?scene=people`.
registerGallerySection('People and the birth form', (root, g) => {
  const zoom = Math.min(g.zoom, 2);
  const grid = el('div', { class: 'grid' });
  root.append(grid);

  const views: { scene: MenuScene; r: CanvasRenderer; keys: Key[] }[] = [];
  const show = (
    name: string,
    people: number,
    scene: MenuScene,
    data?: BirthFormData,
    keys: Key[] = [],
  ): void => {
    // A scene reads the save as it enters, so each card gets its own cast first.
    useMemorySave(saveWith(people));
    scene.enter(data);
    const c = pixelCanvas(240, 400, zoom);
    grid.append(el('div', { class: 'card' }, el('h3', { text: name }), c.canvas));
    views.push({ scene, r: new CanvasRenderer(c.ctx), keys });
  };

  show('People: two', 2, new PeopleScene());
  show('People: the limit of six', MAX_PEOPLE, new PeopleScene());
  show("People: someone's menu", 3, new PeopleScene(), undefined, ['down', 'confirm']);
  show('People: removing asks once', 3, new PeopleScene(), undefined, [
    'down',
    'confirm',
    'down',
    'down',
    'down',
    'confirm',
  ]);
  show('Form: the player, new', 0, new BirthFormScene());
  show('Form: someone new', 1, new BirthFormScene(), { personId: null, isPlayer: false });
  show('Form: a city chosen', 2, new BirthFormScene(), { personId: 1 });
  show('Form: by hand, time unknown', 3, new BirthFormScene(), { personId: 2 });
  // What the scenes read later (the settings) comes from a plain save.
  useMemorySave(saveWith(2));

  g.animate((dt) => {
    for (const v of views) {
      v.scene.update(Math.min(dt, 0.05));
      v.scene.render(v.r);
      // Keys need the items the first render laid out; one a frame, as a player would.
      const key = v.keys.shift();
      if (key === 'down') v.scene.onUi({ kind: 'nav', dx: 0, dy: 1 });
      else if (key === 'confirm') v.scene.onUi({ kind: 'confirm' });
    }
  });
  // The form listens for the wheel while it is entered.
  return () => {
    for (const v of views) v.scene.exit();
  };
});
