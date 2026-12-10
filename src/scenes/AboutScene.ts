import { flow } from './flow';
import { StubScene } from './stubScene';

/** STUB (T30): what the app is and is not, where to turn, privacy, credits, version. */
export class AboutScene extends StubScene {
  protected readonly heading = 'ABOUT';

  protected leave(): void {
    flow.title();
  }
}
