import { playSong } from '../audio';
import type { ScenePointer } from '../engine/scene';
import type { Renderer } from '../gfx/renderer';
import { wrapText } from '../gfx/wrap';
import { openExternal } from '../platform';
import {
  BANDS_GOLD,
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
import { aboutRows, aboutSections, type AboutRow } from './aboutModel';
import { flow } from './flow';

const VIEW_X = 10;
const VIEW_TOP = 32;
const VIEW_W = 220;
const TEXT_X = 16;
const TEXT_W = 200;
const FOOTER_H = 42;
const ROW_H: Readonly<Record<AboutRow['kind'], number>> = { heading: 13, text: 10, gap: 7 };
const KEY_STEP = 30;

/**
 * Where the app is honest about itself: what is astronomy and what is tradition, what
 * it is not, where to turn, privacy, credits, the version and the privacy policy.
 */
export class AboutScene extends MenuScene {
  private readonly rows: AboutRow[] = aboutRows(aboutSections(GAME_NAME, GAME_VERSION), (text) =>
    wrapText(text, TEXT_W),
  );
  private readonly scroll = new ScrollList({ x: VIEW_X, y: VIEW_TOP, w: VIEW_W, h: 100 });
  private leaving = false;
  // Nothing ever opens over this screen, so while it is entered the wheel is its own.
  private readonly onWheel = (e: WheelEvent): void => {
    this.scroll.wheel(e.deltaY);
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

  protected layout(w: number, h: number): void {
    this.scroll.setView({ x: VIEW_X, y: VIEW_TOP, w: VIEW_W, h: h - VIEW_TOP - FOOTER_H - 4 });
    const y = h - FOOTER_H + 6;
    this.menu.setItems([
      this.button('back', 12, y, 70, 28),
      this.button('privacy', 90, y, w - 90 - 12, 28),
    ]);
  }

  override onPointer(e: ScenePointer): void {
    super.onPointer(e);
    this.scroll.pointer(e);
  }

  /** Up and down read on; left and right move between the two buttons. */
  protected override nav(dx: number, dy: number): void {
    if (dy !== 0) this.scroll.scrollBy(dy * KEY_STEP);
    else super.nav(dx, dy);
  }

  protected override tick(dt: number): void {
    this.scroll.update(dt);
  }

  protected activate(it: MenuItem): void {
    if (this.leaving) return;
    if (it.id === 'privacy') {
      sfx('ui_confirm');
      openExternal(PRIVACY_URL);
      return;
    }
    this.back();
  }

  protected override back(): void {
    if (this.leaving) return;
    this.leaving = true;
    sfx('ui_back');
    this.later(() => flow.title());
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
      else r.text(row.text, TEXT_X, y + 1, { color: TEXT });
    }
    s.end(r);
    for (const it of this.menu.items) {
      drawButton(r, it, it.id === 'back' ? 'BACK' : 'PRIVACY POLICY', {
        focused: this.focused(it.id),
        pressed: this.pressed(it.id),
        t: this.t,
      });
    }
  }
}
