// Scene routing. Scenes call these instead of importing each other, and main.ts hands
// over the SceneManager once at boot.
import type { Scene, SceneManager } from '../engine/scene';
import type { LessonResult } from '../meta';
import type { LessonSummary, PersonChart } from '../sim/types';
import { AboutScene } from './AboutScene';
import { BirthFormScene } from './BirthFormScene';
import { BootScene } from './BootScene';
import { CastScene, type CastData } from './CastScene';
import { ChartScene } from './ChartScene';
import { CourseScene } from './CourseScene';
import { GameScene, type GameSceneData } from './GameScene';
import { JournalScene } from './JournalScene';
import { OnboardingScene } from './OnboardingScene';
import { PageScene } from './PageScene';
import { PairScene } from './PairScene';
import { PauseOverlay } from './PauseOverlay';
import { PeopleScene } from './PeopleScene';
import { ResultsOverlay } from './ResultsOverlay';
import { SettingsOverlay } from './SettingsOverlay';
import { StatsScene } from './StatsScene';
import { TitleScene } from './TitleScene';
import { FirstRunScene } from './FirstRunScene';
import { TonightScene, type TonightData } from './TonightScene';

export interface ResultsData {
  /** What AGAIN relaunches. */
  launch: GameSceneData;
  /** The reading as it ended (`summarize`), and what the save made of it (`recordLesson`). */
  summary: LessonSummary;
  result: LessonResult;
  /** Everyone in the reading, for the items' names. */
  people: readonly PersonChart[];
  /** Where CONTINUE goes. Default: the course, or the title after tonight's review. */
  onDone?: () => void;
}

/** What the birth form is for. */
export interface BirthFormData {
  /** The person being edited; omitted or null to add someone new. 0 is the player. */
  personId?: number | null;
  /**
   * The form is for the player: YOUR NAME, and no kind. Default: true when editing id 0,
   * or when adding and there is no player yet.
   */
  isPlayer?: boolean;
  /** Called with the saved person's id, or null on CANCEL. Default: back to People. */
  onDone?: (personId: number | null) => void;
  /** Part of onboarding: goes on to the cast instead of back to People. */
  onboarding?: boolean;
}

/** What the journal's page screen is opened with. */
export interface PageData {
  /** The day number of the page; default today. */
  day?: number;
  /** Where to go when the page is finished or left; default the Journal screen. */
  onDone?: () => void;
}

let sm: SceneManager | null = null;

export function initFlow(scenes: SceneManager): void {
  sm = scenes;
}

function scenes(): SceneManager {
  if (!sm) throw new Error('initFlow() has not been called');
  return sm;
}

export const flow = {
  boot: (): void => scenes().replace(new BootScene()),
  title: (): void => scenes().replace(new TitleScene()),
  /** The course path: where a reading is started and where it returns to. */
  course: (): void => scenes().replace(new CourseScene()),
  /** A fresh reading. `data.startT` is the "jump to moment" hook. */
  launch: (data: GameSceneData = {}): void => scenes().replace(new GameScene(), data),
  /** A person's chart; the player's by default. */
  chart: (personId = 0): void => scenes().replace(new ChartScene(), personId),
  people: (): void => scenes().replace(new PeopleScene()),
  /** The two of you: the player and `personId`. */
  pair: (personId: number): void => scenes().replace(new PairScene(), personId),
  /** Tonight's Sky; `{ firstRun: true }` is the first run's reading (TODAY'S READING). */
  tonight: (data?: TonightData): void => scenes().replace(new TonightScene(), data),
  /** The first run, at its saved step: the tour, add someone, tonight's page. */
  firstRun: (): void => scenes().replace(new FirstRunScene()),
  stats: (): void => scenes().replace(new StatsScene()),
  about: (): void => scenes().replace(new AboutScene()),
  onboarding: (): void => scenes().replace(new OnboardingScene()),
  birthForm: (data: BirthFormData = {}): void => scenes().replace(new BirthFormScene(), data),
  journal: (): void => scenes().replace(new JournalScene()),
  /** Writing or editing one night's page. */
  page: (day?: number, onDone?: () => void): void =>
    scenes().replace(new PageScene(), { day, onDone } satisfies PageData),
  /** The scene on top of the stack. */
  top: (): Scene | undefined => scenes().top,
  /** Overlays push over the current scene, which keeps rendering underneath, frozen. */
  pause: (game: GameScene): void => scenes().push(new PauseOverlay(), game),
  settings: (): void => scenes().push(new SettingsOverlay()),
  results: (data: ResultsData): void => scenes().push(new ResultsOverlay(), data),
  closeOverlay: (): void => scenes().pop(),
  /**
   * A chart being cast (T32). The player's (id 0) is followed by the big three and BEGIN,
   * anyone else's by CONTINUE; `onDone` defaults to the course and to People.
   */
  cast: (personId: number, onDone?: () => void): void =>
    scenes().replace(new CastScene(), { personId, onDone } satisfies CastData),
};
