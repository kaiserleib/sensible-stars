import '../../src/art';
import type { Place } from '../../src/astro/types';
import { CanvasRenderer } from '../../src/gfx/canvasRenderer';
import { createDefaultSave, useMemorySave, type SaveData } from '../../src/meta';
import { CastScene, type CastData } from '../../src/scenes/CastScene';
import { OnboardingScene } from '../../src/scenes/OnboardingScene';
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

const JUNIPER: Person = {
  id: 0,
  name: 'Juniper',
  kind: 'friend',
  birth: { year: 1990, month: 7, day: 2, minute: 845, place: HELENA },
};
const SOL: Person = {
  id: 1,
  name: 'Sol',
  kind: 'partner',
  birth: { year: 1988, month: 11, day: 7, minute: 380, place: HELENA },
};

function saveWith(...people: Person[]): SaveData {
  const s = createDefaultSave();
  s.people = people.map((p) => ({ ...p }));
  s.nextPersonId = people.length;
  return s;
}

/** Seconds to run, or a tap. */
type Step = number | 'tap';

// Onboarding and the cast, drawn by the real scenes and run forward to a moment. The three
// "live" cards replay from the start every twelve seconds. To use them: `/?scene=onboarding`,
// `/?scene=cast` and `/?scene=cast&notime`.
registerGallerySection('Onboarding and the cast (T32)', (root, g) => {
  const zoom = Math.min(g.zoom, 2);
  const grid = el('div', { class: 'grid' });
  root.append(grid);

  interface View {
    make: () => MenuScene;
    scene: MenuScene;
    r: CanvasRenderer;
    /** True replays from the start every twelve seconds; `still` holds the moment it was run to. */
    live: boolean | 'still';
    age: number;
  }
  const views: View[] = [];

  const show = (
    name: string,
    h: number,
    save: SaveData,
    make: () => MenuScene,
    data: CastData | undefined,
    steps: Step[],
    live: boolean | 'still' = false,
  ): void => {
    const c = pixelCanvas(240, h, zoom);
    const r = new CanvasRenderer(c.ctx);
    const start = (): MenuScene => {
      // A scene reads the save as it enters, so each card gets its own people first.
      useMemorySave(save);
      const scene = make();
      scene.enter(data);
      // The first render lays the items out; a tap needs them.
      scene.render(r);
      for (const step of steps) {
        if (step === 'tap') scene.onUi({ kind: 'confirm' });
        else for (let t = 0; t < step; t += 1 / 60) scene.update(1 / 60);
      }
      return scene;
    };
    grid.append(el('div', { class: 'card' }, el('h3', { text: name }), c.canvas));
    views.push({ make: start, scene: start(), r, live, age: 0 });
  };

  const noTime = saveWith({ ...JUNIPER, birth: { ...JUNIPER.birth, minute: null } });
  const you = saveWith(JUNIPER);
  const two = saveWith(JUNIPER, SOL);
  const onboarding = (): MenuScene => new OnboardingScene();
  const cast = (): MenuScene => new CastScene();
  const me: CastData = { personId: 0 };

  show('Page 1, typing (live)', 400, saveWith(), onboarding, undefined, [], true);
  show('Page 2', 400, saveWith(), onboarding, undefined, [1, 'tap', 'tap', 1, 'tap']);
  show('Page 2, tall screen', 520, saveWith(), onboarding, undefined, [1, 'tap', 'tap', 1, 'tap']);
  show('The cast (live)', 400, you, cast, me, [], true);
  show('The rings, 1.8 s in', 400, you, cast, me, [1.8], 'still');
  show('Planets landing, 3.3 s in', 400, you, cast, me, [3.3], 'still');
  show('Cast, waiting for a tap', 400, you, cast, me, [6]);
  show('The Sun', 400, you, cast, me, [1, 'tap', 1, 'tap', 1]);
  show('The Moon, tall screen', 520, you, cast, me, [1, 'tap', 1, 'tap', 1, 'tap', 1]);
  show('The rising sign', 400, you, cast, me, [1, 'tap', 1, 'tap', 1, 'tap', 1, 'tap', 1]);
  show('No birth time', 400, noTime, cast, me, [1, 'tap', 1, 'tap', 1, 'tap', 1, 'tap', 1]);
  show('BEGIN', 400, you, cast, me, [1, 'tap', 1, 'tap', 1, 'tap', 1, 'tap', 1, 'tap', 2]);
  show('Someone added from People (live)', 400, two, cast, { personId: 1 }, [], true);
  show('Someone added: CONTINUE', 400, two, cast, { personId: 1 }, [1, 'tap', 2]);
  useMemorySave(you);

  g.animate((dt) => {
    for (const v of views) {
      v.age += dt;
      if (v.live === 'still') continue;
      if (v.live && v.age > 12) {
        v.scene.exit();
        v.scene = v.make();
        v.age = 0;
        useMemorySave(you);
      }
      v.scene.update(Math.min(dt, 0.05));
      v.scene.render(v.r);
    }
  });
  return () => {
    for (const v of views) v.scene.exit();
  };
});
