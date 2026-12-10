import '../../src/art';
import { CanvasRenderer } from '../../src/gfx/canvasRenderer';
import { createDefaultSave, today, useMemorySave } from '../../src/meta';
import type { JournalPage, Weather } from '../../src/meta/journal';
import { useMemoryJournal } from '../../src/meta/journalStore';
import { JournalScene } from '../../src/scenes/JournalScene';
import { PageScene } from '../../src/scenes/PageScene';
import type { MenuScene } from '../../src/ui';
import { BREATH_TOTAL, drawBreath } from '../../src/ui/breath';
import { drawNight } from '../../src/ui/night';
import { el, pixelCanvas, registerGallerySection } from '../galleryRegistry';

type Key = 'down' | 'right' | 'confirm';

const LONG =
  'Three good things: the walk, the soup, and the call with Mum.\n\n' +
  'The worry about Thursday is still there, but written out it is one meeting, an hour long, ' +
  'with people who have been kind before. '.repeat(6);

function page(day: number, text: string, weather: Weather | null, promptId: string): JournalPage {
  return { day, weather, promptId, text, updated: 1 };
}

function shelf(now: number): JournalPage[] {
  const texts = [
    'Short one.',
    'A longer first line that has to be cut somewhere sensible for the list',
    'Rain on the roof.\nA second line.',
    LONG,
  ];
  return [0, 1, 2, 4, 5, 9, 13, 20, 27, 30, 41, 60, 200, 400].map((back, i) =>
    page(
      now - back,
      texts[i % texts.length] as string,
      i % 6 === 5 ? null : ((i % 5) as Weather),
      i % 2 ? 'phase.full.2' : 'moon.capricorn.1',
    ),
  );
}

/** Lets a scene's own loading (a few awaits on the memory journal) finish. */
const settle = (): Promise<void> => new Promise((done) => setTimeout(done, 30));

// The journal's two screens, drawn by the real scenes on a journal kept in memory, and the
// breathing Moon by itself. Display only: the keys listed per card are pressed once to
// reach its state. To write a page, open `/?scene=journal`.
registerGallerySection('Journal', (root, g) => {
  const zoom = Math.min(g.zoom, 2);
  const now = today();
  let live = true;

  // --- The breath ---
  const breaths = el('div', { class: 'grid' });
  root.append(
    el('h3', { text: 'The breath: in for four seconds, out for six, six times' }),
    breaths,
  );
  const moons: { r: CanvasRenderer; at: number | null }[] = [];
  for (const at of [null, 0.5, 2, 4, 6, 8, 9.7, BREATH_TOTAL]) {
    const c = pixelCanvas(240, 150, zoom);
    const name = at === null ? 'live' : at === BREATH_TOTAL ? 'the minute is over' : `${at} s`;
    breaths.append(el('div', { class: 'card' }, el('h3', { text: name }), c.canvas));
    moons.push({ r: new CanvasRenderer(c.ctx), at });
  }

  // --- The scenes ---
  const grid = el('div', { class: 'grid' });
  root.append(el('h3', { text: 'The page and the Journal' }), grid);
  const views: { scene: MenuScene; r: CanvasRenderer; keys: Key[] }[] = [];

  const show = async (
    name: string,
    pages: readonly JournalPage[],
    scene: MenuScene,
    keys: Key[] = [],
    data?: unknown,
  ): Promise<void> => {
    if (!live) return;
    // A scene reads the journal as it opens, so each card gets its own first.
    useMemorySave(createDefaultSave());
    useMemoryJournal(pages);
    scene.enter(data);
    await settle();
    const c = pixelCanvas(240, 400, zoom);
    grid.append(el('div', { class: 'card' }, el('h3', { text: name }), c.canvas));
    views.push({ scene, r: new CanvasRenderer(c.ctx), keys });
  };

  const tonight = [
    page(now, 'Three good things: the walk, the soup, the call.', 1, 'phase.full.0'),
  ];
  const toWeather: Key[] = ['confirm'];
  const toWrite: Key[] = [...toWeather, 'right', 'right', 'right', 'confirm', 'confirm'];
  void (async () => {
    await show('Page: the breath', [], new PageScene(false));
    await show('Page: the weather inside', [], new PageScene(false), toWeather);
    await show('Page: rain chosen', [], new PageScene(false), toWrite.slice(0, 5));
    await show('Page: the writing, empty', [], new PageScene(false), toWrite);
    await show('Page: DONE on an empty page', [], new PageScene(false), [...toWrite, 'confirm']);
    await show('Page: tonight, read', tonight, new PageScene(false));
    await show('Page: being edited', tonight, new PageScene(false), ['confirm']);
    await show('Page: DONE, first today', tonight, new PageScene(false), [
      'confirm',
      'down',
      'confirm',
    ]);
    await show('Page: a long one', shelf(now), new PageScene(false), [], { day: now - 4 });
    await show('Page: delete asks once', tonight, new PageScene(false), ['right', 'confirm']);
    await show('Journal: no pages yet', [], new JournalScene());
    await show('Journal: tonight written', tonight, new JournalScene());
    await show('Journal: a shelf of pages', shelf(now).slice(1), new JournalScene());
    // What other sections read later comes from a plain save and an empty journal.
    useMemorySave(createDefaultSave());
    useMemoryJournal();
  })();

  g.animate((dt, t) => {
    for (const m of moons) {
      drawNight(m.r, 0);
      drawBreath(m.r, 120, 62, 44, m.at ?? t % (BREATH_TOTAL + 3));
    }
    for (const v of views) {
      v.scene.update(Math.min(dt, 0.05));
      v.scene.render(v.r);
      // Keys need the items the first render laid out; one a frame, as a player would.
      const key = v.keys.shift();
      if (key === 'down') v.scene.onUi({ kind: 'nav', dx: 0, dy: 1 });
      else if (key === 'right') v.scene.onUi({ kind: 'nav', dx: 1, dy: 0 });
      else if (key === 'confirm') v.scene.onUi({ kind: 'confirm' });
    }
  });
  // Both scenes listen for the wheel while they are entered.
  return () => {
    live = false;
    for (const v of views) v.scene.exit();
  };
});
