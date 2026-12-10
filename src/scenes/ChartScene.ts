import { flow } from './flow';
import { StubScene } from './stubScene';

/** STUB (T31): the large wheel, the placements list and the aspects page. `data`: the person id (default 0). */
export class ChartScene extends StubScene {
  protected readonly heading = 'MY CHART';

  protected leave(): void {
    flow.title();
  }
}
