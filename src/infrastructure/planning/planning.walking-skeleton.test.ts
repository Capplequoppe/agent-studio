/**
 * Walking Skeleton Integration Test
 *
 * Verifies the core end-to-end flow of the Planning bounded context:
 * create plan -> add epic -> add work item -> mark ready -> start -> complete
 *
 * Uses in-memory repositories and real service wiring (no filesystem dependency).
 * The bridge, event listener, and orchestrator collaborate as they would in production.
 *
 * Known limitations (to be addressed in Phase 11):
 * - Uses in-memory Map-based repositories, not the real JSON persistence
 * - EventEmitter2 is constructed directly, not via NestJS DI module
 * - No NestJS Test module wiring (avoids full app bootstrap)
 * - Task execution is simulated, not run through the real agent SDK
 */
import { EventEmitter2 } from '@nestjs/event-emitter';
import { beforeEach, describe, expect, it } from 'vitest';
import type { IdentityId } from '../../domain/identity/value-objects/identity-id.js';
import { IdentityId as IdentityIdClass } from '../../domain/identity/value-objects/identity-id.js';
import type { Plan } from '../../domain/planning/plan.aggregate.js';
import type { PlanRepository } from '../../domain/planning/plan.repository.js';
import type { PlanId } from '../../domain/planning/value-objects/plan-id.js';
import type { TaskRef } from '../../domain/planning/value-objects/task-ref.js';
import type { SessionId } from '../../domain/session/value-objects/session-id.js';
import { isOk, unwrap } from '../../domain/shared/result.js';
import {
  TaskCompletedEvent,
  TaskFailedEvent,
} from '../../domain/task/events/index.js';
import type { Task } from '../../domain/task/task.aggregate.js';
import type { TaskRepository } from '../../domain/task/task.repository.js';
import type { TaskId } from '../../domain/task/value-objects/task-id.js';
import type { TaskStatusType } from '../../domain/task/value-objects/task-status.js';
import { WorkItemTaskBridgeImpl } from './bridge/work-item-task-bridge.impl.js';
import { PlanOrchestratorServiceImpl } from './plan-orchestrator.service.impl.js';
import { PlanningEventListener } from './planning-event.listener.js';

// ── In-memory repository implementations ────────────────────────────

class InMemoryPlanRepository implements PlanRepository {
  private readonly plans = new Map<string, Plan>();

  async findById(id: PlanId): Promise<Plan | null> {
    return this.plans.get(id.value) ?? null;
  }

  async findAll(): Promise<Plan[]> {
    return [...this.plans.values()];
  }

  async save(plan: Plan): Promise<void> {
    this.plans.set(plan.id.value, plan);
  }

  async delete(id: PlanId): Promise<void> {
    this.plans.delete(id.value);
  }

  async findByWorkItemTaskRef(taskRef: TaskRef): Promise<Plan | null> {
    for (const plan of this.plans.values()) {
      const workItem = plan.workItems.find(
        (wi) => wi.taskRef?.value === taskRef.value,
      );
      if (workItem) {
        return plan;
      }
    }
    return null;
  }
}

class InMemoryTaskRepository implements TaskRepository {
  private readonly tasks = new Map<string, Task>();

  async findById(id: TaskId): Promise<Task | null> {
    return this.tasks.get(id.value) ?? null;
  }

  async findByIdentityId(_identityId: IdentityId): Promise<Task[]> {
    return [...this.tasks.values()].filter(
      (t) => t.identityRef.value === _identityId.value,
    );
  }

  async findByStatus(_status: TaskStatusType): Promise<Task[]> {
    return [...this.tasks.values()].filter((t) => t.status.value === _status);
  }

  async findByIdentityIdAndStatus(
    _identityId: IdentityId,
    _status: TaskStatusType,
  ): Promise<Task[]> {
    return [...this.tasks.values()].filter(
      (t) =>
        t.identityRef.value === _identityId.value && t.status.value === _status,
    );
  }

  async findBySessionRef(_sessionId: SessionId): Promise<Task | null> {
    return null;
  }

  async findAll(): Promise<Task[]> {
    return [...this.tasks.values()];
  }

  async save(task: Task): Promise<void> {
    this.tasks.set(task.id.value, task);
  }

  async delete(id: TaskId): Promise<void> {
    this.tasks.delete(id.value);
  }
}

// ── Helpers ─────────────────────────────────────────────────────────

/** Wait for async event handlers to process */
async function flushEvents(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 50));
}

// ── Test suite ──────────────────────────────────────────────────────

describe('Planning Walking Skeleton', () => {
  let eventEmitter: EventEmitter2;
  let planRepository: InMemoryPlanRepository;
  let taskRepository: InMemoryTaskRepository;
  let bridge: WorkItemTaskBridgeImpl;
  let listener: PlanningEventListener;
  let orchestrator: PlanOrchestratorServiceImpl;
  let testIdentityId: IdentityId;

  beforeEach(() => {
    eventEmitter = new EventEmitter2();
    planRepository = new InMemoryPlanRepository();
    taskRepository = new InMemoryTaskRepository();

    bridge = new WorkItemTaskBridgeImpl(
      planRepository,
      taskRepository,
      eventEmitter,
    );

    listener = new PlanningEventListener(bridge);

    orchestrator = new PlanOrchestratorServiceImpl(
      planRepository,
      bridge,
      eventEmitter,
    );

    testIdentityId = IdentityIdClass.generate();

    // Wire event listener to EventEmitter2 (mimics @OnEvent decorator behavior)
    eventEmitter.on(TaskCompletedEvent.eventName, (event: TaskCompletedEvent) =>
      listener.handleTaskCompleted(event),
    );
    eventEmitter.on(TaskFailedEvent.eventName, (event: TaskFailedEvent) =>
      listener.handleTaskFailed(event),
    );
  });

  it('should complete full plan lifecycle: create -> add epic -> add work item -> mark ready -> start -> task completes -> work item completed', async () => {
    // 1. Create Plan
    const createResult = await orchestrator.createPlan({
      title: 'Integration Test Plan',
      description: 'A plan for testing the full lifecycle',
    });
    expect(isOk(createResult)).toBe(true);
    const plan = unwrap(createResult);
    const planId = plan.id;

    // 2. Add Epic
    const addEpicResult = await orchestrator.addEpic(planId, {
      title: 'Core Feature Epic',
      description: 'Main epic for the feature',
      order: 0,
    });
    expect(isOk(addEpicResult)).toBe(true);
    const planWithEpic = unwrap(addEpicResult);
    expect(planWithEpic.epics).toHaveLength(1);
    const firstEpic = planWithEpic.epics[0];
    expect(firstEpic).toBeDefined();
    if (!firstEpic) return;
    const epicId = firstEpic.id;

    // 3. Add WorkItem
    const addWiResult = await orchestrator.addWorkItem(planId, {
      title: 'Implement feature X',
      description: 'Implement the core feature X functionality',
      epicId: epicId.value,
      priority: 'high',
      acceptanceCriteria: ['Feature X works', 'Tests pass'],
    });
    expect(isOk(addWiResult)).toBe(true);
    const planWithWi = unwrap(addWiResult);
    expect(planWithWi.workItems).toHaveLength(1);
    const firstWorkItem = planWithWi.workItems[0];
    expect(firstWorkItem).toBeDefined();
    if (!firstWorkItem) return;
    const workItemId = firstWorkItem.id;

    // Verify initial status is draft
    expect(firstWorkItem.status.isDraft).toBe(true);

    // 4. Mark WorkItem as ready
    const readyResult = await orchestrator.markWorkItemReady(
      planId,
      workItemId,
    );
    expect(isOk(readyResult)).toBe(true);
    const planReady = unwrap(readyResult);
    const readyWi = planReady.getWorkItem(workItemId);
    expect(readyWi).toBeDefined();
    expect(readyWi?.status.isReady).toBe(true);

    // 5. Start WorkItem (creates Task via bridge, links taskRef)
    const startResult = await orchestrator.startWorkItem(
      planId,
      workItemId,
      testIdentityId,
    );
    expect(isOk(startResult)).toBe(true);
    const planStarted = unwrap(startResult);

    // Verify work item is now in_progress with a taskRef
    const startedWi = planStarted.getWorkItem(workItemId);
    expect(startedWi).toBeDefined();
    if (!startedWi) return;
    expect(startedWi.status.isInProgress).toBe(true);
    expect(startedWi.taskRef).toBeDefined();

    // Verify a Task was created in the task repository
    const tasks = await taskRepository.findAll();
    expect(tasks).toHaveLength(1);
    const createdTask = tasks[0];
    expect(createdTask).toBeDefined();
    if (!createdTask) return;
    expect(createdTask.id.value).toBe(startedWi.taskRef?.value);

    // 6. Simulate TaskCompletedEvent (as if the agent finished the task)
    const taskCompletedEvent = new TaskCompletedEvent(
      createdTask,
      'Feature X implemented successfully',
    );
    // Emit and wait for async handlers to process
    eventEmitter.emit(TaskCompletedEvent.eventName, taskCompletedEvent);
    await flushEvents();

    // 7. Verify WorkItem status transitioned to completed
    const finalPlan = await planRepository.findById(planId);
    expect(finalPlan).not.toBeNull();
    if (!finalPlan) return;
    const completedWi = finalPlan.getWorkItem(workItemId);
    expect(completedWi).toBeDefined();
    expect(completedWi?.status.isCompleted).toBe(true);
  });

  it('should handle task failure: work item transitions to failed', async () => {
    // Setup: Create plan -> add epic -> add work item -> mark ready -> start
    const createResult = await orchestrator.createPlan({
      title: 'Failure Test Plan',
      description: 'Plan to test failure handling',
    });
    const plan = unwrap(createResult);
    const planId = plan.id;

    const addEpicResult = await orchestrator.addEpic(planId, {
      title: 'Epic',
      description: 'Epic description',
      order: 0,
    });
    const epicPlan = unwrap(addEpicResult);
    const epic = epicPlan.epics[0];
    expect(epic).toBeDefined();
    if (!epic) return;
    const epicId = epic.id;

    const addWiResult = await orchestrator.addWorkItem(planId, {
      title: 'Failing Task',
      description: 'This task will fail',
      epicId: epicId.value,
    });
    const wiPlan = unwrap(addWiResult);
    const wi = wiPlan.workItems[0];
    expect(wi).toBeDefined();
    if (!wi) return;
    const workItemId = wi.id;

    await orchestrator.markWorkItemReady(planId, workItemId);

    const startResult = await orchestrator.startWorkItem(
      planId,
      workItemId,
      testIdentityId,
    );
    expect(isOk(startResult)).toBe(true);

    // Get the created task
    const tasks = await taskRepository.findAll();
    expect(tasks).toHaveLength(1);
    const createdTask = tasks[0];
    expect(createdTask).toBeDefined();
    if (!createdTask) return;

    // Simulate TaskFailedEvent
    const taskFailedEvent = new TaskFailedEvent(
      createdTask,
      'Agent execution failed: timeout',
    );
    eventEmitter.emit(TaskFailedEvent.eventName, taskFailedEvent);
    await flushEvents();

    // Verify work item transitioned to failed
    const finalPlan = await planRepository.findById(planId);
    expect(finalPlan).not.toBeNull();
    if (!finalPlan) return;
    const failedWi = finalPlan.getWorkItem(workItemId);
    expect(failedWi).toBeDefined();
    expect(failedWi?.status.isFailed).toBe(true);
  });

  it('should handle unlinked task completion gracefully (no crash)', async () => {
    // Create a plan but do not start any work items (no task linkage)
    const createResult = await orchestrator.createPlan({
      title: 'Unlinked Plan',
      description: 'Plan with no started work items',
    });
    unwrap(createResult);

    // Emit a TaskCompletedEvent for a task that is not linked to any work item
    const fakeTask = { id: { value: 'non-existent-task-id' } } as Task;
    const event = new TaskCompletedEvent(fakeTask, 'result');
    eventEmitter.emit(TaskCompletedEvent.eventName, event);
    await flushEvents();

    // Should not crash -- just a no-op
    const plans = await planRepository.findAll();
    expect(plans).toHaveLength(1);
  });

  it('should support multiple work items in the same plan independently', async () => {
    // Create plan with epic
    const createResult = await orchestrator.createPlan({
      title: 'Multi Work Item Plan',
      description: 'Plan with multiple work items',
    });
    const plan = unwrap(createResult);
    const planId = plan.id;

    const addEpicResult = await orchestrator.addEpic(planId, {
      title: 'Multi Epic',
      description: 'Epic for multiple items',
      order: 0,
    });
    const epicPlan = unwrap(addEpicResult);
    const epic = epicPlan.epics[0];
    expect(epic).toBeDefined();
    if (!epic) return;
    const epicId = epic.id;

    // Add two work items
    const addWi1Result = await orchestrator.addWorkItem(planId, {
      title: 'Work Item One',
      description: 'First work item',
      epicId: epicId.value,
    });
    const wi1Plan = unwrap(addWi1Result);
    const wi1 = wi1Plan.workItems[0];
    expect(wi1).toBeDefined();
    if (!wi1) return;
    const wi1Id = wi1.id;

    const addWi2Result = await orchestrator.addWorkItem(planId, {
      title: 'Work Item Two',
      description: 'Second work item',
      epicId: epicId.value,
    });
    const planWithBoth = unwrap(addWi2Result);
    expect(planWithBoth.workItems).toHaveLength(2);
    const wi2 = planWithBoth.workItems[1];
    expect(wi2).toBeDefined();
    if (!wi2) return;
    const wi2Id = wi2.id;

    // Mark both ready
    await orchestrator.markWorkItemReady(planId, wi1Id);
    await orchestrator.markWorkItemReady(planId, wi2Id);

    // Start both
    await orchestrator.startWorkItem(planId, wi1Id, testIdentityId);
    await orchestrator.startWorkItem(planId, wi2Id, testIdentityId);

    // Get the tasks
    const tasks = await taskRepository.findAll();
    expect(tasks).toHaveLength(2);

    // Complete only the first task
    const task1 = tasks[0];
    expect(task1).toBeDefined();
    if (!task1) return;
    eventEmitter.emit(
      TaskCompletedEvent.eventName,
      new TaskCompletedEvent(task1, 'done'),
    );
    await flushEvents();

    // Verify: first work item completed, second still in_progress
    const midPlan = await planRepository.findById(planId);
    expect(midPlan).not.toBeNull();
    if (!midPlan) return;

    // Find which work item is linked to task1
    const completedWi = midPlan.workItems.find(
      (wi) => wi.taskRef?.value === task1.id.value,
    );
    const inProgressWi = midPlan.workItems.find(
      (wi) => wi.taskRef?.value !== task1.id.value,
    );

    expect(completedWi?.status.isCompleted).toBe(true);
    expect(inProgressWi?.status.isInProgress).toBe(true);
  });
});
