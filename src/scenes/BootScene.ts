import type { Scene } from '../engine/scene';
import type { Renderer } from '../gfx/renderer';
import { flags, type DebugSceneId } from '../debug/flags';
import { firstRun, isOnboarded, loadSave, setDayOverride, useMemorySave } from '../meta';
import { loadJournal, useMemoryJournal } from '../meta/journalStore';
import { platform } from '../platform';
import { debugJournal, debugSave, drawNight, GAME_TITLE, GOLD } from '../ui';
import { flow } from './flow';
import { titleRoute } from './titleModel';

/** `?scene=`: straight to a screen. Person screens open on the first person added (id 1). */
const DEV_SCENES: Readonly<Record<DebugSceneId, () => void>> = {
  chart: () => flow.chart(),
  people: () => flow.people(),
  pair: () => flow.pair(1),
  tonight: () => flow.tonight(),
  course: () => flow.course(),
  stats: () => flow.stats(),
  about: () => flow.about(),
  onboarding: () => flow.onboarding(),
  form: () => flow.birthForm(),
  journal: () => flow.journal(),
  page: () => flow.page(),
  cast: () => flow.cast(0),
  // `&step=<step>` picks the card; alone it is the way into today's reading.
  firstrun: () => flow.firstRun(),
};

/**
 * Loads the save and the journal, then hands over to the title screen (to onboarding
 * until there is a player who has been through it, then to the first run until that is
 * done), or straight into a reading with
 * `?lesson=`, `?t=` or `?sandbox`, or to a screen with `?scene=` (which store
 * screenshots, ad capture and e2e rely on).
 */
export class BootScene implements Scene {
  private ready = false;

  enter(): void {
    void this.boot().finally(() => {
      this.ready = true;
    });
  }

  private async boot(): Promise<void> {
    void platform.orientation.lockPortrait();
    try {
      // Crafted saves live in memory so they never overwrite the real one.
      // `?lesson=` alone plays on the save that has everything open.
      const save = flags.save ?? (flags.lesson !== null ? 'all' : null);
      // First, so a crafted save is dated from the day the flag names.
      if (flags.day !== null) setDayOverride(flags.day);
      if (save) {
        useMemorySave(debugSave(save));
        // A crafted save never reads or writes the real journal either.
        useMemoryJournal(debugJournal(save));
      }
      await loadSave();
      // The journal is stored apart from the save; it never rejects.
      await loadJournal();
    } catch (e) {
      console.error('Save failed to load; continuing with defaults', e);
    }
  }

  exit(): void {}

  // Switch on an update rather than inside the promise, so replace() isn't re-entered.
  update(): void {
    if (!this.ready) return;
    if (flags.sandbox || flags.t !== null || flags.lesson !== null) {
      flow.launch({ lessonId: flags.lesson ?? undefined, startT: flags.t ?? 0 });
    } else if (flags.scene !== null) DEV_SCENES[flags.scene]();
    else {
      // The first launch, or one that stopped partway through meeting Vesper, or partway
      // through the first run after the chart.
      const route = titleRoute(isOnboarded(), firstRun().step === 'done');
      if (route === 'onboarding') flow.onboarding();
      else if (route === 'firstRun') flow.firstRun();
      else flow.title();
    }
  }

  render(r: Renderer): void {
    // The sky at a standstill, so the title's sky is already there when it takes over.
    drawNight(r, 0);
    const oy = r.offsetY;
    r.offsetY = 0;
    r.text(GAME_TITLE, r.width / 2, r.height / 2 - 4, { align: 'center', color: GOLD });
    r.offsetY = oy;
  }
}
