import { flow, type PageData } from './flow';
import { StubScene } from './stubScene';

/** STUB (T39): writing a night's page: the breathing, the weather inside, the prompt, the page. */
export class PageScene extends StubScene {
  protected readonly heading = "TONIGHT'S PAGE";
  private data: PageData = {};

  override enter(data?: unknown): void {
    this.data = (data ?? {}) as PageData;
  }

  protected leave(): void {
    if (this.data.onDone) this.data.onDone();
    else flow.journal();
  }
}
