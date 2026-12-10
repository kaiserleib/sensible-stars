import { flow } from './flow';
import { StubScene } from './stubScene';

/** STUB (T30): the course path. For now it lists two readings so one can be started. */
export class CourseScene extends StubScene {
  protected readonly heading = 'THE COURSE';
  protected override readonly rows = { 'u1.1': 'LESSON U1.1', 'u1.cp': 'CHECKPOINT U1' };

  protected override choose(id: string): void {
    flow.launch({ lessonId: id });
  }

  protected leave(): void {
    flow.title();
  }
}
