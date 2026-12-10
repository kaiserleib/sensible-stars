import { fxModule } from '../gfx/fx';
import { cardModule } from './card';
import { cardviewModule } from './cardview';
import { hudModule } from './hud';
import { juiceModule } from './juice';
import { lessonModule } from './lesson';
import type { GameModule } from './module';
import { vesperModule } from './vesper';
import { wheelviewModule } from './wheelview';

/**
 * The simulation, in system order: the director decides what comes next, then the card
 * on screen takes the press. Headless runs (tests, bots) use exactly these and write
 * `world.input` themselves.
 */
export const SIM_MODULES: readonly GameModule[] = [lessonModule, cardModule];

/** The reading as played: presentation after the sim. There is no stick: GameScene writes `input.choice`. */
export const MODULES: readonly GameModule[] = [
  ...SIM_MODULES,
  wheelviewModule,
  vesperModule,
  cardviewModule,
  fxModule,
  juiceModule,
  hudModule,
];
