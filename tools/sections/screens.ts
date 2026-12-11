import '../../src/art';
import type { Place } from '../../src/astro/types';
import type { Scene } from '../../src/engine/scene';
import { allItems, unitLessons } from '../../src/game/quiz';
import { CanvasRenderer } from '../../src/gfx/canvasRenderer';
import {
  createDefaultSave,
  peopleCharts,
  setFirstRunStep,
  today,
  useMemorySave,
  type FirstRunStep,
  type LessonResult,
  type SaveData,
} from '../../src/meta';
import { AboutScene } from '../../src/scenes/AboutScene';
import { CourseScene } from '../../src/scenes/CourseScene';
import { FirstRunScene } from '../../src/scenes/FirstRunScene';
import type { ResultsData } from '../../src/scenes/flow';
import { PauseOverlay } from '../../src/scenes/PauseOverlay';
import { ResultsOverlay } from '../../src/scenes/ResultsOverlay';
import { SettingsOverlay } from '../../src/scenes/SettingsOverlay';
import { StatsScene } from '../../src/scenes/StatsScene';
import { TitleScene } from '../../src/scenes/TitleScene';
import type { LessonSummary, Memory } from '../../src/sim/types';
import type { MenuScene } from '../../src/ui';
import { drawNight } from '../../src/ui/night';
import { el, pixelCanvas, registerGallerySection } from '../galleryRegistry';

const HELENA: Place = {
  name: 'Helena, MT',
  lat: 46.59,
  lon: -112.04,
  tz: 'America/Denver',
  offsetMin: 0,
};

/** A fictional player five units in, with one person added, a streak and a mixed memory. */
function midSave(): SaveData {
  const s = createDefaultSave();
  s.people = [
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
  ];
  s.nextPersonId = 2;
  s.seen = { onboarded: true };
  s.firstRun = { step: 'done', day: today() - 20, later: -1 };
  s.xp = 1240;
  s.kept = 7;
  s.stats = { readings: 19, questions: 204, right: 171, journalNights: 5 };
  s.streak = { day: today(), length: 4, best: 9 };
  s.stargazingBest = 0;
  return s;
}

/** Adds the progress that needs charts: the first four units done, and a little of Sol's. */
function withProgress(s: SaveData): SaveData {
  useMemorySave(s);
  const people = peopleCharts();
  const ids = unitLessons(people).filter((id) => Number(id[1]) <= 4);
  const finished = ids.filter((id) => !id.endsWith('.cp'));
  const passed = ids.filter((id) => id.endsWith('.cp'));
  finished.push('u5.1', 'p1.1.1');
  const memory: Memory = {};
  allItems(people).forEach((item, i) => {
    const strength = i % 9 === 0 ? 0 : (i * 7) % 6;
    if (strength > 0) memory[item] = { s: strength, due: today() + (i % 5), seen: 3, wrong: i % 2 };
  });
  const best: Record<string, number> = {};
  for (const id of finished) best[id] = 8;
  for (const id of passed) best[id] = 11;
  return { ...s, progress: { finished, passed, best }, memory };
}

const RESULT: LessonResult = {
  xp: 0,
  rankBefore: 1,
  rankAfter: 1,
  streak: 4,
  streakExtended: false,
  firstPass: false,
};

function summary(over: Partial<LessonSummary>): LessonSummary {
  return {
    lessonId: 'u4.1',
    kind: 'lesson',
    completed: true,
    passed: true,
    asked: 10,
    right: 8,
    misses: 2,
    bestStreak: 5,
    xp: 132,
    bonuses: [{ id: 'lesson', xp: 20 }],
    moved: [
      { item: 'c.0.sign.mercury', from: 0, to: 1 },
      { item: 'c.0.sign.mercury', from: 1, to: 2 },
      { item: 'c.0.means.mercury', from: 1, to: 2 },
      { item: 'z.planet.venus', from: 4, to: 5 },
      { item: 'c.0.do.venus', from: 2, to: 3 },
      { item: 'z.pglyph.mercury', from: 3, to: 1 },
    ],
    ...over,
  };
}

/** Walks a menu with the keys a player would press (the scenes have no other way in). */
function press(scene: MenuScene, steps: readonly ('down' | 'ok')[]): void {
  // A menu lays itself out when it is first drawn, and again after each change.
  const r = new CanvasRenderer(pixelCanvas(240, 400, 1).ctx);
  scene.render(r);
  for (const s of steps) {
    if (s === 'down') scene.onUi({ kind: 'nav', dx: 0, dy: 1 });
    else scene.onUi({ kind: 'confirm' });
    scene.render(r);
  }
}

// Every screen of the menus ticket, drawn by the real scenes over a crafted save.
// Display only: nothing here takes input, and nothing here can leave its screen.
registerGallerySection('Screens', (root, g) => {
  const zoom = Math.min(g.zoom, 2);
  useMemorySave(withProgress(midSave()));
  const people = peopleCharts();

  const results = (over: Partial<LessonSummary>, res: Partial<LessonResult> = {}): ResultsData => ({
    launch: {},
    summary: summary(over),
    result: { ...RESULT, ...res },
    people,
  });
  const RESULTS: readonly (readonly [string, ResultsData])[] = [
    ['Results: a lesson', results({})],
    [
      'Results: a Checkpoint, first pass',
      results(
        {
          lessonId: 'u4.cp',
          kind: 'checkpoint',
          asked: 12,
          right: 11,
          misses: 1,
          xp: 236,
          bonuses: [{ id: 'checkpoint', xp: 50 }],
        },
        { firstPass: true, rankBefore: 1, rankAfter: 2 },
      ),
    ],
    [
      'Results: flawless, a repeat',
      results({
        lessonId: 'u2.cp',
        kind: 'checkpoint',
        asked: 12,
        right: 12,
        misses: 0,
        xp: 285,
        bonuses: [
          { id: 'checkpoint', xp: 50 },
          { id: 'flawless', xp: 25 },
        ],
        moved: [],
      }),
    ],
    [
      'Results: the book closed',
      results({
        lessonId: 'u5.cp',
        kind: 'checkpoint',
        passed: false,
        asked: 7,
        right: 4,
        misses: 3,
        xp: 46,
        bonuses: [],
      }),
    ],
    [
      'Results: Stargazing',
      results({
        lessonId: 'stargazing',
        kind: 'stargazing',
        passed: false,
        asked: 26,
        right: 23,
        misses: 3,
        xp: 388,
        bonuses: [],
      }),
    ],
    [
      'Results: left early',
      results({ completed: false, passed: false, asked: 3, right: 2, xp: 22, bonuses: [] }),
    ],
  ];

  const enter = <T extends Scene>(scene: T, data?: unknown): T => {
    scene.enter(data);
    return scene;
  };
  const leaveAsk = new PauseOverlay();
  press(leaveAsk, ['down', 'down', 'ok']);
  const resetAsk = enter(new SettingsOverlay());
  press(resetAsk, ['down', 'down', 'down', 'down', 'ok']);
  const deleteAsk = enter(new SettingsOverlay());
  press(deleteAsk, ['down', 'down', 'down', 'down', 'down', 'ok', 'down', 'ok']);

  /** A first-run card: the scene shows whatever step the save is at when it is entered. */
  const firstRun = (step: FirstRunStep): Scene => {
    setFirstRunStep(step);
    const scene = enter(new FirstRunScene());
    setFirstRunStep('done');
    return scene;
  };

  const screens: [string, Scene, number][] = [
    ['Title', enter(new TitleScene()), 400],
    ['Title, 520 tall', enter(new TitleScene()), 520],
    ['Course', enter(new CourseScene()), 400],
    ['Course, 520 tall', enter(new CourseScene()), 520],
    ...RESULTS.map(
      ([name, data]) => [name, enter(new ResultsOverlay(), data), 400] as [string, Scene, number],
    ),
    // Not entered: entering would hold the audio.
    ['Pause', new PauseOverlay(), 400],
    ['Pause: LEAVE asks once', leaveAsk, 400],
    ['Settings', enter(new SettingsOverlay()), 400],
    ['Settings: RESET PROGRESS, first question', resetAsk, 400],
    ['Settings: DELETE EVERYTHING, second question', deleteAsk, 400],
    ['About', enter(new AboutScene()), 400],
    ["First run: today's reading", firstRun('reading'), 400],
    ['First run: the tour, Journal', firstRun('tour.journal'), 400],
    ['First run: the tour, People, 520 tall', firstRun('tour.people'), 520],
    ['First run: the tour, Learn', firstRun('tour.learn'), 400],
    ["First run: tonight's page", firstRun('page'), 400],
    ['Stats', enter(new StatsScene()), 400],
  ];
  const grid = el('div', { class: 'grid' });
  const views = screens.map(([name, scene, h]) => {
    const c = pixelCanvas(240, h, zoom);
    grid.append(el('div', { class: 'card' }, el('h3', { text: name }), c.canvas));
    return { scene, r: new CanvasRenderer(c.ctx) };
  });
  root.append(grid);

  g.animate((dt, t) => {
    for (const v of views) {
      v.scene.update(Math.min(dt, 0.05));
      // The overlays have no backdrop of their own: stand the sky in for the scene below.
      drawNight(v.r, t);
      v.scene.render(v.r, 1);
    }
  });

  return () => {
    for (const v of views) v.scene.exit();
  };
});
