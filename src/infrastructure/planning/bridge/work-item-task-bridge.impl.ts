import { Inject, Injectable } from '@nestjs/common';
// biome-ignore lint/style/useImportType: NestJS DI requires the actual class, not just the type
import { EventEmitter2 } from '@nestjs/event-emitter';
import type { WorkItemTaskBridge } from '../../../application/planning/work-item-task-bridge.js';
import type { IdentityId } from '../../../domain/identity/value-objects/identity-id.js';
import {
  WorkItemCompletedEvent,
  WorkItemFailedEvent,
} from '../../../domain/planning/events/index.js';
import type { PlanRepository } from '../../../domain/planning/plan.repository.js';
import type { PlanId } from '../../../domain/planning/value-objects/plan-id.js';
import { TaskRef } from '../../../domain/planning/value-objects/task-ref.js';
import type { WorkItemId } from '../../../domain/planning/value-objects/work-item-id.js';
import type { DomainError } from '../../../domain/shared/errors/domain-errors.js';
import { err, isOk, ok, type Result } from '../../../domain/shared/result.js';
import { Name } from '../../../domain/shared/value-objects/name.js';
import { TaskCreatedEvent } from '../../../domain/task/events/index.js';
import { createTask } from '../../../domain/task/task.factory.js';
import type { TaskRepository } from '../../../domain/task/task.repository.js';
import type { TaskId } from '../../../domain/task/value-objects/task-id.js';
import {
  PLAN_REPOSITORY,
  TASK_REPOSITORY,
} from '../../persistence/persistence.constants.js';

/**
 * Sanitizes a PlanTitle (which allows spaces and special chars) to a valid Name
 * (pattern: [a-zA-Z][a-zA-Z0-9_-]*) for Task creation.
 *
 * Slugification rules:
 * - Replace spaces with hyphens
 * - Remove special characters (keep only alphanumeric, underscore, hyphen)
 * - Ensure starts with a letter
 * - If result is empty or invalid, generate fallback "work-item-{shortId}"
 */
function sanitizeTitleForTask(
  title: string,
  workItemId: WorkItemId,
): Result<Name, DomainError> {
  // Replace spaces with hyphens, remove special chars
  let sanitized = title
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^a-zA-Z0-9_-]/g, '');

  // Remove leading/trailing hyphens or underscores
  sanitized = sanitized.replace(/^[-_]+|[-_]+$/g, '');

  // Ensure starts with a letter
  if (sanitized.length === 0 || !/^[a-zA-Z]/.test(sanitized)) {
    // If empty or doesn't start with letter, use fallback
    const shortId = workItemId.value.slice(-8);
    const fallback = `work-item-${shortId}`;
    return Name.create(fallback, 'title');
  }

  // Try to create Name from sanitized string
  const nameResult = Name.create(sanitized, 'title');
  if (isOk(nameResult)) {
    return nameResult;
  }

  // Fallback: use work item ID suffix (last 8 chars)
  const shortId = workItemId.value.slice(-8);
  const fallback = `work-item-${shortId}`;
  return Name.create(fallback, 'title');
}

@Injectable()
export class WorkItemTaskBridgeImpl implements WorkItemTaskBridge {
  constructor(
    @Inject(PLAN_REPOSITORY)
    private readonly planRepository: PlanRepository,
    @Inject(TASK_REPOSITORY)
    private readonly taskRepository: TaskRepository,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async startWorkItem(
    planId: PlanId,
    workItemId: WorkItemId,
    identityId: IdentityId,
  ): Promise<Result<TaskId, DomainError>> {
    // 1. Load Plan from repository
    const plan = await this.planRepository.findById(planId);
    if (!plan) {
      return err({
        type: 'EntityNotFoundError',
        message: `Plan with id "${planId.value}" not found`,
      } as DomainError);
    }

    // 2. Get WorkItem from Plan
    const workItem = plan.getWorkItem(workItemId);
    if (!workItem) {
      return err({
        type: 'EntityNotFoundError',
        message: `WorkItem with id "${workItemId.value}" not found in plan`,
      } as DomainError);
    }

    // 3. Sanitize WorkItem title for Task creation
    const nameResult = sanitizeTitleForTask(workItem.title.value, workItem.id);
    if (!isOk(nameResult)) {
      return nameResult;
    }

    // 4. Create Task using createTask factory
    const taskResult = createTask({
      title: nameResult.value.value,
      prompt: workItem.description,
      identityRef: identityId,
    });
    if (!isOk(taskResult)) {
      return taskResult;
    }

    const task = taskResult.value;

    // 5. Save Task to TaskRepository
    try {
      await this.taskRepository.save(task);
    } catch (error) {
      return err({
        type: 'PersistenceError',
        message: `Failed to save task: ${error}`,
      } as DomainError);
    }

    // 6. Update WorkItem with taskRef via Plan aggregate
    const taskRefResult = TaskRef.create(task.id.value);
    if (!isOk(taskRefResult)) {
      // PARTIAL FAILURE: Task has been created but Plan update failed
      console.error(
        `[WorkItemTaskBridge] Orphaned Task ID: ${task.id.value} - TaskRef creation failed`,
      );
      return taskRefResult;
    }

    const updateResult = plan.updateWorkItem(workItemId, (wi) =>
      wi.start(taskRefResult.value),
    );
    if (!isOk(updateResult)) {
      // PARTIAL FAILURE: Task has been created but Plan update failed
      console.error(
        `[WorkItemTaskBridge] Orphaned Task ID: ${task.id.value} - WorkItem.start() failed: ${updateResult.error.message}`,
      );
      return updateResult;
    }

    // 7. Save updated Plan
    try {
      await this.planRepository.save(updateResult.value);
    } catch (error) {
      // PARTIAL FAILURE: Task has been created but Plan save failed
      console.error(
        `[WorkItemTaskBridge] Orphaned Task ID: ${task.id.value} - Plan save failed: ${error}`,
      );
      return err({
        type: 'PersistenceError',
        message: `Failed to save plan after linking task: ${error}`,
      } as DomainError);
    }

    // 8. Emit TaskCreatedEvent with autoStart
    this.eventEmitter.emit(
      TaskCreatedEvent.eventName,
      new TaskCreatedEvent(task.id, true),
    );

    // 9. Return TaskId
    return ok(task.id);
  }

  async handleTaskCompleted(
    taskId: TaskId,
    result: string | undefined,
  ): Promise<void> {
    // 1. Find Plan by work item task ref
    const taskRefResult = TaskRef.create(taskId.value);
    if (!isOk(taskRefResult)) {
      console.error(
        `[WorkItemTaskBridge] Invalid TaskRef from TaskId: ${taskId.value}`,
      );
      return;
    }

    const plan = await this.planRepository.findByWorkItemTaskRef(
      taskRefResult.value,
    );
    if (!plan) {
      // Not all tasks are linked to work items, this is normal
      return;
    }

    // Find the work item with this task ref
    const workItem = plan.workItems.find(
      (wi) => wi.taskRef?.value === taskId.value,
    );
    if (!workItem) {
      console.error(
        `[WorkItemTaskBridge] WorkItem not found for TaskRef: ${taskId.value}`,
      );
      return;
    }

    // 2. Transition WorkItem to completed via Plan aggregate
    const updateResult = plan.updateWorkItem(workItem.id, (wi) =>
      wi.complete(),
    );
    if (!isOk(updateResult)) {
      console.error(
        `[WorkItemTaskBridge] Failed to complete WorkItem ${workItem.id.value}: ${updateResult.error.message}`,
      );
      return;
    }

    // 3. Save Plan
    try {
      await this.planRepository.save(updateResult.value);
    } catch (error) {
      console.error(
        `[WorkItemTaskBridge] Failed to save plan after completing WorkItem: ${error}`,
      );
      return;
    }

    // 4. Emit WorkItemCompletedEvent
    this.eventEmitter.emit(
      WorkItemCompletedEvent.eventName,
      new WorkItemCompletedEvent(plan.id, workItem.id, taskRefResult.value),
    );
  }

  async handleTaskFailed(
    taskId: TaskId,
    error: string | undefined,
  ): Promise<void> {
    // 1. Find Plan by work item task ref
    const taskRefResult = TaskRef.create(taskId.value);
    if (!isOk(taskRefResult)) {
      console.error(
        `[WorkItemTaskBridge] Invalid TaskRef from TaskId: ${taskId.value}`,
      );
      return;
    }

    const plan = await this.planRepository.findByWorkItemTaskRef(
      taskRefResult.value,
    );
    if (!plan) {
      // Not all tasks are linked to work items, this is normal
      return;
    }

    // Find the work item with this task ref
    const workItem = plan.workItems.find(
      (wi) => wi.taskRef?.value === taskId.value,
    );
    if (!workItem) {
      console.error(
        `[WorkItemTaskBridge] WorkItem not found for TaskRef: ${taskId.value}`,
      );
      return;
    }

    // 2. Transition WorkItem to failed via Plan aggregate
    const updateResult = plan.updateWorkItem(workItem.id, (wi) => wi.fail());
    if (!isOk(updateResult)) {
      console.error(
        `[WorkItemTaskBridge] Failed to mark WorkItem ${workItem.id.value} as failed: ${updateResult.error.message}`,
      );
      return;
    }

    // 3. Save Plan
    try {
      await this.planRepository.save(updateResult.value);
    } catch (error) {
      console.error(
        `[WorkItemTaskBridge] Failed to save plan after failing WorkItem: ${error}`,
      );
      return;
    }

    // 4. Emit WorkItemFailedEvent
    this.eventEmitter.emit(
      WorkItemFailedEvent.eventName,
      new WorkItemFailedEvent(plan.id, workItem.id, taskRefResult.value, error),
    );
  }
}
