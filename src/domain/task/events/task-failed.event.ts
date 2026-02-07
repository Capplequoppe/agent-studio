import type { Task } from '../task.aggregate.js';

export class TaskFailedEvent {
  static readonly eventName = 'task.failed';

  constructor(
    public readonly task: Task,
    public readonly error: string | undefined,
  ) {}
}
