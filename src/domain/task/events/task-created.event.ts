import type { TaskId } from '../value-objects/task-id.js';

export class TaskCreatedEvent {
  static readonly eventName = 'task.created';

  constructor(
    public readonly taskId: TaskId,
    public readonly autoStart: boolean = false,
  ) {}
}
