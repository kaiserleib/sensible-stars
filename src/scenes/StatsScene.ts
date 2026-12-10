import { flow } from './flow';
import { StubScene } from './stubScene';

/** STUB (T30): rank, streak, small things kept, the strength histogram, constellations. */
export class StatsScene extends StubScene {
  protected readonly heading = 'STATS';

  protected leave(): void {
    flow.title();
  }
}
