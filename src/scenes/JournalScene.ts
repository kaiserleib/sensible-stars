import { flow } from './flow';
import { StubScene } from './stubScene';

/** STUB (T39): tonight's page, the last four weeks, every page, EXPORT. */
export class JournalScene extends StubScene {
  protected readonly heading = 'JOURNAL';

  protected leave(): void {
    flow.title();
  }
}
