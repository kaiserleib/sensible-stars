import { playSong } from '../audio';
import type { ScenePointer } from '../engine/scene';
import type { Renderer } from '../gfx/renderer';
import { wrapText } from '../gfx/wrap';
import { openExternal } from '../platform';
import {
  BANDS_GOLD,
  dim,
  drawBigText,
  drawButton,
  drawPanel,
  GAME_NAME,
  GAME_VERSION,
  GOLD,
  MenuScene,
  PRIVACY_URL,
  ScrollList,
  sfx,
  TEXT,
  type MenuItem,
} from '../ui';
import { aboutRows, aboutSections, START_OVER, startOverRows, type AboutRow } from './aboutModel';
import { flow } from './flow';
import { startOver } from './startOver';

const VIEW_X = 10;
const VIEW_TOP = 32;
const VIEW_W = 220;
const TEXT_X = 16;
const TEXT_W = 200;
const FOOTER_H = 42;
const ROW_H: Readonly<Record<AboutRow['kind'], number>> = {
  heading: 13,
  text: 10,
  gap: 7,
  action: 34,
};
const KEY_STEP = 30;
/** START OVER inside its row. */
const ACTION_X = 46;
const ACTION_W = 148;
const ACTION_H = 26;
/** Where a button that is scrolled out of view is kept, so nothing can hit it. */
const PARKED = -1000;
const ASK_X = 16;
const ASK_ROW = 34;
// Scratch: where START OVER is drawn this frame.
const drawn: MenuItem = { id: 'startover', x: ACTION_X, y: 0, w: ACTION_W, h: ACTION_H };
const wrap = (text: string): string[] => wrapText(text, TEXT_W);

/**
 * Where the app is honest about itself: what is astronomy and what is tradition, what
 * it is not, where to turn, privacy, credits, the version and the privacy policy. At the
 * very end of the text, START OVER, which asks once.
 */
export class AboutScene extends MenuScene {
  private readonly rows: AboutRow[] = [
    ...aboutRows(aboutSections(GAME_NAME, GAME_VERSION), wrap),
    ...startOverRows(wrap),
  ];
  private readonly actionRow = this.rows.findIndex((row) => row.kind === 'action');
  private readonly scroll = new ScrollList({ x: VIEW_X, y: VIEW_TOP, w: VIEW_W, h: 100 });
  /** START OVER: a menu item that travels with the text, parked while it is out of view. */
  private readonly action: MenuItem = {
    id: 'startover',
    x: ACTION_X,
    y: PARKED,
    w: ACTION_W,
    h: ACTION_H,
  };
  private leaving = false;
  /** The confirmation is up. */
  private asking = false;
  private askRows: string[] = [];
  private boxY = 0;
  private boxH = 0;
  // Nothing ever opens over this screen, so while it is entered the wheel is its own.
  private readonly onWheel = (e: WheelEvent): void => {
    if (!this.asking) this.scroll.wheel(e.deltaY);
  };

  override enter(): void {
    playSong('theme');
    this.scroll.setRows(this.rows.map((row) => ROW_H[row.kind]));
    // Scenes get no wheel events of their own.
    if (typeof window !== 'undefined') window.addEventListener('wheel', this.onWheel);
  }

  override exit(): void {
    if (typeof window !== 'undefined') window.removeEventListener('wheel', this.onWheel);
  }

  /** Only what is on screen: START OVER is listed once it has been scrolled into view. */
  override menuItems(): readonly MenuItem[] {
    return this.menu.items.filter((it) => it.y !== PARKED);
  }

  protected layout(w: number, h: number): void {
    if (this.asking) {
      const c = START_OVER.confirm;
      this.askRows = wrapText(c.body, w - ASK_X * 2 - 20);
      const top = 32 + this.askRows.length * 11 + 8;
      this.boxH = top + 2 * ASK_ROW + 6;
      this.boxY = Math.floor((h - this.boxH) / 2);
      const bw = w - ASK_X * 2 - 28;
      this.menu.setItems(
        [
          this.button('keep', ASK_X + 14, this.boxY + top, bw, 28),
          this.button('go', ASK_X + 14, this.boxY + top + ASK_ROW, bw, 28),
        ],
        'keep',
      );
      return;
    }
    this.scroll.setView({ x: VIEW_X, y: VIEW_TOP, w: VIEW_W, h: h - VIEW_TOP - FOOTER_H - 4 });
    const y = h - FOOTER_H + 6;
    this.menu.setItems(
      [
        this.button('back', 12, y, 70, 28),
        this.button('privacy', 90, y, w - 90 - 12, 28),
        this.action,
      ],
      'back',
    );
    this.follow();
  }

  /** Keeps START OVER on its row as the text scrolls; out of view it cannot be tapped. */
  private follow(): void {
    const rect = this.scroll.rowRect(this.actionRow);
    const v = this.scroll.view;
    const y = rect.y + Math.floor((rect.h - ACTION_H) / 2);
    this.action.y = y >= v.y && y + ACTION_H <= v.y + v.h ? y : PARKED;
  }

  override onPointer(e: ScenePointer): void {
    super.onPointer(e);
    if (!this.asking) this.scroll.pointer(e);
  }

  /**
   * Up and down read on; left and right move between the two buttons. At the end of the
   * text one more step down reaches START OVER, and up leaves it.
   */
  protected override nav(dx: number, dy: number): void {
    if (this.asking) {
      super.nav(dx, dy);
      return;
    }
    const onAction = this.focused('startover');
    if (dy !== 0) {
      if (onAction) {
        if (dy < 0) this.menu.focusId('back', true);
        return;
      }
      const atEnd = this.scroll.offset >= this.scroll.maxOffset - 0.5;
      if (dy > 0 && atEnd && this.action.y !== PARKED) this.menu.focusId('startover', true);
      else this.scroll.scrollBy(dy * KEY_STEP);
    } else if (onAction) this.menu.focusId('back', true);
    else super.nav(dx, dy);
  }

  protected override tick(dt: number): void {
    if (this.asking) return;
    this.scroll.update(dt);
    this.follow();
    // Focus never rests on a button that has scrolled away.
    if (this.action.y === PARKED && this.focused('startover')) this.menu.focusId('back');
  }

  protected activate(it: MenuItem): void {
    if (this.leaving) return;
    switch (it.id) {
      case 'privacy':
        sfx('ui_confirm');
        openExternal(PRIVACY_URL);
        return;
      case 'startover':
        // A drag that began on the button scrolls the text; it is not a tap.
        if (this.scroll.isDragging) return;
        sfx('ui_confirm');
        this.asking = true;
        this.relayout();
        return;
      case 'go':
        sfx('ui_confirm');
        this.leaving = true;
        // Everything: the save, and the journal, which is stored apart from it.
        void startOver();
        // There is no player any more: back to the beginning.
        this.later(() => flow.onboarding());
        return;
      default:
        this.back();
    }
  }

  protected override back(): void {
    if (this.leaving) return;
    sfx('ui_back');
    if (this.asking) {
      this.asking = false;
      this.relayout();
      return;
    }
    this.leaving = true;
    this.later(() => flow.title());
  }

  private plain(r: Renderer, it: MenuItem, label: string): void {
    drawButton(r, it, label, {
      focused: this.focused(it.id),
      pressed: this.pressed(it.id),
      t: this.t,
    });
  }

  protected draw(r: Renderer): void {
    drawBigText(r, 'ABOUT', r.width / 2, 8, 2, BANDS_GOLD);
    const s = this.scroll;
    drawPanel(r, VIEW_X - 4, VIEW_TOP - 4, VIEW_W + 8, s.view.h + 8);
    s.begin(r);
    for (let i = s.first; i >= 0 && i <= s.last; i++) {
      const row = this.rows[i];
      if (!row || row.kind === 'gap') continue;
      const y = s.rowRect(i).y;
      if (row.kind === 'heading') r.text(row.text, TEXT_X, y + 2, { color: GOLD });
      else if (row.kind === 'text') r.text(row.text, TEXT_X, y + 1, { color: TEXT });
      else {
        // Drawn on its row even while parked, so it scrolls in and out with the text.
        drawn.y = y + Math.floor((ROW_H.action - ACTION_H) / 2);
        this.plain(r, drawn, row.text);
      }
    }
    s.end(r);
    const c = START_OVER.confirm;
    if (!this.asking) {
      for (const it of this.menu.items) {
        if (it.id !== 'startover') this.plain(r, it, it.id === 'back' ? 'BACK' : 'PRIVACY POLICY');
      }
      return;
    }
    dim(r, 0.6);
    const w = r.width;
    drawPanel(r, ASK_X, this.boxY, w - ASK_X * 2, this.boxH);
    drawBigText(r, c.title, w / 2, this.boxY + 12, 1, BANDS_GOLD);
    this.askRows.forEach((row, i) => {
      r.text(row, w / 2, this.boxY + 30 + i * 11, { align: 'center', color: TEXT });
    });
    for (const it of this.menu.items) this.plain(r, it, it.id === 'keep' ? c.keep : c.go);
  }
}
