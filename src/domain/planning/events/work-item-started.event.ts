import type { PlanId } from '../value-objects/plan-id.js';
import type { TaskRef } from '../value-objects/task-ref.js';
import type { WorkItemId } from '../value-objects/work-item-id.js';

export class WorkItemStartedEvent {
  static readonly eventName = 'planning.work-item.started';

  constructor(
    public readonly planId: PlanId,
    public readonly workItemId: WorkItemId,
    public readonly taskRef: TaskRef,
  ) {}
}
