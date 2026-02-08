import type { IdentityId } from '../../domain/identity/value-objects/identity-id.js';
import type { PlanId } from '../../domain/planning/value-objects/plan-id.js';
import type { WorkItemId } from '../../domain/planning/value-objects/work-item-id.js';
import type { DomainError } from '../../domain/shared/errors/domain-errors.js';
import type { Result } from '../../domain/shared/result.js';
import type { TaskId } from '../../domain/task/value-objects/task-id.js';

export interface WorkItemTaskBridge {
  startWorkItem(
    planId: PlanId,
    workItemId: WorkItemId,
    identityId: IdentityId,
  ): Promise<Result<TaskId, DomainError>>;

  handleTaskCompleted(
    taskId: TaskId,
    result: string | undefined,
  ): Promise<void>;

  handleTaskFailed(taskId: TaskId, error: string | undefined): Promise<void>;
}
