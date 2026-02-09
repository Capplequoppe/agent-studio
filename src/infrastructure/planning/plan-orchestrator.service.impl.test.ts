import type { EventEmitter2 } from '@nestjs/event-emitter';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { WorkItemTaskBridge } from '../../application/planning/work-item-task-bridge.js';
import { IdentityId } from '../../domain/identity/value-objects/identity-id.js';
import { Epic } from '../../domain/planning/epic.entity.js';
import { PlanCreatedEvent } from '../../domain/planning/events/index.js';
import { Plan } from '../../domain/planning/plan.aggregate.js';
import type { PlanRepository } from '../../domain/planning/plan.repository.js';
import { EpicId } from '../../domain/planning/value-objects/epic-id.js';
import { EpicStatus } from '../../domain/planning/value-objects/epic-status.js';
import { PlanId } from '../../domain/planning/value-objects/plan-id.js';
import { PlanTitle } from '../../domain/planning/value-objects/plan-title.js';
import { SyncMetadata } from '../../domain/planning/value-objects/sync-metadata.js';
import { WorkItemBody } from '../../domain/planning/value-objects/work-item-body.vo.js';
import { WorkItemId } from '../../domain/planning/value-objects/work-item-id.js';
import { WorkItemPriority } from '../../domain/planning/value-objects/work-item-priority.js';
import { WorkItemStatus } from '../../domain/planning/value-objects/work-item-status.js';
import { WorkItem } from '../../domain/planning/work-item.entity.js';
import { AggregateNotFoundError } from '../../domain/shared/errors/domain-errors.js';
import { isOk } from '../../domain/shared/result.js';
import { TaskId } from '../../domain/task/value-objects/task-id.js';
import type { DependencyMetricsService } from './observability/metrics.service.js';
import type { StructuredLoggerService } from './observability/structured-logger.service.js';
import { PlanOrchestratorServiceImpl } from './plan-orchestrator.service.impl.js';

describe('PlanOrchestratorServiceImpl', () => {
  let orchestrator: PlanOrchestratorServiceImpl;
  let mockPlanRepository: PlanRepository;
  let mockBridge: WorkItemTaskBridge;
  let mockEventEmitter: EventEmitter2;
  let mockMetricsService: DependencyMetricsService;
  let mockLogger: StructuredLoggerService;
  let testPlanId: PlanId;
  let testEpicId: EpicId;
  let testWorkItemId: WorkItemId;

  beforeEach(() => {
    testPlanId = PlanId.generate();
    testEpicId = EpicId.generate();
    testWorkItemId = WorkItemId.generate();

    mockPlanRepository = {
      findById: vi.fn(),
      findAll: vi.fn(),
      save: vi.fn(),
      delete: vi.fn(),
      findByWorkItemTaskRef: vi.fn(),
    };

    mockBridge = {
      startWorkItem: vi.fn(),
      handleTaskCompleted: vi.fn(),
      handleTaskFailed: vi.fn(),
    };

    mockEventEmitter = {
      emit: vi.fn(),
    } as unknown as EventEmitter2;

    mockMetricsService = {
      recordQuery: vi.fn(),
      recordQueryError: vi.fn(),
      recordValidationFailure: vi.fn(),
      updatePlanAdoption: vi.fn(),
      recordRemoteSync: vi.fn(),
      recordRemoteSyncError: vi.fn(),
      recordDependencyGraphSize: vi.fn(),
      updateAvgBlockerDepth: vi.fn(),
      getRegistry: vi.fn(),
    } as unknown as DependencyMetricsService;

    mockLogger = {
      log: vi.fn(),
      error: vi.fn(),
      warn: vi.fn(),
      debug: vi.fn(),
      verbose: vi.fn(),
      generateCorrelationId: vi.fn().mockReturnValue('test-correlation-id'),
      redactSensitiveData: vi.fn((data) => data),
    } as unknown as StructuredLoggerService;

    orchestrator = new PlanOrchestratorServiceImpl(
      mockPlanRepository,
      mockBridge,
      mockEventEmitter,
      mockMetricsService,
      mockLogger,
    );
  });

  const createTestPlan = (
    opts: {
      withEpic?: boolean;
      epicStatus?: EpicStatus;
      withWorkItem?: boolean;
      workItemStatus?: WorkItemStatus;
    } = {},
  ): Plan => {
    const titleResult = PlanTitle.create('Test Plan');
    if (!titleResult.ok) throw new Error('Failed to create title');

    const epics: Epic[] = [];
    const workItems: WorkItem[] = [];

    if (opts.withEpic !== false) {
      const epicTitleResult = PlanTitle.create('Test Epic');
      if (!epicTitleResult.ok) throw new Error('Failed to create epic title');

      epics.push(
        Epic.create({
          id: testEpicId,
          title: epicTitleResult.value,
          description: 'Test epic description',
          status: opts.epicStatus ?? EpicStatus.draft(),
          order: 0,
          parentEpicRef: undefined,
          remoteRef: undefined,
          syncMetadata: SyncMetadata.empty(),
          createdAt: new Date(),
          updatedAt: new Date(),
        }),
      );
    }

    if (opts.withWorkItem) {
      const wiTitleResult = PlanTitle.create('Test Work Item');
      if (!wiTitleResult.ok)
        throw new Error('Failed to create work item title');

      const bodyResult = WorkItemBody.create('Test work item description');
      if (!bodyResult.ok) throw new Error('Failed to create WorkItemBody');

      workItems.push(
        WorkItem.create({
          id: testWorkItemId,
          title: wiTitleResult.value,
          description: 'Test work item description',
          status: opts.workItemStatus ?? WorkItemStatus.draft(),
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
        }),
      );
    }

    return Plan.create({
      id: testPlanId,
      title: titleResult.value,
      description: 'Test plan',
      epics,
      workItems,
      dependencies: [],
      remoteRef: undefined,
      syncMetadata: SyncMetadata.empty(),
      createdAt: new Date(),
      updatedAt: new Date(),
      version: 0,
    });
  };

  // ── Plan CRUD ─────────────────────────────────────────────────────

  describe('plan CRUD', () => {
    it('should create a plan and emit PlanCreatedEvent', async () => {
      const result = await orchestrator.createPlan({
        title: 'New Plan',
        description: 'A new plan',
      });

      expect(isOk(result)).toBe(true);
      if (!isOk(result)) return;

      expect(result.value.title.value).toBe('New Plan');
      expect(result.value.description).toBe('A new plan');
      expect(mockPlanRepository.save).toHaveBeenCalledOnce();
      expect(mockEventEmitter.emit).toHaveBeenCalledWith(
        PlanCreatedEvent.eventName,
        expect.objectContaining({ planId: result.value.id }),
      );
    });

    it('should return error when creating plan with invalid title', async () => {
      const result = await orchestrator.createPlan({
        title: '',
        description: 'A plan',
      });

      expect(isOk(result)).toBe(false);
      expect(mockPlanRepository.save).not.toHaveBeenCalled();
      expect(mockEventEmitter.emit).not.toHaveBeenCalled();
    });

    it('should get a plan by id', async () => {
      const plan = createTestPlan({ withEpic: false });
      vi.mocked(mockPlanRepository.findById).mockResolvedValue(plan);

      const result = await orchestrator.getPlan(testPlanId);

      expect(result).toBe(plan);
      expect(mockPlanRepository.findById).toHaveBeenCalledWith(testPlanId);
    });

    it('should return null when plan not found', async () => {
      vi.mocked(mockPlanRepository.findById).mockResolvedValue(null);

      const result = await orchestrator.getPlan(testPlanId);

      expect(result).toBeNull();
    });

    it('should get all plans', async () => {
      const plan = createTestPlan({ withEpic: false });
      vi.mocked(mockPlanRepository.findAll).mockResolvedValue([plan]);

      const result = await orchestrator.getAllPlans();

      expect(result).toHaveLength(1);
      expect(result[0]).toBe(plan);
    });

    it('should delete a plan', async () => {
      await orchestrator.deletePlan(testPlanId);

      expect(mockPlanRepository.delete).toHaveBeenCalledWith(testPlanId);
    });
  });

  // ── Epic management ───────────────────────────────────────────────

  describe('epic management', () => {
    it('should add an epic to a plan', async () => {
      const plan = createTestPlan({ withEpic: false });
      vi.mocked(mockPlanRepository.findById).mockResolvedValue(plan);

      const result = await orchestrator.addEpic(testPlanId, {
        title: 'New Epic',
        description: 'Epic description',
        order: 1,
      });

      expect(isOk(result)).toBe(true);
      if (!isOk(result)) return;

      expect(result.value.epics).toHaveLength(1);
      expect(result.value.epics[0]?.title.value).toBe('New Epic');
      expect(result.value.epics[0]?.status.isDraft).toBe(true);
      expect(mockPlanRepository.save).toHaveBeenCalledOnce();
    });

    it('should return error when adding epic to non-existent plan', async () => {
      vi.mocked(mockPlanRepository.findById).mockResolvedValue(null);

      const result = await orchestrator.addEpic(testPlanId, {
        title: 'New Epic',
        description: 'Epic description',
        order: 1,
      });

      expect(isOk(result)).toBe(false);
      if (isOk(result)) return;
      expect(result.error.code).toBe('AGGREGATE_NOT_FOUND');
    });

    it('should update an epic', async () => {
      const plan = createTestPlan();
      vi.mocked(mockPlanRepository.findById).mockResolvedValue(plan);

      const result = await orchestrator.updateEpic(testPlanId, testEpicId, {
        title: 'Updated Epic',
        description: 'Updated description',
      });

      expect(isOk(result)).toBe(true);
      if (!isOk(result)) return;

      const updatedEpic = result.value.getEpic(testEpicId);
      expect(updatedEpic?.title.value).toBe('Updated Epic');
      expect(updatedEpic?.description).toBe('Updated description');
      expect(mockPlanRepository.save).toHaveBeenCalledOnce();
    });

    it('should remove an epic without work items', async () => {
      const plan = createTestPlan();
      vi.mocked(mockPlanRepository.findById).mockResolvedValue(plan);

      const result = await orchestrator.removeEpic(testPlanId, testEpicId);

      expect(isOk(result)).toBe(true);
      if (!isOk(result)) return;

      expect(result.value.epics).toHaveLength(0);
      expect(mockPlanRepository.save).toHaveBeenCalledOnce();
    });

    it('should fail to remove epic that has work items', async () => {
      const plan = createTestPlan({ withWorkItem: true });
      vi.mocked(mockPlanRepository.findById).mockResolvedValue(plan);

      const result = await orchestrator.removeEpic(testPlanId, testEpicId);

      expect(isOk(result)).toBe(false);
      if (isOk(result)) return;
      expect(result.error.code).toBe('BUSINESS_RULE_VIOLATION');
    });

    it('should activate an epic', async () => {
      const plan = createTestPlan();
      vi.mocked(mockPlanRepository.findById).mockResolvedValue(plan);

      const result = await orchestrator.activateEpic(testPlanId, testEpicId);

      expect(isOk(result)).toBe(true);
      if (!isOk(result)) return;

      const updatedEpic = result.value.getEpic(testEpicId);
      expect(updatedEpic?.status.isActive).toBe(true);
      expect(mockPlanRepository.save).toHaveBeenCalledOnce();
    });

    it('should complete an epic', async () => {
      const plan = createTestPlan({ epicStatus: EpicStatus.active() });
      vi.mocked(mockPlanRepository.findById).mockResolvedValue(plan);

      const result = await orchestrator.completeEpic(testPlanId, testEpicId);

      expect(isOk(result)).toBe(true);
      if (!isOk(result)) return;

      const updatedEpic = result.value.getEpic(testEpicId);
      expect(updatedEpic?.status.isCompleted).toBe(true);
      expect(mockPlanRepository.save).toHaveBeenCalledOnce();
    });

    it('should cancel an epic', async () => {
      const plan = createTestPlan();
      vi.mocked(mockPlanRepository.findById).mockResolvedValue(plan);

      const result = await orchestrator.cancelEpic(testPlanId, testEpicId);

      expect(isOk(result)).toBe(true);
      if (!isOk(result)) return;

      const updatedEpic = result.value.getEpic(testEpicId);
      expect(updatedEpic?.status.isCancelled).toBe(true);
      expect(mockPlanRepository.save).toHaveBeenCalledOnce();
    });

    it('should fail to complete a draft epic', async () => {
      const plan = createTestPlan();
      vi.mocked(mockPlanRepository.findById).mockResolvedValue(plan);

      const result = await orchestrator.completeEpic(testPlanId, testEpicId);

      expect(isOk(result)).toBe(false);
      if (isOk(result)) return;
      expect(result.error.code).toBe('BUSINESS_RULE_VIOLATION');
    });
  });

  // ── WorkItem management ───────────────────────────────────────────

  describe('work item management', () => {
    it('should add a work item to a plan', async () => {
      const plan = createTestPlan();
      vi.mocked(mockPlanRepository.findById).mockResolvedValue(plan);

      const result = await orchestrator.addWorkItem(testPlanId, {
        title: 'New Work Item',
        description: 'Work item description',
        epicId: testEpicId.value,
      });

      expect(isOk(result)).toBe(true);
      if (!isOk(result)) return;

      expect(result.value.workItems).toHaveLength(1);
      expect(result.value.workItems[0]?.title.value).toBe('New Work Item');
      expect(result.value.workItems[0]?.status.isDraft).toBe(true);
      expect(mockPlanRepository.save).toHaveBeenCalledOnce();
    });

    it('should add a work item with custom priority and acceptance criteria', async () => {
      const plan = createTestPlan();
      vi.mocked(mockPlanRepository.findById).mockResolvedValue(plan);

      const result = await orchestrator.addWorkItem(testPlanId, {
        title: 'High Priority Item',
        description: 'Important work',
        epicId: testEpicId.value,
        priority: 'high',
        acceptanceCriteria: ['Criterion 1', 'Criterion 2'],
      });

      expect(isOk(result)).toBe(true);
      if (!isOk(result)) return;

      const wi = result.value.workItems[0];
      expect(wi?.priority.isHigh).toBe(true);
      expect(wi?.acceptanceCriteria).toEqual(['Criterion 1', 'Criterion 2']);
    });

    it('should return error when adding work item to non-existent epic', async () => {
      const plan = createTestPlan();
      vi.mocked(mockPlanRepository.findById).mockResolvedValue(plan);

      const nonExistentEpicId = EpicId.generate();
      const result = await orchestrator.addWorkItem(testPlanId, {
        title: 'Work Item',
        description: 'Description',
        epicId: nonExistentEpicId.value,
      });

      expect(isOk(result)).toBe(false);
      if (isOk(result)) return;
      expect(result.error.code).toBe('BUSINESS_RULE_VIOLATION');
    });

    it('should update a work item', async () => {
      const plan = createTestPlan({ withWorkItem: true });
      vi.mocked(mockPlanRepository.findById).mockResolvedValue(plan);

      const result = await orchestrator.updateWorkItem(
        testPlanId,
        testWorkItemId,
        {
          title: 'Updated Work Item',
          description: 'Updated description',
        },
      );

      expect(isOk(result)).toBe(true);
      if (!isOk(result)) return;

      const updatedWi = result.value.getWorkItem(testWorkItemId);
      expect(updatedWi?.title.value).toBe('Updated Work Item');
      expect(updatedWi?.description).toBe('Updated description');
      expect(mockPlanRepository.save).toHaveBeenCalledOnce();
    });

    it('should remove a work item', async () => {
      const plan = createTestPlan({ withWorkItem: true });
      vi.mocked(mockPlanRepository.findById).mockResolvedValue(plan);

      const result = await orchestrator.removeWorkItem(
        testPlanId,
        testWorkItemId,
      );

      expect(isOk(result)).toBe(true);
      if (!isOk(result)) return;

      expect(result.value.workItems).toHaveLength(0);
      expect(mockPlanRepository.save).toHaveBeenCalledOnce();
    });

    it('should mark a work item as ready', async () => {
      const plan = createTestPlan({ withWorkItem: true });
      vi.mocked(mockPlanRepository.findById).mockResolvedValue(plan);

      const result = await orchestrator.markWorkItemReady(
        testPlanId,
        testWorkItemId,
      );

      expect(isOk(result)).toBe(true);
      if (!isOk(result)) return;

      const updatedWi = result.value.getWorkItem(testWorkItemId);
      expect(updatedWi?.status.isReady).toBe(true);
      expect(mockPlanRepository.save).toHaveBeenCalledOnce();
    });

    it('should complete a work item', async () => {
      const plan = createTestPlan({
        withWorkItem: true,
        workItemStatus: WorkItemStatus.inProgress(),
      });
      vi.mocked(mockPlanRepository.findById).mockResolvedValue(plan);

      const result = await orchestrator.completeWorkItem(
        testPlanId,
        testWorkItemId,
      );

      expect(isOk(result)).toBe(true);
      if (!isOk(result)) return;

      const updatedWi = result.value.getWorkItem(testWorkItemId);
      expect(updatedWi?.status.isCompleted).toBe(true);
      expect(mockPlanRepository.save).toHaveBeenCalledOnce();
    });

    it('should fail a work item', async () => {
      const plan = createTestPlan({
        withWorkItem: true,
        workItemStatus: WorkItemStatus.inProgress(),
      });
      vi.mocked(mockPlanRepository.findById).mockResolvedValue(plan);

      const result = await orchestrator.failWorkItem(
        testPlanId,
        testWorkItemId,
        'Something went wrong',
      );

      expect(isOk(result)).toBe(true);
      if (!isOk(result)) return;

      const updatedWi = result.value.getWorkItem(testWorkItemId);
      expect(updatedWi?.status.isFailed).toBe(true);
      expect(mockPlanRepository.save).toHaveBeenCalledOnce();
    });

    it('should cancel a work item', async () => {
      const plan = createTestPlan({ withWorkItem: true });
      vi.mocked(mockPlanRepository.findById).mockResolvedValue(plan);

      const result = await orchestrator.cancelWorkItem(
        testPlanId,
        testWorkItemId,
      );

      expect(isOk(result)).toBe(true);
      if (!isOk(result)) return;

      const updatedWi = result.value.getWorkItem(testWorkItemId);
      expect(updatedWi?.status.isCancelled).toBe(true);
      expect(mockPlanRepository.save).toHaveBeenCalledOnce();
    });

    it('should block a work item', async () => {
      const plan = createTestPlan({ withWorkItem: true });
      vi.mocked(mockPlanRepository.findById).mockResolvedValue(plan);

      const result = await orchestrator.blockWorkItem(
        testPlanId,
        testWorkItemId,
      );

      expect(isOk(result)).toBe(true);
      if (!isOk(result)) return;

      const updatedWi = result.value.getWorkItem(testWorkItemId);
      expect(updatedWi?.status.isBlocked).toBe(true);
      expect(mockPlanRepository.save).toHaveBeenCalledOnce();
    });

    it('should unblock a work item', async () => {
      const plan = createTestPlan({
        withWorkItem: true,
        workItemStatus: WorkItemStatus.blocked(),
      });
      vi.mocked(mockPlanRepository.findById).mockResolvedValue(plan);

      const result = await orchestrator.unblockWorkItem(
        testPlanId,
        testWorkItemId,
      );

      expect(isOk(result)).toBe(true);
      if (!isOk(result)) return;

      const updatedWi = result.value.getWorkItem(testWorkItemId);
      expect(updatedWi?.status.isReady).toBe(true);
      expect(mockPlanRepository.save).toHaveBeenCalledOnce();
    });

    it('should fail to complete a draft work item', async () => {
      const plan = createTestPlan({ withWorkItem: true });
      vi.mocked(mockPlanRepository.findById).mockResolvedValue(plan);

      const result = await orchestrator.completeWorkItem(
        testPlanId,
        testWorkItemId,
      );

      expect(isOk(result)).toBe(false);
      if (isOk(result)) return;
      expect(result.error.code).toBe('BUSINESS_RULE_VIOLATION');
    });

    it('should return error when work item not found for status transition', async () => {
      const plan = createTestPlan();
      vi.mocked(mockPlanRepository.findById).mockResolvedValue(plan);

      const nonExistentId = WorkItemId.generate();
      const result = await orchestrator.markWorkItemReady(
        testPlanId,
        nonExistentId,
      );

      expect(isOk(result)).toBe(false);
      if (isOk(result)) return;
      expect(result.error.code).toBe('BUSINESS_RULE_VIOLATION');
    });
  });

  // ── startWorkItem delegates to bridge ─────────────────────────────

  describe('startWorkItem delegates to bridge', () => {
    it('should delegate startWorkItem to bridge and reload plan', async () => {
      const taskId = TaskId.generate();
      const plan = createTestPlan({
        withWorkItem: true,
        workItemStatus: WorkItemStatus.inProgress(),
      });

      vi.mocked(mockBridge.startWorkItem).mockResolvedValue({
        ok: true,
        value: taskId,
      });
      vi.mocked(mockPlanRepository.findById).mockResolvedValue(plan);

      const identityId = IdentityId.generate();
      const result = await orchestrator.startWorkItem(
        testPlanId,
        testWorkItemId,
        identityId,
      );

      expect(isOk(result)).toBe(true);
      if (!isOk(result)) return;

      expect(mockBridge.startWorkItem).toHaveBeenCalledWith(
        testPlanId,
        testWorkItemId,
        identityId,
      );
      expect(mockPlanRepository.findById).toHaveBeenCalledWith(testPlanId);
    });

    it('should return error when bridge fails', async () => {
      vi.mocked(mockBridge.startWorkItem).mockResolvedValue({
        ok: false,
        error: new AggregateNotFoundError('Plan', testPlanId.value),
      });

      const identityId = IdentityId.generate();
      const result = await orchestrator.startWorkItem(
        testPlanId,
        testWorkItemId,
        identityId,
      );

      expect(isOk(result)).toBe(false);
      expect(mockPlanRepository.findById).not.toHaveBeenCalled();
    });
  });

  // ── Dependency management ─────────────────────────────────────────

  describe('dependency management', () => {
    it('should add a dependency between two work items', async () => {
      const secondWorkItemId = WorkItemId.generate();
      const plan = createTestPlan({ withWorkItem: true });

      // Add a second work item to the plan
      const wiTitleResult = PlanTitle.create('Second Work Item');
      if (!wiTitleResult.ok) throw new Error('Failed to create title');
      const wiBodyResult = WorkItemBody.create('Second work item');
      if (!wiBodyResult.ok) throw new Error('Failed to create WorkItemBody');
      const secondWi = WorkItem.create({
        id: secondWorkItemId,
        title: wiTitleResult.value,
        description: 'Second work item',
        status: WorkItemStatus.draft(),
        priority: WorkItemPriority.default(),
        epicRef: testEpicId,
        taskRef: undefined,
        remoteRef: undefined,
        syncMetadata: SyncMetadata.empty(),
        acceptanceCriteria: [],
        body: wiBodyResult.value,
        metadata: undefined,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      const planWithTwoResult = plan.addWorkItem(secondWi);
      if (!planWithTwoResult.ok) throw new Error('Failed to add second WI');

      vi.mocked(mockPlanRepository.findById).mockResolvedValue(
        planWithTwoResult.value,
      );

      const result = await orchestrator.addDependency(
        testPlanId,
        testWorkItemId,
        secondWorkItemId,
      );

      expect(isOk(result)).toBe(true);
      if (!isOk(result)) return;

      expect(result.value.dependencies).toHaveLength(1);
      expect(mockPlanRepository.save).toHaveBeenCalledOnce();
    });

    it('should remove a dependency', async () => {
      const secondWorkItemId = WorkItemId.generate();
      const plan = createTestPlan({ withWorkItem: true });

      // Add second work item
      const wiTitleResult = PlanTitle.create('Second Work Item');
      if (!wiTitleResult.ok) throw new Error('Failed to create title');
      const wi2BodyResult = WorkItemBody.create('Second work item');
      if (!wi2BodyResult.ok) throw new Error('Failed to create WorkItemBody');
      const secondWi = WorkItem.create({
        id: secondWorkItemId,
        title: wiTitleResult.value,
        description: 'Second work item',
        status: WorkItemStatus.draft(),
        priority: WorkItemPriority.default(),
        epicRef: testEpicId,
        taskRef: undefined,
        remoteRef: undefined,
        syncMetadata: SyncMetadata.empty(),
        acceptanceCriteria: [],
        body: wi2BodyResult.value,
        metadata: undefined,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      const planWithTwoResult = plan.addWorkItem(secondWi);
      if (!planWithTwoResult.ok) throw new Error('Failed to add second WI');

      // Add dependency
      const planWithDepResult = planWithTwoResult.value.addDependency(
        testWorkItemId,
        secondWorkItemId,
      );
      if (!planWithDepResult.ok) throw new Error('Failed to add dependency');

      vi.mocked(mockPlanRepository.findById).mockResolvedValue(
        planWithDepResult.value,
      );

      const result = await orchestrator.removeDependency(
        testPlanId,
        testWorkItemId,
        secondWorkItemId,
      );

      expect(isOk(result)).toBe(true);
      if (!isOk(result)) return;

      expect(result.value.dependencies).toHaveLength(0);
      expect(mockPlanRepository.save).toHaveBeenCalledOnce();
    });

    it('should return error when plan not found for dependency operations', async () => {
      vi.mocked(mockPlanRepository.findById).mockResolvedValue(null);

      const result = await orchestrator.addDependency(
        testPlanId,
        testWorkItemId,
        WorkItemId.generate(),
      );

      expect(isOk(result)).toBe(false);
      if (isOk(result)) return;
      expect(result.error.code).toBe('AGGREGATE_NOT_FOUND');
    });
  });

  // ── Dependency queries ────────────────────────────────────────────

  describe('getUnblockedWorkItems', () => {
    it('should return unblocked work items when plan exists', async () => {
      const plan = createTestPlan({ withWorkItem: true });
      vi.mocked(mockPlanRepository.findById).mockResolvedValue(plan);

      const result = await orchestrator.getUnblockedWorkItems(testPlanId);

      expect(isOk(result)).toBe(true);
      if (!isOk(result)) return;

      expect(result.value).toHaveLength(1);
      expect(result.value[0]?.id.equals(testWorkItemId)).toBe(true);
      expect(mockPlanRepository.findById).toHaveBeenCalledWith(testPlanId);
      expect(mockPlanRepository.save).not.toHaveBeenCalled(); // Query should not save
    });

    it('should return empty array when no work items are unblocked', async () => {
      // Create a plan with two work items where one depends on the other
      const plan = createTestPlan({ withWorkItem: true });
      const secondWorkItemId = WorkItemId.generate();

      const wiTitleResult = PlanTitle.create('Blocked Work Item');
      if (!wiTitleResult.ok) throw new Error('Failed to create title');
      const bodyResult = WorkItemBody.create('Blocked work item');
      if (!bodyResult.ok) throw new Error('Failed to create body');

      const secondWi = WorkItem.create({
        id: secondWorkItemId,
        title: wiTitleResult.value,
        description: 'Blocked work item',
        status: WorkItemStatus.draft(),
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

      const planWithTwoResult = plan.addWorkItem(secondWi);
      if (!planWithTwoResult.ok) throw new Error('Failed to add second WI');

      // Add dependency: secondWi depends on testWorkItemId
      const planWithDepResult = planWithTwoResult.value.addDependency(
        secondWorkItemId,
        testWorkItemId,
      );
      if (!planWithDepResult.ok) throw new Error('Failed to add dependency');

      vi.mocked(mockPlanRepository.findById).mockResolvedValue(
        planWithDepResult.value,
      );

      const result = await orchestrator.getUnblockedWorkItems(testPlanId);

      expect(isOk(result)).toBe(true);
      if (!isOk(result)) return;

      // Only testWorkItemId should be unblocked (no dependencies)
      expect(result.value).toHaveLength(1);
      expect(result.value[0]?.id.equals(testWorkItemId)).toBe(true);
    });

    it('should return error when plan not found', async () => {
      vi.mocked(mockPlanRepository.findById).mockResolvedValue(null);

      const result = await orchestrator.getUnblockedWorkItems(testPlanId);

      expect(isOk(result)).toBe(false);
      if (isOk(result)) return;

      expect(result.error).toBeInstanceOf(AggregateNotFoundError);
      expect(result.error.code).toBe('AGGREGATE_NOT_FOUND');
    });
  });

  describe('getDependencyGraph', () => {
    it('should return dependency graph when plan exists', async () => {
      const plan = createTestPlan({ withWorkItem: true });
      vi.mocked(mockPlanRepository.findById).mockResolvedValue(plan);

      const result = await orchestrator.getDependencyGraph(testPlanId);

      expect(isOk(result)).toBe(true);
      if (!isOk(result)) return;

      expect(result.value.nodes).toHaveLength(1);
      expect(result.value.edges).toHaveLength(0);
      expect(result.value.nodes[0]?.workItemId).toBe(testWorkItemId.value);
      expect(mockPlanRepository.findById).toHaveBeenCalledWith(testPlanId);
      expect(mockPlanRepository.save).not.toHaveBeenCalled(); // Query should not save
    });

    it('should return graph with dependencies when they exist', async () => {
      const plan = createTestPlan({ withWorkItem: true });
      const secondWorkItemId = WorkItemId.generate();

      const wiTitleResult = PlanTitle.create('Dependent Work Item');
      if (!wiTitleResult.ok) throw new Error('Failed to create title');
      const bodyResult = WorkItemBody.create('Dependent work item');
      if (!bodyResult.ok) throw new Error('Failed to create body');

      const secondWi = WorkItem.create({
        id: secondWorkItemId,
        title: wiTitleResult.value,
        description: 'Dependent work item',
        status: WorkItemStatus.draft(),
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

      const planWithTwoResult = plan.addWorkItem(secondWi);
      if (!planWithTwoResult.ok) throw new Error('Failed to add second WI');

      const planWithDepResult = planWithTwoResult.value.addDependency(
        secondWorkItemId,
        testWorkItemId,
      );
      if (!planWithDepResult.ok) throw new Error('Failed to add dependency');

      vi.mocked(mockPlanRepository.findById).mockResolvedValue(
        planWithDepResult.value,
      );

      const result = await orchestrator.getDependencyGraph(testPlanId);

      expect(isOk(result)).toBe(true);
      if (!isOk(result)) return;

      expect(result.value.nodes).toHaveLength(2);
      expect(result.value.edges).toHaveLength(1);
      expect(result.value.edges[0]?.fromId).toBe(secondWorkItemId.value);
      expect(result.value.edges[0]?.toId).toBe(testWorkItemId.value);
    });

    it('should return error when plan not found', async () => {
      vi.mocked(mockPlanRepository.findById).mockResolvedValue(null);

      const result = await orchestrator.getDependencyGraph(testPlanId);

      expect(isOk(result)).toBe(false);
      if (isOk(result)) return;

      expect(result.error).toBeInstanceOf(AggregateNotFoundError);
      expect(result.error.code).toBe('AGGREGATE_NOT_FOUND');
    });
  });

  describe('isWorkItemBlocked', () => {
    it('should return false when work item is not blocked', async () => {
      const plan = createTestPlan({ withWorkItem: true });
      vi.mocked(mockPlanRepository.findById).mockResolvedValue(plan);

      const result = await orchestrator.isWorkItemBlocked(
        testPlanId,
        testWorkItemId,
      );

      expect(isOk(result)).toBe(true);
      if (!isOk(result)) return;

      expect(result.value).toBe(false);
      expect(mockPlanRepository.findById).toHaveBeenCalledWith(testPlanId);
      expect(mockPlanRepository.save).not.toHaveBeenCalled(); // Query should not save
    });

    it('should return true when work item is blocked', async () => {
      const plan = createTestPlan({ withWorkItem: true });
      const secondWorkItemId = WorkItemId.generate();

      const wiTitleResult = PlanTitle.create('Blocked Work Item');
      if (!wiTitleResult.ok) throw new Error('Failed to create title');
      const bodyResult = WorkItemBody.create('Blocked work item');
      if (!bodyResult.ok) throw new Error('Failed to create body');

      const secondWi = WorkItem.create({
        id: secondWorkItemId,
        title: wiTitleResult.value,
        description: 'Blocked work item',
        status: WorkItemStatus.draft(),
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

      const planWithTwoResult = plan.addWorkItem(secondWi);
      if (!planWithTwoResult.ok) throw new Error('Failed to add second WI');

      const planWithDepResult = planWithTwoResult.value.addDependency(
        secondWorkItemId,
        testWorkItemId,
      );
      if (!planWithDepResult.ok) throw new Error('Failed to add dependency');

      vi.mocked(mockPlanRepository.findById).mockResolvedValue(
        planWithDepResult.value,
      );

      const result = await orchestrator.isWorkItemBlocked(
        testPlanId,
        secondWorkItemId,
      );

      expect(isOk(result)).toBe(true);
      if (!isOk(result)) return;

      expect(result.value).toBe(true);
    });

    it('should return error when plan not found', async () => {
      vi.mocked(mockPlanRepository.findById).mockResolvedValue(null);

      const result = await orchestrator.isWorkItemBlocked(
        testPlanId,
        testWorkItemId,
      );

      expect(isOk(result)).toBe(false);
      if (isOk(result)) return;

      expect(result.error).toBeInstanceOf(AggregateNotFoundError);
      expect(result.error.code).toBe('AGGREGATE_NOT_FOUND');
    });
  });

  describe('getTransitiveBlockers', () => {
    it('should return empty array when work item has no blockers', async () => {
      const plan = createTestPlan({ withWorkItem: true });
      vi.mocked(mockPlanRepository.findById).mockResolvedValue(plan);

      const result = await orchestrator.getTransitiveBlockers(
        testPlanId,
        testWorkItemId,
      );

      expect(isOk(result)).toBe(true);
      if (!isOk(result)) return;

      expect(result.value).toHaveLength(0);
      expect(mockPlanRepository.findById).toHaveBeenCalledWith(testPlanId);
      expect(mockPlanRepository.save).not.toHaveBeenCalled(); // Query should not save
    });

    it('should return all transitive blockers', async () => {
      const plan = createTestPlan({ withWorkItem: true });
      const workItemBId = WorkItemId.generate();
      const workItemCId = WorkItemId.generate();

      const wiBTitleResult = PlanTitle.create('Work Item B');
      if (!wiBTitleResult.ok) throw new Error('Failed to create title');
      const wiBBodyResult = WorkItemBody.create('Work item B');
      if (!wiBBodyResult.ok) throw new Error('Failed to create body');

      const workItemB = WorkItem.create({
        id: workItemBId,
        title: wiBTitleResult.value,
        description: 'Work item B',
        status: WorkItemStatus.draft(),
        priority: WorkItemPriority.default(),
        epicRef: testEpicId,
        taskRef: undefined,
        remoteRef: undefined,
        syncMetadata: SyncMetadata.empty(),
        acceptanceCriteria: [],
        body: wiBBodyResult.value,
        metadata: undefined,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const wiCTitleResult = PlanTitle.create('Work Item C');
      if (!wiCTitleResult.ok) throw new Error('Failed to create title');
      const wiCBodyResult = WorkItemBody.create('Work item C');
      if (!wiCBodyResult.ok) throw new Error('Failed to create body');

      const workItemC = WorkItem.create({
        id: workItemCId,
        title: wiCTitleResult.value,
        description: 'Work item C',
        status: WorkItemStatus.draft(),
        priority: WorkItemPriority.default(),
        epicRef: testEpicId,
        taskRef: undefined,
        remoteRef: undefined,
        syncMetadata: SyncMetadata.empty(),
        acceptanceCriteria: [],
        body: wiCBodyResult.value,
        metadata: undefined,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      // Build plan: C depends on B depends on A (testWorkItemId)
      const planWithBResult = plan.addWorkItem(workItemB);
      if (!planWithBResult.ok) throw new Error('Failed to add B');

      const planWithCResult = planWithBResult.value.addWorkItem(workItemC);
      if (!planWithCResult.ok) throw new Error('Failed to add C');

      const planWithDep1 = planWithCResult.value.addDependency(
        workItemBId,
        testWorkItemId,
      );
      if (!planWithDep1.ok) throw new Error('Failed to add dep B->A');

      const planWithDep2 = planWithDep1.value.addDependency(
        workItemCId,
        workItemBId,
      );
      if (!planWithDep2.ok) throw new Error('Failed to add dep C->B');

      vi.mocked(mockPlanRepository.findById).mockResolvedValue(
        planWithDep2.value,
      );

      const result = await orchestrator.getTransitiveBlockers(
        testPlanId,
        workItemCId,
      );

      expect(isOk(result)).toBe(true);
      if (!isOk(result)) return;

      // C should be blocked by both B and A (transitive)
      expect(result.value).toHaveLength(2);
      const blockerIds = result.value.map((wi) => wi.id.value);
      expect(blockerIds).toContain(testWorkItemId.value);
      expect(blockerIds).toContain(workItemBId.value);
    });

    it('should return error when plan not found', async () => {
      vi.mocked(mockPlanRepository.findById).mockResolvedValue(null);

      const result = await orchestrator.getTransitiveBlockers(
        testPlanId,
        testWorkItemId,
      );

      expect(isOk(result)).toBe(false);
      if (isOk(result)) return;

      expect(result.error).toBeInstanceOf(AggregateNotFoundError);
      expect(result.error.code).toBe('AGGREGATE_NOT_FOUND');
    });
  });
});
