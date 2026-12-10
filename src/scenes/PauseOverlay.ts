import { resumeAudio, suspendAudio } from '../audio';
import type { Renderer } from '../gfx/renderer';
import { wrapText } from '../gfx/wrap';
import {
  BANDS_GOLD,
  dim,
  drawBigText,
  drawButton,
  drawPanel,
  LEAVE_CONFIRM,
  MenuScene,
  sfx,
  TEXT,
  type MenuItem,
} from '../ui';
import { flow } from './flow';
import type { GameScene } from './GameScene';

const LABELS: Readonly<Record<string, string>> = {
  resume: 'RESUME',
  settings: 'SETTINGS',
  leave: 'LEAVE',
  stay: LEAVE_CONFIRM.keep,
  go: LEAVE_CONFIRM.go,
};
const MENU = ['resume', 'settings', 'leave'] as const;
/** Rows are a full tap target apart (44 CSS px on a 360 px wide phone is 33 here). */
const ROW = 34;
const BTN_H = 28;
const BOX_X = 30;

/** Over a frozen GameScene: resume, settings, or leave the reading (which asks once). */
export class PauseOverlay extends MenuScene {
  private game: GameScene | null = null;
  private boxY = 0;
  private boxH = 0;
  private closing = false;
  private asking = false;
  private askRows: string[] = [];

  constructor() {
    super();
    this.backdrop = false;
  }

  override enter(data?: unknown): void {
    this.game = (data as GameScene | undefined) ?? null;
    // Holds the song in place and mutes it; menu sounds keep playing.
    suspendAudio();
  }

  override exit(): void {
    resumeAudio();
  }

  protected layout(w: number, h: number): void {
    const bx = BOX_X + 16;
    const bw = w - bx * 2;
    if (this.asking) {
      this.askRows = wrapText(LEAVE_CONFIRM.body, w - BOX_X * 2 - 24);
      const top = 34 + this.askRows.length * 11 + 8;
      this.boxH = top + 2 * ROW + 6;
      this.boxY = Math.floor((h - this.boxH) / 2);
      this.menu.setItems(
        [
          this.button('stay', bx, this.boxY + top, bw, BTN_H),
          this.button('go', bx, this.boxY + top + ROW, bw, BTN_H),
        ],
        'stay',
      );
      return;
    }
    this.boxH = 36 + MENU.length * ROW + 6;
    this.boxY = Math.floor((h - this.boxH) / 2);
    this.menu.setItems(
      MENU.map((id, i) => this.button(id, bx, this.boxY + 36 + i * ROW, bw, BTN_H)),
      // Back from the question, focus returns to LEAVE.
      this.menu.items.some((it) => it.id === 'stay') ? 'leave' : undefined,
    );
  }

  protected activate(it: MenuItem): void {
    if (this.closing) return;
    switch (it.id) {
      case 'resume':
      case 'stay':
        this.back();
        break;
      case 'settings':
        sfx('ui_confirm');
        this.later(() => flow.settings());
        break;
      case 'leave':
        sfx('ui_confirm');
        this.asking = true;
        this.relayout();
        break;
      case 'go': {
        sfx('ui_confirm');
        this.closing = true;
        const game = this.game;
        this.later(() => {
          // The reading is saved as it stands, then shows what was learned.
          game?.leave();
          flow.closeOverlay();
        });
        break;
      }
    }
  }

  protected override back(): void {
    if (this.closing) return;
    sfx('ui_back');
    if (this.asking) {
      this.asking = false;
      this.relayout();
      return;
    }
    this.closing = true;
    this.later(() => flow.closeOverlay());
  }

  protected draw(r: Renderer): void {
    dim(r, 0.55);
    const w = r.width;
    drawPanel(r, BOX_X, this.boxY, w - BOX_X * 2, this.boxH);
    if (this.asking) {
      drawBigText(r, LEAVE_CONFIRM.title, w / 2, this.boxY + 12, 1, BANDS_GOLD);
      this.askRows.forEach((row, i) => {
        r.text(row, w / 2, this.boxY + 30 + i * 11, { align: 'center', color: TEXT });
      });
    } else {
      drawBigText(r, 'PAUSED', w / 2, this.boxY + 11, 2, BANDS_GOLD);
    }
    for (const it of this.menu.items) {
      drawButton(r, it, LABELS[it.id] ?? it.id, {
        focused: this.focused(it.id),
        pressed: this.pressed(it.id),
        t: this.t,
      });
    }
  }
}
