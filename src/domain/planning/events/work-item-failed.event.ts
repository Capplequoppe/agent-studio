import type { PlanId } from '../value-objects/plan-id.js';
import type { TaskRef } from '../value-objects/task-ref.js';
import type { WorkItemId } from '../value-objects/work-item-id.js';

export class WorkItemFailedEvent {
  static readonly eventName = 'planning.work-item.failed';

  constructor(
    public readonly planId: PlanId,
    public readonly workItemId: WorkItemId,
    public readonly taskRef: TaskRef,
    public readonly error: string | undefined,
  ) {}
}
