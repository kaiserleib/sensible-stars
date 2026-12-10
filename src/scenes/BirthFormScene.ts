import { flow } from './flow';
import { StubScene } from './stubScene';

/** STUB (T29): name, date, time and place for the player or a person. `data`: `BirthFormData`. */
export class BirthFormScene extends StubScene {
  protected readonly heading = 'BIRTH DETAILS';

  protected leave(): void {
    flow.title();
  }
}
