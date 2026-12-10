import { playSong } from '../audio';
import { DUSK } from '../gfx/palette';
import type { Renderer } from '../gfx/renderer';
import { drawButton, drawLogo, drawSill, GAME_VERSION, MenuScene, sfx, type MenuItem } from '../ui';
import { flow } from './flow';

// STUB (T30): the scaffold's title with this app's menu. The menus ticket adds Vesper,
// the streak and rank, and the unread dot on TONIGHT'S SKY.
const LABELS: Readonly<Record<string, string>> = {
  tonight: "TONIGHT'S SKY",
  course: 'THE COURSE',
  journal: 'JOURNAL',
  chart: 'MY CHART',
  people: 'PEOPLE',
  stats: 'STATS',
  settings: 'SETTINGS',
  about: 'ABOUT',
};

const ROUTES: Readonly<Record<string, () => void>> = {
  tonight: () => flow.tonight(),
  course: () => flow.course(),
  journal: () => flow.journal(),
  chart: () => flow.chart(),
  people: () => flow.people(),
  stats: () => flow.stats(),
  about: () => flow.about(),
};

export class TitleScene extends MenuScene {
  private logoY = 0;
  private leaving = false;

  override enter(): void {
    // Before the first gesture this is remembered and starts on unlock.
    playSong('theme');
  }

  protected layout(w: number, h: number): void {
    this.logoY = Math.round(h * 0.1);
    const y0 = Math.round(h * 0.36);
    const bw = 148;
    this.menu.setItems(
      Object.keys(LABELS).map((id, i) => this.button(id, (w - bw) / 2, y0 + i * 29, bw, 24)),
    );
  }

  protected activate(it: MenuItem): void {
    if (this.leaving) return;
    sfx('ui_confirm');
    if (it.id === 'settings') {
      this.later(() => flow.settings());
      return;
    }
    const go = ROUTES[it.id];
    if (!go) return;
    this.leaving = true;
    this.later(go);
  }

  protected draw(r: Renderer): void {
    drawSill(r, this.t);
    // The logo settles into place over the first half second.
    const drop = Math.max(0, 1 - this.t / 0.5);
    drawLogo(r, r.width / 2, this.logoY - Math.round(drop * drop * 6));
    for (const it of this.menu.items) {
      drawButton(r, it, LABELS[it.id] ?? it.id, {
        focused: this.focused(it.id),
        pressed: this.pressed(it.id),
        t: this.t,
      });
    }
    r.text(`v${GAME_VERSION}`, 4, r.height - 9, { font: 'small', color: DUSK.light });
  }
}
