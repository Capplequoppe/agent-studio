import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PlanOrchestratorService } from '../../application/planning/plan-orchestrator.service.js';
import { Epic } from '../../domain/planning/epic.entity.js';
import { Plan } from '../../domain/planning/plan.aggregate.js';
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
import { PlanController } from './plan.controller.js';

function createTitle(title: string): PlanTitle {
  const result = PlanTitle.create(title);
  if (!result.ok) throw new Error(`Failed to create title: ${title}`);
  return result.value;
}

function createBody(content: string): WorkItemBody {
  const result = WorkItemBody.create(content);
  if (!result.ok) throw new Error(`Failed to create body: ${content}`);
  return result.value;
}

function createWorkItem(
  epicId: EpicId,
  overrides: {
    id?: WorkItemId;
    title?: string;
    priority?: WorkItemPriority;
    status?: WorkItemStatus;
  } = {},
): WorkItem {
  return WorkItem.create({
    id: overrides.id ?? WorkItemId.generate(),
    title: createTitle(overrides.title ?? 'Work Item'),
    description: 'Description',
    status: overrides.status ?? WorkItemStatus.draft(),
    priority: overrides.priority ?? WorkItemPriority.medium(),
    epicRef: epicId,
    taskRef: undefined,
    remoteRef: undefined,
    syncMetadata: SyncMetadata.empty(),
    acceptanceCriteria: [],
    body: createBody('Body content'),
    metadata: undefined,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
}

function createPlan(overrides: {
  id?: PlanId;
  title?: string;
  epics?: Epic[];
  workItems?: WorkItem[];
}): Plan {
  const epicId = EpicId.generate();
  const defaultEpic = Epic.create({
    id: epicId,
    title: createTitle('Default Epic'),
    description: 'Default epic description',
    status: EpicStatus.active(),
    order: 0,
    parentEpicRef: undefined,
    remoteRef: undefined,
    syncMetadata: SyncMetadata.empty(),
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  return Plan.create({
    id: overrides.id ?? PlanId.generate(),
    title: createTitle(overrides.title ?? 'Test Plan'),
    description: 'Test plan description',
    epics: overrides.epics ?? [defaultEpic],
    workItems: overrides.workItems ?? [],
    dependencies: [],
    remoteRef: undefined,
    syncMetadata: SyncMetadata.empty(),
    createdAt: new Date(),
    updatedAt: new Date(),
    version: 0,
  });
}

describe('PlanController', () => {
  let controller: PlanController;
  let mockOrchestrator: PlanOrchestratorService;

  beforeEach(() => {
    mockOrchestrator = {
      createPlan: vi.fn(),
      updatePlan: vi.fn(),
      getPlan: vi.fn(),
      getAllPlans: vi.fn(),
      deletePlan: vi.fn(),
      addEpic: vi.fn(),
      updateEpic: vi.fn(),
      removeEpic: vi.fn(),
      addWorkItem: vi.fn(),
      updateWorkItem: vi.fn(),
      removeWorkItem: vi.fn(),
      startWorkItem: vi.fn(),
      addDependency: vi.fn(),
      removeDependency: vi.fn(),
      activateEpic: vi.fn(),
      completeEpic: vi.fn(),
      cancelEpic: vi.fn(),
      markWorkItemReady: vi.fn(),
      completeWorkItem: vi.fn(),
      failWorkItem: vi.fn(),
      cancelWorkItem: vi.fn(),
      blockWorkItem: vi.fn(),
      unblockWorkItem: vi.fn(),
      getUnblockedWorkItems: vi.fn(),
      getDependencyGraph: vi.fn(),
      isWorkItemBlocked: vi.fn(),
      getTransitiveBlockers: vi.fn(),
    };

    controller = new PlanController(mockOrchestrator);
  });

  // ── getAllUnblockedItems ─────────────────────────────────────────

  describe('getAllUnblockedItems', () => {
    it('should return empty workItems array when no plans exist', async () => {
      vi.mocked(mockOrchestrator.getAllPlans).mockResolvedValue([]);

      const result = await controller.getAllUnblockedItems();

      expect(result).toEqual({ workItems: [] });
    });

    it('should aggregate unblocked work items across multiple plans', async () => {
      const epicId1 = EpicId.generate();
      const epicId2 = EpicId.generate();

      const epic1 = Epic.create({
        id: epicId1,
        title: createTitle('Epic One'),
        description: 'Epic one',
        status: EpicStatus.active(),
        order: 0,
        parentEpicRef: undefined,
        remoteRef: undefined,
        syncMetadata: SyncMetadata.empty(),
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const epic2 = Epic.create({
        id: epicId2,
        title: createTitle('Epic Two'),
        description: 'Epic two',
        status: EpicStatus.active(),
        order: 0,
        parentEpicRef: undefined,
        remoteRef: undefined,
        syncMetadata: SyncMetadata.empty(),
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const wi1 = createWorkItem(epicId1, {
        title: 'Item from Plan A',
        priority: WorkItemPriority.high(),
      });
      const wi2 = createWorkItem(epicId2, {
        title: 'Item from Plan B',
        priority: WorkItemPriority.low(),
      });

      const plan1 = createPlan({
        title: 'Plan A',
        epics: [epic1],
        workItems: [wi1],
      });
      const plan2 = createPlan({
        title: 'Plan B',
        epics: [epic2],
        workItems: [wi2],
      });

      vi.mocked(mockOrchestrator.getAllPlans).mockResolvedValue([plan1, plan2]);

      const result = await controller.getAllUnblockedItems();

      expect(result.workItems).toHaveLength(2);
      // Verify plan context is included
      const firstItem = result.workItems[0];
      expect(firstItem).toBeDefined();
      if (!firstItem) return;
      expect(firstItem.planName).toBe('Plan A');
      expect(firstItem.priority).toBe('high');

      const secondItem = result.workItems[1];
      expect(secondItem).toBeDefined();
      if (!secondItem) return;
      expect(secondItem.planName).toBe('Plan B');
      expect(secondItem.priority).toBe('low');
    });

    it('should sort by priority: critical > high > medium > low', async () => {
      const epicId = EpicId.generate();
      const epic = Epic.create({
        id: epicId,
        title: createTitle('Epic'),
        description: 'Epic',
        status: EpicStatus.active(),
        order: 0,
        parentEpicRef: undefined,
        remoteRef: undefined,
        syncMetadata: SyncMetadata.empty(),
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const wiLow = createWorkItem(epicId, {
        title: 'Low Priority',
        priority: WorkItemPriority.low(),
      });
      const wiCritical = createWorkItem(epicId, {
        title: 'Critical Priority',
        priority: WorkItemPriority.critical(),
      });
      const wiMedium = createWorkItem(epicId, {
        title: 'Medium Priority',
        priority: WorkItemPriority.medium(),
      });
      const wiHigh = createWorkItem(epicId, {
        title: 'High Priority',
        priority: WorkItemPriority.high(),
      });

      // Insert in non-sorted order
      const plan = createPlan({
        epics: [epic],
        workItems: [wiLow, wiCritical, wiMedium, wiHigh],
      });

      vi.mocked(mockOrchestrator.getAllPlans).mockResolvedValue([plan]);

      const result = await controller.getAllUnblockedItems();

      expect(result.workItems).toHaveLength(4);
      expect(result.workItems[0]?.priority).toBe('critical');
      expect(result.workItems[1]?.priority).toBe('high');
      expect(result.workItems[2]?.priority).toBe('medium');
      expect(result.workItems[3]?.priority).toBe('low');
    });

    it('should limit to 20 items maximum', async () => {
      const epicId = EpicId.generate();
      const epic = Epic.create({
        id: epicId,
        title: createTitle('Epic'),
        description: 'Epic',
        status: EpicStatus.active(),
        order: 0,
        parentEpicRef: undefined,
        remoteRef: undefined,
        syncMetadata: SyncMetadata.empty(),
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const workItems: WorkItem[] = [];
      for (let i = 0; i < 25; i++) {
        workItems.push(createWorkItem(epicId, { title: `Work Item ${i}` }));
      }

      const plan = createPlan({ epics: [epic], workItems });
      vi.mocked(mockOrchestrator.getAllPlans).mockResolvedValue([plan]);

      const result = await controller.getAllUnblockedItems();

      expect(result.workItems).toHaveLength(20);
    });

    it('should include correct plan context for each work item', async () => {
      const planId = PlanId.generate();
      const epicId = EpicId.generate();
      const wiId = WorkItemId.generate();

      const epic = Epic.create({
        id: epicId,
        title: createTitle('Epic'),
        description: 'Epic',
        status: EpicStatus.active(),
        order: 0,
        parentEpicRef: undefined,
        remoteRef: undefined,
        syncMetadata: SyncMetadata.empty(),
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const wi = createWorkItem(epicId, {
        id: wiId,
        title: 'My Work Item',
        priority: WorkItemPriority.high(),
      });

      const plan = createPlan({
        id: planId,
        title: 'My Plan',
        epics: [epic],
        workItems: [wi],
      });

      vi.mocked(mockOrchestrator.getAllPlans).mockResolvedValue([plan]);

      const result = await controller.getAllUnblockedItems();

      expect(result.workItems).toHaveLength(1);
      const item = result.workItems[0];
      expect(item).toBeDefined();
      if (!item) return;
      expect(item.id).toBe(wiId.value);
      expect(item.title).toBe('My Work Item');
      expect(item.priority).toBe('high');
      expect(item.planId).toBe(planId.value);
      expect(item.planName).toBe('My Plan');
    });

    it('should return empty array when plans have no work items', async () => {
      const plan = createPlan({ title: 'Empty Plan' });
      vi.mocked(mockOrchestrator.getAllPlans).mockResolvedValue([plan]);

      const result = await controller.getAllUnblockedItems();

      expect(result.workItems).toHaveLength(0);
    });
  });

  // ── getActivity ─────────────────────────────────────────────────

  describe('getActivity', () => {
    it('should return empty events array for MVP', async () => {
      const result = await controller.getActivity();

      expect(result).toEqual({ events: [] });
    });

    it('should return ActivityResponseDto shape', async () => {
      const result = await controller.getActivity();

      expect(result).toHaveProperty('events');
      expect(Array.isArray(result.events)).toBe(true);
    });
  });
});
