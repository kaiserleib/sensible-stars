import { flow } from './flow';
import { StubScene } from './stubScene';

/** STUB (T31): the two of you: the bi-wheel and the top five aspects. `data`: the other person's id. */
export class PairScene extends StubScene {
  protected readonly heading = 'THE TWO OF YOU';

  protected leave(): void {
    flow.people();
  }
}
