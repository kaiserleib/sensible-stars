import '../../src/art';
import type { Place } from '../../src/astro/types';
import { CanvasRenderer } from '../../src/gfx/canvasRenderer';
import { createDefaultSave, useMemorySave, type SaveData } from '../../src/meta';
import { ChartScene } from '../../src/scenes/ChartScene';
import { PairScene } from '../../src/scenes/PairScene';
import type { Person } from '../../src/sim/types';
import type { MenuScene } from '../../src/ui';
import { el, pixelCanvas, registerGallerySection } from '../galleryRegistry';

const HELENA: Place = {
  name: 'Helena, MT',
  lat: 46.59,
  lon: -112.04,
  tz: 'America/Denver',
  offsetMin: 0,
};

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
    birth: { year: 1961, month: 2, day: 28, minute: null, place: HELENA },
  },
];

/** `seen`: Vesper has already said hello over everyone's chart. */
function save(seen: boolean): SaveData {
  const s = createDefaultSave();
  s.people = CAST.map((p) => ({ ...p }));
  s.nextPersonId = CAST.length;
  // A spread of strengths, so the wheel shows every tint from new to mastered.
  const bodies = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'asc'];
  bodies.forEach((b, i) => {
    const mem = { s: Math.min(5, i), due: 0, seen: 3, wrong: 0 };
    s.memory[`c.0.sign.${b}`] = mem;
    s.memory[`c.0.means.${b}`] = mem;
  });
  if (seen) for (const p of CAST) s.seen[`aboutPerson.${p.id}`] = true;
  return s;
}

type Key = 'right' | 'down' | 'confirm';

// The chart and the pair screens, drawn by the real scenes. Display only: the keys listed
// per card are pressed once to reach its state. To use them, open `/?scene=chart`.
registerGallerySection('My Chart and The Two of You', (root, g) => {
  const zoom = Math.min(g.zoom, 2);
  const grid = el('div', { class: 'grid' });
  root.append(grid);

  const views: { scene: MenuScene; r: CanvasRenderer; keys: Key[] }[] = [];
  const show = (
    name: string,
    scene: MenuScene,
    data: number,
    keys: Key[] = [],
    height = 400,
    seen = true,
  ): void => {
    // A scene reads the save as it enters, so each card gets its own first.
    useMemorySave(save(seen));
    scene.enter(data);
    const c = pixelCanvas(240, height, zoom);
    grid.append(el('div', { class: 'card' }, el('h3', { text: name }), c.canvas));
    views.push({ scene, r: new CanvasRenderer(c.ctx), keys });
  };

  show('Chart: mine', new ChartScene(), 0);
  show('Chart: mine, the Moon picked', new ChartScene(), 0, ['right', 'right']);
  show('Chart: mine, aspects, 520 tall', new ChartScene(), 0, ['down', 'down', 'confirm'], 520);
  show(
    'Chart: an aspect picked, 520 tall',
    new ChartScene(),
    0,
    ['down', 'down', 'confirm', 'right'],
    520,
  );
  show("Chart: Sol's, first visit", new ChartScene(), 1, [], 400, false);
  show("Chart: Sol's Venus", new ChartScene(), 1, ['right', 'right', 'right', 'right']);
  show('Chart: no birth time', new ChartScene(), 2);
  show('Pair: you and Sol', new PairScene(), 1);
  show('Pair: an aspect picked', new PairScene(), 1, ['right']);
  show('Pair: no birth time, 520 tall', new PairScene(), 2, [], 520);
  useMemorySave(save(true));

  g.animate((dt) => {
    for (const v of views) {
      v.scene.update(Math.min(dt, 0.05));
      v.scene.render(v.r);
      // Keys need the items the first render laid out; one a frame, as a player would.
      const key = v.keys.shift();
      if (key === 'right') v.scene.onUi({ kind: 'nav', dx: 1, dy: 0 });
      else if (key === 'down') v.scene.onUi({ kind: 'nav', dx: 0, dy: 1 });
      else if (key === 'confirm') v.scene.onUi({ kind: 'confirm' });
    }
  });
  return () => {
    for (const v of views) v.scene.exit();
  };
});
