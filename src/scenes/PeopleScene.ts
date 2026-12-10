import { flow } from './flow';
import { StubScene } from './stubScene';

/** STUB (T29): the list of people, ADD, and each person's CHART, THE TWO OF YOU, EDIT, DELETE. */
export class PeopleScene extends StubScene {
  protected readonly heading = 'PEOPLE';

  protected leave(): void {
    flow.title();
  }
}
