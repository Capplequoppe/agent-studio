import type { PlanId } from '../value-objects/plan-id.js';
import type { TaskRef } from '../value-objects/task-ref.js';
import type { WorkItemId } from '../value-objects/work-item-id.js';

export class WorkItemCompletedEvent {
  static readonly eventName = 'planning.work-item.completed';

  constructor(
    public readonly planId: PlanId,
    public readonly workItemId: WorkItemId,
    public readonly taskRef: TaskRef,
  ) {}
}
