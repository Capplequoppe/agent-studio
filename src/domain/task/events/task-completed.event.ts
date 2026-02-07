import type { Task } from '../task.aggregate.js';

export class TaskCompletedEvent {
  static readonly eventName = 'task.completed';

  constructor(
    public readonly task: Task,
    public readonly result: string | undefined,
  ) {}
}
