import type { EventEmitter2 } from '@nestjs/event-emitter';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { IdentityId } from '../../../domain/identity/value-objects/identity-id.js';
import { Epic } from '../../../domain/planning/epic.entity.js';
import { Plan } from '../../../domain/planning/plan.aggregate.js';
import type { PlanRepository } from '../../../domain/planning/plan.repository.js';
import { EpicId } from '../../../domain/planning/value-objects/epic-id.js';
import { EpicStatus } from '../../../domain/planning/value-objects/epic-status.js';
import { PlanId } from '../../../domain/planning/value-objects/plan-id.js';
import { PlanTitle } from '../../../domain/planning/value-objects/plan-title.js';
import { SyncMetadata } from '../../../domain/planning/value-objects/sync-metadata.js';
import { TaskRef } from '../../../domain/planning/value-objects/task-ref.js';
import { WorkItemBody } from '../../../domain/planning/value-objects/work-item-body.vo.js';
import { WorkItemId } from '../../../domain/planning/value-objects/work-item-id.js';
import { WorkItemPriority } from '../../../domain/planning/value-objects/work-item-priority.js';
import { WorkItemStatus } from '../../../domain/planning/value-objects/work-item-status.js';
import { WorkItem } from '../../../domain/planning/work-item.entity.js';
import { isOk } from '../../../domain/shared/result.js';
import { TaskCreatedEvent } from '../../../domain/task/events/index.js';
import type { TaskRepository } from '../../../domain/task/task.repository.js';
import { TaskId } from '../../../domain/task/value-objects/task-id.js';
import { WorkItemTaskBridgeImpl } from './work-item-task-bridge.impl.js';

describe('WorkItemTaskBridgeImpl', () => {
  let bridge: WorkItemTaskBridgeImpl;
  let mockPlanRepository: PlanRepository;
  let mockTaskRepository: TaskRepository;
  let mockEventEmitter: EventEmitter2;
  let testPlanId: PlanId;
  let testEpicId: EpicId;
  let testWorkItemId: WorkItemId;
  let testIdentityId: IdentityId;

  beforeEach(() => {
    testPlanId = PlanId.generate();
    testEpicId = EpicId.generate();
    testWorkItemId = WorkItemId.generate();
    testIdentityId = IdentityId.generate();

    mockPlanRepository = {
      findById: vi.fn(),
      findAll: vi.fn(),
      save: vi.fn(),
      delete: vi.fn(),
      findByWorkItemTaskRef: vi.fn(),
    };

    mockTaskRepository = {
      findById: vi.fn(),
      findByIdentityId: vi.fn(),
      findByStatus: vi.fn(),
      findByIdentityIdAndStatus: vi.fn(),
      findBySessionRef: vi.fn(),
      findAll: vi.fn(),
      save: vi.fn(),
      delete: vi.fn(),
    };

    mockEventEmitter = {
      emit: vi.fn(),
    } as unknown as EventEmitter2;

    bridge = new WorkItemTaskBridgeImpl(
      mockPlanRepository,
      mockTaskRepository,
      mockEventEmitter,
    );
  });

  const createTestPlan = (
    workItemTitle = 'Test Work Item',
    workItemStatus: WorkItemStatus = WorkItemStatus.draft(),
  ): Plan => {
    const titleResult = PlanTitle.create('Test Plan');
    if (!titleResult.ok) throw new Error('Failed to create title');

    const epicTitleResult = PlanTitle.create('Test Epic');
    if (!epicTitleResult.ok) throw new Error('Failed to create epic title');

    const workItemTitleResult = PlanTitle.create(workItemTitle);
    if (!workItemTitleResult.ok)
      throw new Error('Failed to create work item title');

    const epic = Epic.create({
      id: testEpicId,
      title: epicTitleResult.value,
      description: 'Test epic',
      status: EpicStatus.active(),
      order: 0,
      parentEpicRef: undefined,
      remoteRef: undefined,
      syncMetadata: SyncMetadata.empty(),
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const bodyResult = WorkItemBody.create('Test work item description');
    if (!bodyResult.ok) throw new Error('Failed to create WorkItemBody');

    const workItem = WorkItem.create({
      id: testWorkItemId,
      title: workItemTitleResult.value,
      description: 'Test work item description',
      status: workItemStatus,
      priority: WorkItemPriority.default(),
      epicRef: testEpicId,
      taskRef: undefined,
      remoteRef: undefined,
      syncMetadata: SyncMetadata.empty(),
      acceptanceCriteria: [],
      body: bodyResult.value,
      metadata: undefined,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    return Plan.create({
      id: testPlanId,
      title: titleResult.value,
      description: 'Test plan',
      epics: [epic],
      workItems: [workItem],
      dependencies: [],
      remoteRef: undefined,
      syncMetadata: SyncMetadata.empty(),
      createdAt: new Date(),
      updatedAt: new Date(),
      version: 0,
    });
  };

  describe('startWorkItem', () => {
    it('should create task and link to work item on start', async () => {
      const plan = createTestPlan();
      const readyPlanResult = plan.updateWorkItem(testWorkItemId, (wi) =>
        wi.markReady(),
      );
      if (!readyPlanResult.ok) throw new Error('Failed to mark ready');

      vi.mocked(mockPlanRepository.findById).mockResolvedValue(
        readyPlanResult.value,
      );

      const result = await bridge.startWorkItem(
        testPlanId,
        testWorkItemId,
        testIdentityId,
      );

      expect(isOk(result)).toBe(true);
      if (!isOk(result)) return;

      // Verify task was saved
      expect(mockTaskRepository.save).toHaveBeenCalledOnce();
      const savedTask = vi.mocked(mockTaskRepository.save).mock.calls[0]?.[0];
      expect(savedTask).toBeDefined();
      expect(savedTask?.title.value).toBe('Test-Work-Item');
      expect(savedTask?.prompt.value).toBe('Test work item description');

      // Verify plan was saved with updated work item
      expect(mockPlanRepository.save).toHaveBeenCalledOnce();
      const savedPlan = vi.mocked(mockPlanRepository.save).mock.calls[0]?.[0];
      expect(savedPlan).toBeDefined();
      const updatedWorkItem = savedPlan?.getWorkItem(testWorkItemId);
      expect(updatedWorkItem?.status.value).toBe('in_progress');
      expect(updatedWorkItem?.taskRef?.value).toBe(savedTask?.id.value);
    });

    it('should emit TaskCreatedEvent with autoStart', async () => {
      const plan = createTestPlan();
      const readyPlanResult = plan.updateWorkItem(testWorkItemId, (wi) =>
        wi.markReady(),
      );
      if (!readyPlanResult.ok) throw new Error('Failed to mark ready');

      vi.mocked(mockPlanRepository.findById).mockResolvedValue(
        readyPlanResult.value,
      );

      const result = await bridge.startWorkItem(
        testPlanId,
        testWorkItemId,
        testIdentityId,
      );

      expect(isOk(result)).toBe(true);
      if (!isOk(result)) return;

      expect(mockEventEmitter.emit).toHaveBeenCalledWith(
        TaskCreatedEvent.eventName,
        expect.objectContaining({
          taskId: result.value,
          autoStart: true,
        }),
      );
    });

    it('should handle plan not found gracefully', async () => {
      vi.mocked(mockPlanRepository.findById).mockResolvedValue(null);

      const result = await bridge.startWorkItem(
        testPlanId,
        testWorkItemId,
        testIdentityId,
      );

      expect(isOk(result)).toBe(false);
      if (isOk(result)) return;
      expect(result.error.code).toBe('AGGREGATE_NOT_FOUND');
      expect(result.error.message).toContain('Plan');
    });

    it('should handle work item not found gracefully', async () => {
      const plan = createTestPlan();
      vi.mocked(mockPlanRepository.findById).mockResolvedValue(plan);

      const nonExistentId = WorkItemId.generate();
      const result = await bridge.startWorkItem(
        testPlanId,
        nonExistentId,
        testIdentityId,
      );

      expect(isOk(result)).toBe(false);
      if (isOk(result)) return;
      expect(result.error.code).toBe('AGGREGATE_NOT_FOUND');
      expect(result.error.message).toContain('WorkItem');
    });

    it('should sanitize PlanTitle to valid Name for Task creation', async () => {
      const plan = createTestPlan('Planning Bounded Context');
      const readyPlanResult = plan.updateWorkItem(testWorkItemId, (wi) =>
        wi.markReady(),
      );
      if (!readyPlanResult.ok) throw new Error('Failed to mark ready');

      vi.mocked(mockPlanRepository.findById).mockResolvedValue(
        readyPlanResult.value,
      );

      const result = await bridge.startWorkItem(
        testPlanId,
        testWorkItemId,
        testIdentityId,
      );

      expect(isOk(result)).toBe(true);
      if (!isOk(result)) return;

      const savedTask = vi.mocked(mockTaskRepository.save).mock.calls[0]?.[0];
      expect(savedTask?.title.value).toBe('Planning-Bounded-Context');
    });

    it('should generate fallback Name when title cannot be sanitized', async () => {
      const plan = createTestPlan('!@#$%^&*()');
      const readyPlanResult = plan.updateWorkItem(testWorkItemId, (wi) =>
        wi.markReady(),
      );
      if (!readyPlanResult.ok) throw new Error('Failed to mark ready');

      vi.mocked(mockPlanRepository.findById).mockResolvedValue(
        readyPlanResult.value,
      );

      const result = await bridge.startWorkItem(
        testPlanId,
        testWorkItemId,
        testIdentityId,
      );

      expect(isOk(result)).toBe(true);
      if (!isOk(result)) return;

      const savedTask = vi.mocked(mockTaskRepository.save).mock.calls[0]?.[0];
      expect(savedTask?.title.value).toMatch(/^work-item-[a-z0-9]{8}$/);
    });

    it('should log orphaned Task ID when Plan save fails after Task creation', async () => {
      const plan = createTestPlan();
      const readyPlanResult = plan.updateWorkItem(testWorkItemId, (wi) =>
        wi.markReady(),
      );
      if (!readyPlanResult.ok) throw new Error('Failed to mark ready');

      vi.mocked(mockPlanRepository.findById).mockResolvedValue(
        readyPlanResult.value,
      );
      vi.mocked(mockPlanRepository.save).mockRejectedValue(
        new Error('Database error'),
      );

      const consoleErrorSpy = vi
        .spyOn(console, 'error')
        .mockImplementation(() => {});

      const result = await bridge.startWorkItem(
        testPlanId,
        testWorkItemId,
        testIdentityId,
      );

      expect(isOk(result)).toBe(false);
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        expect.stringContaining('[WorkItemTaskBridge] Orphaned Task ID:'),
      );

      consoleErrorSpy.mockRestore();
    });
  });

  describe('handleTaskCompleted', () => {
    it('should transition work item to completed on task completion', async () => {
      const taskId = TaskId.generate();
      const taskRefResult = TaskRef.create(taskId.value);
      if (!taskRefResult.ok) throw new Error('Failed to create TaskRef');

      const plan = createTestPlan();
      const readyPlanResult = plan.updateWorkItem(testWorkItemId, (wi) =>
        wi.markReady(),
      );
      if (!readyPlanResult.ok) throw new Error('Failed to mark ready');
      const inProgressPlanResult = readyPlanResult.value.updateWorkItem(
        testWorkItemId,
        (wi) => wi.start(taskRefResult.value),
      );
      if (!inProgressPlanResult.ok)
        throw new Error('Failed to start work item');

      vi.mocked(mockPlanRepository.findByWorkItemTaskRef).mockResolvedValue(
        inProgressPlanResult.value,
      );

      await bridge.handleTaskCompleted(taskId, 'Task completed successfully');

      expect(mockPlanRepository.save).toHaveBeenCalledOnce();
      const savedPlan = vi.mocked(mockPlanRepository.save).mock.calls[0]?.[0];
      expect(savedPlan).toBeDefined();
      const updatedWorkItem = savedPlan?.getWorkItem(testWorkItemId);
      expect(updatedWorkItem?.status.value).toBe('completed');
    });

    it('should emit WorkItemCompletedEvent', async () => {
      const taskId = TaskId.generate();
      const taskRefResult = TaskRef.create(taskId.value);
      if (!taskRefResult.ok) throw new Error('Failed to create TaskRef');

      const plan = createTestPlan();
      const readyPlanResult = plan.updateWorkItem(testWorkItemId, (wi) =>
        wi.markReady(),
      );
      if (!readyPlanResult.ok) throw new Error('Failed to mark ready');
      const inProgressPlanResult = readyPlanResult.value.updateWorkItem(
        testWorkItemId,
        (wi) => wi.start(taskRefResult.value),
      );
      if (!inProgressPlanResult.ok)
        throw new Error('Failed to start work item');

      vi.mocked(mockPlanRepository.findByWorkItemTaskRef).mockResolvedValue(
        inProgressPlanResult.value,
      );

      await bridge.handleTaskCompleted(taskId, 'Task completed successfully');

      expect(mockEventEmitter.emit).toHaveBeenCalledWith(
        'planning.work-item.completed',
        expect.objectContaining({
          planId: testPlanId,
          workItemId: testWorkItemId,
          taskRef: taskRefResult.value,
        }),
      );
    });

    it('should handle plan not found gracefully', async () => {
      const taskId = TaskId.generate();
      vi.mocked(mockPlanRepository.findByWorkItemTaskRef).mockResolvedValue(
        null,
      );

      await bridge.handleTaskCompleted(taskId, 'Task completed');

      // Should not throw, just return silently
      expect(mockPlanRepository.save).not.toHaveBeenCalled();
      expect(mockEventEmitter.emit).not.toHaveBeenCalled();
    });
  });

  describe('handleTaskFailed', () => {
    it('should transition work item to failed on task failure', async () => {
      const taskId = TaskId.generate();
      const taskRefResult = TaskRef.create(taskId.value);
      if (!taskRefResult.ok) throw new Error('Failed to create TaskRef');

      const plan = createTestPlan();
      const readyPlanResult = plan.updateWorkItem(testWorkItemId, (wi) =>
        wi.markReady(),
      );
      if (!readyPlanResult.ok) throw new Error('Failed to mark ready');
      const inProgressPlanResult = readyPlanResult.value.updateWorkItem(
        testWorkItemId,
        (wi) => wi.start(taskRefResult.value),
      );
      if (!inProgressPlanResult.ok)
        throw new Error('Failed to start work item');

      vi.mocked(mockPlanRepository.findByWorkItemTaskRef).mockResolvedValue(
        inProgressPlanResult.value,
      );

      await bridge.handleTaskFailed(taskId, 'Task execution error');

      expect(mockPlanRepository.save).toHaveBeenCalledOnce();
      const savedPlan = vi.mocked(mockPlanRepository.save).mock.calls[0]?.[0];
      expect(savedPlan).toBeDefined();
      const updatedWorkItem = savedPlan?.getWorkItem(testWorkItemId);
      expect(updatedWorkItem?.status.value).toBe('failed');
    });

    it('should emit WorkItemFailedEvent', async () => {
      const taskId = TaskId.generate();
      const taskRefResult = TaskRef.create(taskId.value);
      if (!taskRefResult.ok) throw new Error('Failed to create TaskRef');

      const plan = createTestPlan();
      const readyPlanResult = plan.updateWorkItem(testWorkItemId, (wi) =>
        wi.markReady(),
      );
      if (!readyPlanResult.ok) throw new Error('Failed to mark ready');
      const inProgressPlanResult = readyPlanResult.value.updateWorkItem(
        testWorkItemId,
        (wi) => wi.start(taskRefResult.value),
      );
      if (!inProgressPlanResult.ok)
        throw new Error('Failed to start work item');

      vi.mocked(mockPlanRepository.findByWorkItemTaskRef).mockResolvedValue(
        inProgressPlanResult.value,
      );

      await bridge.handleTaskFailed(taskId, 'Task execution error');

      expect(mockEventEmitter.emit).toHaveBeenCalledWith(
        'planning.work-item.failed',
        expect.objectContaining({
          planId: testPlanId,
          workItemId: testWorkItemId,
          taskRef: taskRefResult.value,
          error: 'Task execution error',
        }),
      );
    });

    it('should handle plan not found gracefully', async () => {
      const taskId = TaskId.generate();
      vi.mocked(mockPlanRepository.findByWorkItemTaskRef).mockResolvedValue(
        null,
      );

      await bridge.handleTaskFailed(taskId, 'Task failed');

      // Should not throw, just return silently
      expect(mockPlanRepository.save).not.toHaveBeenCalled();
      expect(mockEventEmitter.emit).not.toHaveBeenCalled();
    });
  });
});
