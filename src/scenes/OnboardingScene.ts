import { flow } from './flow';
import { StubScene } from './stubScene';

/** STUB (T32): Vesper's two pages, then the birth form and the cast. */
export class OnboardingScene extends StubScene {
  protected readonly heading = 'WELCOME';

  protected leave(): void {
    flow.title();
  }
}
