import type { Renderer } from '../gfx/renderer';
import { wrapText } from '../gfx/wrap';
import { getSettings, resetProgress, resetSave, updateSettings } from '../meta';
import { clearJournal } from '../meta/journalStore';
import { platform } from '../platform';
import {
  BANDS_GOLD,
  dim,
  DIM,
  drawBigText,
  drawButton,
  drawPanel,
  drawPipRow,
  MenuScene,
  pipCount,
  pipRect,
  pipTotal,
  RESET_DONE,
  RESET_STEPS,
  sfx,
  sliderDef,
  SLIDERS,
  snapSetting,
  stepSetting,
  TEXT,
  type ConfirmStep,
  type MenuItem,
  type ResetKind,
  type SliderDef,
} from '../ui';
import { flow } from './flow';
import { GameScene } from './GameScene';

/** Rows are a full tap target apart (44 CSS px on a 360 px wide phone is 33 here). */
const ROW = 34;
const BTN_H = 28;
const HEAD = 34;
const ASK_X = 16;
const NOTE_TIME = 4;

/**
 * Every change is written immediately (`updateSettings`); main.ts applies them on save
 * change. The two resets each ask twice, in plain words, and say what is kept.
 */
export class SettingsOverlay extends MenuScene {
  private boxY = 0;
  private boxH = 0;
  private closing = false;
  /** The reset being asked about, and which of its two questions is up. */
  private asking: { kind: ResetKind; step: 0 | 1 } | null = null;
  private askRows: string[] = [];
  /** Shown under the title for a moment after RESET PROGRESS. */
  private noteT = 0;
  private noteRows: string[] = [];
  /**
   * In a reading the resets are left out: the reading would write its memory back over
   * a reset, and deleting the player mid-question helps nobody.
   */
  private readonly resets = GameScene.current === null;

  constructor() {
    super();
    this.backdrop = false;
  }

  private step(): ConfirmStep | null {
    const a = this.asking;
    return a ? RESET_STEPS[a.kind][a.step] : null;
  }

  protected layout(w: number, h: number): void {
    const items: MenuItem[] = [];
    const ask = this.step();
    if (ask) {
      this.askRows = wrapText(ask.body, w - ASK_X * 2 - 20);
      const top = 32 + this.askRows.length * 11 + 8;
      this.boxH = top + 2 * ROW + 6;
      this.boxY = Math.floor((h - this.boxH) / 2);
      items.push(this.button('keep', ASK_X + 14, this.boxY + top, w - ASK_X * 2 - 28, BTN_H));
      items.push(this.button('go', ASK_X + 14, this.boxY + top + ROW, w - ASK_X * 2 - 28, BTN_H));
      this.menu.setItems(items, 'keep');
      return;
    }
    this.noteRows = wrapText(RESET_DONE, w - 48);
    const rows = SLIDERS.length + 2 + (this.resets ? 2 : 0);
    this.boxH = HEAD + rows * ROW + ROW + 8;
    this.boxY = Math.max(2, Math.floor((h - this.boxH) / 2));
    let y = this.boxY + HEAD;
    const add = (id: string, kind: 'slider' | 'adjustable' | 'button'): void => {
      const it = this.button(id, 16, y, w - 32, BTN_H);
      if (kind === 'slider') it.slider = true;
      else if (kind === 'adjustable') it.adjustable = true;
      items.push(it);
      y += ROW;
    };
    add('music', 'slider');
    add('sfx', 'slider');
    add('haptics', 'adjustable');
    add('clock24', 'adjustable');
    if (this.resets) {
      add('reset', 'button');
      add('delete', 'button');
    }
    items.push(this.button('done', 62, y + 2, w - 124, BTN_H));
    this.menu.setItems(items);
  }

  protected override tick(dt: number): void {
    this.noteT = Math.max(0, this.noteT - dt);
  }

  private setSlider(def: SliderDef, v: number): void {
    const next = snapSetting(def, v);
    if (next === getSettings()[def.key]) return;
    updateSettings({ [def.key]: next });
    // SFX gets an audible preview at the new level; music is already audible.
    sfx('ui_move');
  }

  protected override adjust(it: MenuItem, dx: number): void {
    const def = sliderDef(it.id);
    if (def) this.setSlider(def, stepSetting(def, getSettings()[def.key], dx));
    else this.toggle(it.id);
  }

  protected override drag(it: MenuItem, x: number, _first: boolean): void {
    const def = sliderDef(it.id);
    if (!def) return;
    const total = pipTotal(def);
    const s = pipRect(it, total);
    // Left of the pips is the label: a press there only focuses the row.
    if (x < s.x - 10) return;
    const pips = Math.min(total, Math.max(0, Math.ceil(((x - s.x) / s.w) * total)));
    this.setSlider(def, def.min + pips * def.step);
  }

  private toggle(id: string): void {
    const s = getSettings();
    if (id === 'haptics') {
      updateSettings({ haptics: !s.haptics });
      if (!s.haptics) platform.haptics.impact('light');
    } else if (id === 'clock24') {
      updateSettings({ clock24: !s.clock24 });
    } else {
      return;
    }
    sfx('ui_confirm');
  }

  private ask(kind: ResetKind, step: 0 | 1): void {
    this.asking = { kind, step };
    this.relayout();
  }

  /** The second yes. */
  private wipe(kind: ResetKind): void {
    this.asking = null;
    if (kind === 'progress') {
      // What was learned and earned goes; the people, the journal and the settings stay.
      void resetProgress();
      this.noteT = NOTE_TIME;
      this.relayout();
      return;
    }
    // Everything: the save, and the journal, which is stored apart from it.
    void resetSave();
    void clearJournal();
    this.closing = true;
    // There is no player any more: back to the beginning.
    this.later(() => flow.onboarding());
  }

  protected activate(it: MenuItem): void {
    if (this.closing) return;
    switch (it.id) {
      case 'done':
      case 'keep':
        this.back();
        break;
      case 'reset':
        sfx('ui_confirm');
        this.ask('progress', 0);
        break;
      case 'delete':
        sfx('ui_confirm');
        this.ask('everything', 0);
        break;
      case 'go': {
        const a = this.asking;
        if (!a) break;
        sfx('ui_confirm');
        if (a.step === 0) this.ask(a.kind, 1);
        else this.wipe(a.kind);
        break;
      }
      default:
        this.toggle(it.id);
    }
  }

  protected override back(): void {
    if (this.closing) return;
    sfx('ui_back');
    if (this.asking) {
      // Either question, answered no, goes all the way back.
      this.asking = null;
      this.relayout();
      return;
    }
    this.closing = true;
    this.later(() => flow.closeOverlay());
  }

  protected draw(r: Renderer): void {
    dim(r, 0.6);
    const s = getSettings();
    const w = r.width;
    const ask = this.step();
    if (ask) {
      drawPanel(r, ASK_X, this.boxY, w - ASK_X * 2, this.boxH);
      drawBigText(r, ask.title, w / 2, this.boxY + 12, 1, BANDS_GOLD);
      this.askRows.forEach((row, i) => {
        r.text(row, w / 2, this.boxY + 30 + i * 11, { align: 'center', color: TEXT });
      });
    } else {
      drawPanel(r, 8, this.boxY, w - 16, this.boxH);
      if (this.noteT > 0) {
        this.noteRows.forEach((row, i) => {
          r.text(row, w / 2, this.boxY + 8 + i * 11, { align: 'center', color: DIM });
        });
      } else drawBigText(r, 'SETTINGS', w / 2, this.boxY + 9, 2, BANDS_GOLD);
    }
    for (const it of this.menu.items) {
      const o = { focused: this.focused(it.id), pressed: this.pressed(it.id), t: this.t };
      const def = sliderDef(it.id);
      if (def) {
        drawPipRow(r, it, def.label, pipCount(def, s[def.key]), pipTotal(def), o);
      } else if (it.id === 'haptics') {
        drawButton(r, it, 'HAPTICS', { ...o, value: s.haptics ? 'ON' : 'OFF' });
      } else if (it.id === 'clock24') {
        drawButton(r, it, 'CLOCK', { ...o, value: s.clock24 ? '24 H' : '12 H' });
      } else if (it.id === 'reset') {
        drawButton(r, it, 'RESET PROGRESS', o);
      } else if (it.id === 'delete') {
        drawButton(r, it, 'DELETE EVERYTHING', o);
      } else if (it.id === 'keep') {
        drawButton(r, it, ask?.keep ?? '', o);
      } else if (it.id === 'go') {
        drawButton(r, it, ask?.go ?? '', o);
      } else {
        drawButton(r, it, 'DONE', o);
      }
    }
  }
}
