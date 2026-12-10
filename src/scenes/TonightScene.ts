import { flow } from './flow';
import { StubScene } from './stubScene';

/** STUB (T33): Tonight's Sky: the check-in, the Moon, the transit, the affirmation, the small thing, the review. */
export class TonightScene extends StubScene {
  protected readonly heading = "TONIGHT'S SKY";

  protected leave(): void {
    flow.title();
  }
}
