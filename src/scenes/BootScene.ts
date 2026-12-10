import type { Scene } from '../engine/scene';
import type { Renderer } from '../gfx/renderer';
import type { Place } from '../astro/types';
import { flags, type DebugSaveId, type DebugSceneId } from '../debug/flags';
import { isOnboarded, loadSave, setDayOverride, useMemorySave, type SaveData } from '../meta';
import { loadJournal, useMemoryJournal } from '../meta/journalStore';
import { platform } from '../platform';
import { debugSave, drawNight, GAME_TITLE, GOLD } from '../ui';
import { flow } from './flow';

const DEV_PLACE: Place = {
  name: 'Helena, MT',
  lat: 46.59,
  lon: -112.04,
  tz: 'America/Denver',
  offsetMin: 0,
};

/**
 * STUB (T34): `debugSave('all')` has nobody in it yet, and without a player every screen
 * goes to onboarding. Until the integration ticket fills the dev saves, `?save=all` (and
 * so `?lesson=`) gets a fictional player and two people here.
 */
function devSave(id: DebugSaveId): SaveData {
  const s = debugSave(id);
  if (id !== 'all' || s.people.length > 0) return s;
  s.people = [
    {
      id: 0,
      name: 'Juniper',
      kind: 'friend',
      birth: { year: 1990, month: 7, day: 2, minute: 845, place: DEV_PLACE },
    },
    {
      id: 1,
      name: 'Sol',
      kind: 'partner',
      birth: { year: 1988, month: 11, day: 7, minute: 380, place: DEV_PLACE },
    },
    {
      id: 2,
      name: 'Wren',
      kind: 'friend',
      birth: { year: 2001, month: 9, day: 30, minute: null, place: DEV_PLACE },
    },
  ];
  s.nextPersonId = 3;
  s.seen = { ...s.seen, onboarded: true };
  return s;
}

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
};

/**
 * Loads the save and the journal, then hands over to the title screen (to onboarding
 * until there is a player who has been through it), or straight into a reading with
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
      if (save) {
        useMemorySave(devSave(save));
        // A crafted save never reads or writes the real journal either.
        useMemoryJournal();
      }
      if (flags.day !== null) setDayOverride(flags.day);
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
    // The first launch, or one that stopped partway through meeting Vesper.
    else if (!isOnboarded()) flow.onboarding();
    else flow.title();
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
