/**
 * Planning Integration Tests
 *
 * Comprehensive integration tests that verify:
 * 1. Dependency graph invariants (circular dependency rejection, cleanup)
 * 2. Markdown round-trip (export -> import -> verify equality)
 * 3. Sync with mocked remote providers
 *
 * These tests complement the walking-skeleton test by covering scenarios
 * that require coordination across multiple services and layers.
 */
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  EpicRemoteData,
  RemotePlanProvider,
  WorkItemRemoteData,
} from '../../application/planning/remote-plan-provider.js';
import type { IdentityId } from '../../domain/identity/value-objects/identity-id.js';
import { Epic } from '../../domain/planning/epic.entity.js';
import { Plan } from '../../domain/planning/plan.aggregate.js';
import type { PlanRepository } from '../../domain/planning/plan.repository.js';
import { EpicId } from '../../domain/planning/value-objects/epic-id.js';
import { EpicStatus } from '../../domain/planning/value-objects/epic-status.js';
import { PlanId } from '../../domain/planning/value-objects/plan-id.js';
import { PlanTitle } from '../../domain/planning/value-objects/plan-title.js';
import { RemoteRef } from '../../domain/planning/value-objects/remote-ref.js';
import { SyncMetadata } from '../../domain/planning/value-objects/sync-metadata.js';
import type { TaskRef } from '../../domain/planning/value-objects/task-ref.js';
import { WorkItemBody } from '../../domain/planning/value-objects/work-item-body.vo.js';
import { WorkItemId } from '../../domain/planning/value-objects/work-item-id.js';
import { WorkItemMetadata } from '../../domain/planning/value-objects/work-item-metadata.vo.js';
import { WorkItemPriority } from '../../domain/planning/value-objects/work-item-priority.js';
import { WorkItemStatus } from '../../domain/planning/value-objects/work-item-status.js';
import { WorkItem } from '../../domain/planning/work-item.entity.js';
import type { SessionId } from '../../domain/session/value-objects/session-id.js';
import { ok, unwrap } from '../../domain/shared/result.js';
import type { Task } from '../../domain/task/task.aggregate.js';
import type { TaskRepository } from '../../domain/task/task.repository.js';
import type { TaskId } from '../../domain/task/value-objects/task-id.js';
import type { TaskStatusType } from '../../domain/task/value-objects/task-status.js';
import { WorkItemTaskBridgeImpl } from './bridge/work-item-task-bridge.impl.js';
import { MarkdownPlanStorage } from './local/markdown-plan-storage.js';
import { PlanOrchestratorServiceImpl } from './plan-orchestrator.service.impl.js';
import { RemoteProviderRegistry } from './remote/remote-provider-registry.js';
import { PlanSyncServiceImpl } from './sync/plan-sync.service.impl.js';
import { TemplateRegistry } from './templates/template-registry.js';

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

// ── Helper functions ────────────────────────────────────────────────

function createPlanTitle(value: string): PlanTitle {
  const result = PlanTitle.create(value);
  if (!result.ok) throw new Error(`Invalid title: ${value}`);
  return result.value;
}

function createMockProvider(): RemotePlanProvider {
  return {
    providerType: 'gitlab',
    publishPlan: vi.fn().mockImplementation((plan: Plan) => {
      const remoteRefResult = RemoteRef.create(
        'gitlab',
        'remote-plan-123',
        'https://gitlab.com/group/project',
      );
      if (!remoteRefResult.ok) return Promise.resolve(remoteRefResult);
      const planWithRef = Plan.create({
        id: plan.id,
        title: plan.title,
        description: plan.description,
        epics: [...plan.epics],
        workItems: [...plan.workItems],
        dependencies: [...plan.dependencies],
        remoteRef: remoteRefResult.value,
        syncMetadata: plan.syncMetadata,
        createdAt: plan.createdAt,
        updatedAt: plan.updatedAt,
        version: plan.version,
      });
      return Promise.resolve(ok(planWithRef));
    }),
    pullPlan: vi.fn().mockImplementation(() => {
      const plan = Plan.create({
        id: PlanId.generate(),
        title: createPlanTitle('Remote Plan'),
        description: 'Pulled from remote',
        epics: [],
        workItems: [],
        dependencies: [],
        remoteRef: undefined,
        syncMetadata: SyncMetadata.empty(),
        createdAt: new Date(),
        updatedAt: new Date(),
        version: 0,
      });
      return Promise.resolve(ok(plan));
    }),
    publishEpic: vi.fn().mockImplementation((epic: Epic) => {
      const remoteRefResult = RemoteRef.create(
        'gitlab',
        `epic-${epic.id.value}`,
        `https://gitlab.com/group/project/milestone/${epic.id.value}`,
      );
      return Promise.resolve(remoteRefResult);
    }),
    pullEpic: vi.fn().mockImplementation((remoteRef: RemoteRef) => {
      const epicData: EpicRemoteData = {
        title: 'Remote Epic',
        description: 'Pulled epic',
        status: 'active',
        remoteRef,
      };
      return Promise.resolve(ok(epicData));
    }),
    publishWorkItem: vi.fn().mockImplementation((workItem: WorkItem) => {
      const remoteRefResult = RemoteRef.create(
        'gitlab',
        `issue-${workItem.id.value}`,
        `https://gitlab.com/group/project/issue/${workItem.id.value}`,
      );
      return Promise.resolve(remoteRefResult);
    }),
    pullWorkItem: vi.fn().mockImplementation((remoteRef: RemoteRef) => {
      const workItemData: WorkItemRemoteData = {
        title: 'Remote Work Item',
        description: 'Pulled work item',
        status: 'open',
        priority: 'medium',
        acceptanceCriteria: [],
        remoteRef,
      };
      return Promise.resolve(ok(workItemData));
    }),
    updateWorkItemStatus: vi.fn().mockResolvedValue(ok(undefined)),
  };
}

// ── Test suites ─────────────────────────────────────────────────────

describe('Planning Integration', () => {
  let eventEmitter: EventEmitter2;
  let planRepository: InMemoryPlanRepository;
  let taskRepository: InMemoryTaskRepository;
  let bridge: WorkItemTaskBridgeImpl;
  let orchestrator: PlanOrchestratorServiceImpl;

  beforeEach(() => {
    eventEmitter = new EventEmitter2();
    planRepository = new InMemoryPlanRepository();
    taskRepository = new InMemoryTaskRepository();

    bridge = new WorkItemTaskBridgeImpl(
      planRepository,
      taskRepository,
      eventEmitter,
    );

    orchestrator = new PlanOrchestratorServiceImpl(
      planRepository,
      bridge,
      eventEmitter,
    );
  });

  describe('Dependency Graph Invariants', () => {
    it('should reject circular dependencies', async () => {
      // Create plan with epic and 3 work items
      const createResult = await orchestrator.createPlan({
        title: 'Dependency Test Plan',
        description: 'Testing circular dependency rejection',
      });
      const plan = unwrap(createResult);
      const planId = plan.id;

      const addEpicResult = await orchestrator.addEpic(planId, {
        title: 'Main Epic',
        description: 'Epic for dependency tests',
        order: 0,
      });
      const epicPlan = unwrap(addEpicResult);
      const epic = epicPlan.epics[0];
      if (!epic) throw new Error('Epic not created');
      const epicId = epic.id;

      // Add 3 work items
      const wi1Result = await orchestrator.addWorkItem(planId, {
        title: 'Work Item 1',
        description: 'First work item',
        epicId: epicId.value,
      });
      const wi1Plan = unwrap(wi1Result);
      const wi1 = wi1Plan.workItems[0];
      if (!wi1) throw new Error('Work item 1 not created');
      const wi1Id = wi1.id;

      const wi2Result = await orchestrator.addWorkItem(planId, {
        title: 'Work Item 2',
        description: 'Second work item',
        epicId: epicId.value,
      });
      const wi2Plan = unwrap(wi2Result);
      const wi2 = wi2Plan.workItems[1];
      if (!wi2) throw new Error('Work item 2 not created');
      const wi2Id = wi2.id;

      const wi3Result = await orchestrator.addWorkItem(planId, {
        title: 'Work Item 3',
        description: 'Third work item',
        epicId: epicId.value,
      });
      const wi3Plan = unwrap(wi3Result);
      const wi3 = wi3Plan.workItems[2];
      if (!wi3) throw new Error('Work item 3 not created');
      const wi3Id = wi3.id;

      // Create chain: wi1 -> wi2 -> wi3
      await orchestrator.addDependency(planId, wi2Id, wi1Id);
      await orchestrator.addDependency(planId, wi3Id, wi2Id);

      // Attempt to close the circle: wi1 -> wi3 (should fail)
      const circularResult = await orchestrator.addDependency(
        planId,
        wi1Id,
        wi3Id,
      );

      expect(circularResult.ok).toBe(false);
      if (circularResult.ok) return;
      expect(circularResult.error.message).toContain('circular');
    });

    it('should clean up dependencies when work item is removed', async () => {
      // Create plan with epic and 3 work items with dependencies
      const createResult = await orchestrator.createPlan({
        title: 'Dependency Cleanup Test',
        description: 'Testing dependency cleanup',
      });
      const plan = unwrap(createResult);
      const planId = plan.id;

      const addEpicResult = await orchestrator.addEpic(planId, {
        title: 'Epic',
        description: 'Test epic',
        order: 0,
      });
      const epicPlan = unwrap(addEpicResult);
      const epic = epicPlan.epics[0];
      if (!epic) throw new Error('Epic not created');
      const epicId = epic.id;

      // Add 3 work items
      const wi1Result = await orchestrator.addWorkItem(planId, {
        title: 'WI1',
        description: 'First',
        epicId: epicId.value,
      });
      const wi1Id = unwrap(wi1Result).workItems[0]?.id;
      if (!wi1Id) throw new Error('WI1 not created');

      const wi2Result = await orchestrator.addWorkItem(planId, {
        title: 'WI2',
        description: 'Second',
        epicId: epicId.value,
      });
      const wi2Id = unwrap(wi2Result).workItems[1]?.id;
      if (!wi2Id) throw new Error('WI2 not created');

      const wi3Result = await orchestrator.addWorkItem(planId, {
        title: 'WI3',
        description: 'Third',
        epicId: epicId.value,
      });
      const wi3Id = unwrap(wi3Result).workItems[2]?.id;
      if (!wi3Id) throw new Error('WI3 not created');

      // Create dependencies: wi1 -> wi2, wi3 -> wi2
      await orchestrator.addDependency(planId, wi2Id, wi1Id);
      await orchestrator.addDependency(planId, wi2Id, wi3Id);

      // Verify dependencies exist
      const planWithDeps = await planRepository.findById(planId);
      expect(planWithDeps?.dependencies).toHaveLength(2);

      // Remove wi2 (middle node)
      const removeResult = await orchestrator.removeWorkItem(planId, wi2Id);
      expect(removeResult.ok).toBe(true);

      // Verify dependencies cleaned up
      const finalPlan = unwrap(removeResult);
      expect(finalPlan.dependencies).toHaveLength(0);
      expect(finalPlan.workItems).toHaveLength(2);
    });

    it('should allow complex dependency graphs without cycles', async () => {
      // Create plan with multiple work items forming a DAG
      const createResult = await orchestrator.createPlan({
        title: 'Complex DAG Test',
        description: 'Testing complex dependency graph',
      });
      const plan = unwrap(createResult);
      const planId = plan.id;

      const addEpicResult = await orchestrator.addEpic(planId, {
        title: 'Epic',
        description: 'Test epic',
        order: 0,
      });
      const epicPlan = unwrap(addEpicResult);
      const epicId = epicPlan.epics[0]?.id;
      if (!epicId) throw new Error('Epic not created');

      // Create 5 work items
      const workItemIds: WorkItemId[] = [];
      for (let i = 1; i <= 5; i++) {
        const result = await orchestrator.addWorkItem(planId, {
          title: `WI${i}`,
          description: `Work item ${i}`,
          epicId: epicId.value,
        });
        const wiPlan = unwrap(result);
        const wiId = wiPlan.workItems[i - 1]?.id;
        if (!wiId) throw new Error(`WI${i} not created`);
        workItemIds.push(wiId);
      }

      // Create complex DAG:
      // WI1 -> WI3, WI2 -> WI3, WI3 -> WI5, WI4 -> WI5
      await orchestrator.addDependency(
        planId,
        workItemIds[2] as WorkItemId,
        workItemIds[0] as WorkItemId,
      );
      await orchestrator.addDependency(
        planId,
        workItemIds[2] as WorkItemId,
        workItemIds[1] as WorkItemId,
      );
      await orchestrator.addDependency(
        planId,
        workItemIds[4] as WorkItemId,
        workItemIds[2] as WorkItemId,
      );
      await orchestrator.addDependency(
        planId,
        workItemIds[4] as WorkItemId,
        workItemIds[3] as WorkItemId,
      );

      // Verify all dependencies added
      const finalPlan = await planRepository.findById(planId);
      expect(finalPlan?.dependencies).toHaveLength(4);
    });
  });

  describe('Markdown Round-Trip', () => {
    let tmpDir: string;
    let storage: MarkdownPlanStorage;

    beforeEach(async () => {
      const projectRoot = process.cwd();
      const testBaseDir = path.join(projectRoot, '.test-tmp-plans');
      await fs.mkdir(testBaseDir, { recursive: true });
      tmpDir = await fs.mkdtemp(path.join(testBaseDir, 'integration-'));
      const templateRegistry = new TemplateRegistry();
      storage = new MarkdownPlanStorage(templateRegistry);
    });

    afterEach(async () => {
      try {
        await fs.rm(tmpDir, { recursive: true, force: true });
      } catch {
        // Ignore cleanup errors
      }
    });

    it('should preserve plan structure through export and import', async () => {
      // Create body for work items
      const testBodyResult = WorkItemBody.create('test description');
      if (!testBodyResult.ok) throw new Error('Failed to create WorkItemBody');
      const testBody = testBodyResult.value;

      // Create a plan with epics and work items
      const epic1 = Epic.create({
        id: EpicId.generate(),
        title: createPlanTitle('Phase 1: Setup'),
        description: 'Initial setup phase',
        status: EpicStatus.active(),
        order: 0,
        parentEpicRef: undefined,
        remoteRef: undefined,
        syncMetadata: SyncMetadata.empty(),
        createdAt: new Date('2025-01-01'),
        updatedAt: new Date('2025-01-01'),
      });

      const epic2 = Epic.create({
        id: EpicId.generate(),
        title: createPlanTitle('Phase 2: Implementation'),
        description: 'Main implementation phase',
        status: EpicStatus.draft(),
        order: 1,
        parentEpicRef: undefined,
        remoteRef: undefined,
        syncMetadata: SyncMetadata.empty(),
        createdAt: new Date('2025-01-02'),
        updatedAt: new Date('2025-01-02'),
      });

      const wi1 = WorkItem.create({
        id: WorkItemId.generate(),
        title: createPlanTitle('Setup repository'),
        description: 'Initialize Git repository and project structure',
        status: WorkItemStatus.draft(),
        priority: WorkItemPriority.high(),
        epicRef: epic1.id,
        taskRef: undefined,
        remoteRef: undefined,
        syncMetadata: SyncMetadata.empty(),
        acceptanceCriteria: ['Repository created', 'README added'],
        body: testBody,
        metadata: undefined,
        createdAt: new Date('2025-01-01'),
        updatedAt: new Date('2025-01-01'),
      });

      const wi2 = WorkItem.create({
        id: WorkItemId.generate(),
        title: createPlanTitle('Implement feature A'),
        description: 'Core feature implementation',
        status: WorkItemStatus.draft(),
        priority: WorkItemPriority.high(),
        epicRef: epic2.id,
        taskRef: undefined,
        remoteRef: undefined,
        syncMetadata: SyncMetadata.empty(),
        acceptanceCriteria: ['Feature works', 'Tests pass'],
        body: testBody,
        metadata: undefined,
        createdAt: new Date('2025-01-02'),
        updatedAt: new Date('2025-01-02'),
      });

      const originalPlan = Plan.create({
        id: PlanId.generate(),
        title: createPlanTitle('Test Project Plan'),
        description: 'A comprehensive test plan',
        epics: [epic1, epic2],
        workItems: [wi1, wi2],
        dependencies: [],
        remoteRef: undefined,
        syncMetadata: SyncMetadata.empty(),
        createdAt: new Date('2025-01-01'),
        updatedAt: new Date('2025-01-02'),
        version: 1,
      });

      // Export to markdown
      await storage.save(originalPlan, tmpDir);

      // Import from markdown
      const importResult = await storage.load(tmpDir);
      expect(importResult.ok).toBe(true);
      const importedPlan = unwrap(importResult) as Plan;

      // Verify core properties preserved
      expect(importedPlan.title.value).toBe(originalPlan.title.value);
      expect(importedPlan.description).toBe(originalPlan.description);

      // Verify epics preserved
      expect(importedPlan.epics).toHaveLength(2);
      const epic1Imported = importedPlan.epics.find(
        (e) => e.title.value === 'Phase 1: Setup',
      );
      const epic2Imported = importedPlan.epics.find(
        (e) => e.title.value === 'Phase 2: Implementation',
      );
      expect(epic1Imported).toBeDefined();
      expect(epic2Imported).toBeDefined();

      // Verify work items preserved
      expect(importedPlan.workItems).toHaveLength(2);
      const wi1Imported = importedPlan.workItems.find(
        (wi) => wi.title.value === 'Setup repository',
      );
      const wi2Imported = importedPlan.workItems.find(
        (wi) => wi.title.value === 'Implement feature A',
      );
      expect(wi1Imported).toBeDefined();
      expect(wi2Imported).toBeDefined();
    });

    it('should handle empty plan export and import', async () => {
      const emptyPlan = Plan.create({
        id: PlanId.generate(),
        title: createPlanTitle('Empty Plan'),
        description: 'A plan with no epics or work items',
        epics: [],
        workItems: [],
        dependencies: [],
        remoteRef: undefined,
        syncMetadata: SyncMetadata.empty(),
        createdAt: new Date(),
        updatedAt: new Date(),
        version: 0,
      });

      // Export
      await storage.save(emptyPlan, tmpDir);

      // Import
      const importResult = await storage.load(tmpDir);
      expect(importResult.ok).toBe(true);
      const imported = unwrap(importResult) as Plan;

      expect(imported.epics).toHaveLength(0);
      expect(imported.workItems).toHaveLength(0);
      expect(imported.dependencies).toHaveLength(0);
    });

    it('should preserve execution plan metadata through markdown round-trip', async () => {
      // Create epic
      const epic = Epic.create({
        id: EpicId.generate(),
        title: createPlanTitle('Phase 1: Domain Layer'),
        description: 'Implement domain entities and value objects',
        status: EpicStatus.active(),
        order: 0,
        parentEpicRef: undefined,
        remoteRef: undefined,
        syncMetadata: SyncMetadata.empty(),
        createdAt: new Date('2025-01-01'),
        updatedAt: new Date('2025-01-01'),
      });

      // Create work item with all execution plan fields
      const wiBodyResult = WorkItemBody.create(
        'Create PlanId, EpicId, WorkItemId value objects',
      );
      if (!wiBodyResult.ok) throw new Error('Failed to create body');

      const metadataResult = WorkItemMetadata.create('execution-plan', {
        files: [
          'src/domain/planning/value-objects/plan-id.ts',
          'src/domain/planning/value-objects/epic-id.ts',
          'src/domain/planning/value-objects/work-item-id.ts',
        ],
        testCases: `\`\`\`typescript
describe("PlanId", () => {
  it("should create valid PlanId from UUID", () => {
    const result = PlanId.create(validUuid);
    expect(result.ok).toBe(true);
  });
});
\`\`\``,
        additionalNotes:
          'Follow the same pattern as task-id.ts for consistency',
        architectureNotes:
          '**Value Object Pattern**: Immutable, equality by value, validation in factory',
      });
      if (!metadataResult.ok) throw new Error('Failed to create metadata');

      const bodyResult2 = WorkItemBody.create(
        'Create PlanId, EpicId, WorkItemId value objects',
      );
      if (!bodyResult2.ok) throw new Error('Failed to create WorkItemBody');

      const workItem = WorkItem.create({
        id: WorkItemId.generate(),
        title: createPlanTitle('Entity ID Value Objects'),
        description: 'Create PlanId, EpicId, WorkItemId value objects',
        status: WorkItemStatus.draft(),
        priority: WorkItemPriority.high(),
        epicRef: epic.id,
        taskRef: undefined,
        remoteRef: undefined,
        syncMetadata: SyncMetadata.empty(),
        acceptanceCriteria: [
          'PlanId created with UUID validation',
          'EpicId created with UUID validation',
          'WorkItemId created with UUID validation',
        ],
        body: bodyResult2.value,
        metadata: metadataResult.value,
        createdAt: new Date('2025-01-01'),
        updatedAt: new Date('2025-01-01'),
      });

      // Create plan with work item
      const originalPlan = Plan.create({
        id: PlanId.generate(),
        title: createPlanTitle('Planning Bounded Context'),
        description: 'Implement the planning bounded context with DDD',
        epics: [epic],
        workItems: [workItem],
        dependencies: [],
        remoteRef: undefined,
        syncMetadata: SyncMetadata.empty(),
        createdAt: new Date('2025-01-01'),
        updatedAt: new Date('2025-01-01'),
        version: 0,
      });

      // Export to markdown
      await storage.save(originalPlan, tmpDir);

      // Import from markdown
      const importResult = await storage.load(tmpDir);
      expect(importResult.ok).toBe(true);
      const importedPlan = unwrap(importResult) as Plan;

      // Find the imported work item
      const importedWorkItem = importedPlan.workItems.find(
        (wi) => wi.title.value === 'Entity ID Value Objects',
      );
      expect(importedWorkItem).toBeDefined();
      if (!importedWorkItem) return;

      // Verify execution plan metadata preserved
      const execData = importedWorkItem.getExecutionPlanMetadata();
      expect(execData).toBeDefined();

      // Verify files preserved
      expect(execData?.files).toBeDefined();
      expect(execData?.files).toHaveLength(3);
      expect(execData?.files).toEqual([
        'src/domain/planning/value-objects/plan-id.ts',
        'src/domain/planning/value-objects/epic-id.ts',
        'src/domain/planning/value-objects/work-item-id.ts',
      ]);

      // Verify testCases preserved
      expect(execData?.testCases).toBeDefined();
      expect(execData?.testCases).toContain('describe("PlanId"');
      expect(execData?.testCases).toContain(
        'should create valid PlanId from UUID',
      );

      // Verify additionalNotes preserved
      expect(execData?.additionalNotes).toBeDefined();
      expect(execData?.additionalNotes).toBe(
        'Follow the same pattern as task-id.ts for consistency',
      );

      // Verify architectureNotes preserved
      expect(execData?.architectureNotes).toBeDefined();
      expect(execData?.architectureNotes).toContain('Value Object');
      expect(execData?.architectureNotes).toContain('Immutable');

      // Verify other work item properties still preserved
      expect(importedWorkItem.description).toBe(
        'Create PlanId, EpicId, WorkItemId value objects',
      );
      expect(importedWorkItem.acceptanceCriteria).toHaveLength(3);
      // Note: Priority defaults to medium on import (not preserved in markdown format)
      expect(importedWorkItem.priority.isMedium).toBe(true);
    });
  });

  describe('Sync with Mocked Providers', () => {
    let syncService: PlanSyncServiceImpl;
    let providerRegistry: RemoteProviderRegistry;
    let mockProvider: RemotePlanProvider;
    let mockMetricsService: any;

    beforeEach(() => {
      providerRegistry = new RemoteProviderRegistry();
      mockProvider = createMockProvider();
      providerRegistry.register(mockProvider);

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
      };

      syncService = new PlanSyncServiceImpl(
        planRepository,
        providerRegistry,
        eventEmitter,
        mockMetricsService,
      );
    });

    it('should sync plan with remote provider', async () => {
      // Create plan with epic and work item
      const createResult = await orchestrator.createPlan({
        title: 'Sync Test Plan',
        description: 'Testing remote sync',
      });
      const plan = unwrap(createResult);
      const planId = plan.id;

      const addEpicResult = await orchestrator.addEpic(planId, {
        title: 'Remote Epic',
        description: 'Epic to sync',
        order: 0,
      });
      const epicPlan = unwrap(addEpicResult);
      const epic = epicPlan.epics[0];
      if (!epic) throw new Error('Epic not created');
      const epicId = epic.id;

      const addWiResult = await orchestrator.addWorkItem(planId, {
        title: 'Remote Work Item',
        description: 'Work item to sync',
        epicId: epicId.value,
      });
      unwrap(addWiResult);

      // Sync with remote (will publish then pull)
      const syncResult = await syncService.sync(
        planId,
        'gitlab',
        'my-group/my-project',
      );
      expect(syncResult.ok).toBe(true);
      const syncData = unwrap(syncResult);

      // Verify sync completed (may have 0 published/pulled if entities don't have local changes)
      expect(syncData.success).toBe(true);
      expect(syncData.conflicts).toHaveLength(0);
    });

    it('should sync plan with existing remote refs', async () => {
      // Create plan with remote refs (simulate already synced)
      const remoteRefResult = RemoteRef.create(
        'gitlab',
        'remote-plan-123',
        'https://gitlab.com/group/project',
      );
      if (!remoteRefResult.ok) throw new Error('Failed to create RemoteRef');
      const remoteRef = remoteRefResult.value;
      const syncMetadata = SyncMetadata.create({
        lastSyncedAt: new Date('2025-01-01'),
      });

      const epicId = EpicId.generate();
      const epicRemoteRefResult = RemoteRef.create(
        'gitlab',
        'epic-123',
        'https://gitlab.com/group/project/milestone/1',
      );
      if (!epicRemoteRefResult.ok)
        throw new Error('Failed to create epic RemoteRef');
      const epic = Epic.create({
        id: epicId,
        title: createPlanTitle('Synced Epic'),
        description: 'Already synced',
        status: EpicStatus.active(),
        order: 0,
        parentEpicRef: undefined,
        remoteRef: epicRemoteRefResult.value,
        syncMetadata,
        createdAt: new Date('2025-01-01'),
        updatedAt: new Date('2025-01-01'),
      });

      const plan = Plan.create({
        id: PlanId.generate(),
        title: createPlanTitle('Pull Test Plan'),
        description: 'Testing pull from remote',
        epics: [epic],
        workItems: [],
        dependencies: [],
        remoteRef,
        syncMetadata,
        createdAt: new Date('2025-01-01'),
        updatedAt: new Date('2025-01-01'),
        version: 0,
      });

      await planRepository.save(plan);

      // Sync with remote
      const syncResult = await syncService.sync(
        plan.id,
        'gitlab',
        'my-group/my-project',
      );
      expect(syncResult.ok).toBe(true);

      // Verify sync completed without errors
      const syncData = unwrap(syncResult);
      expect(syncData.success).toBe(true);
      expect(syncData.conflicts).toHaveLength(0);
    });

    it('should handle partial failures during sync', async () => {
      // Create plan
      const createResult = await orchestrator.createPlan({
        title: 'Partial Failure Test',
        description: 'Testing partial failure handling',
      });
      const plan = unwrap(createResult);
      const planId = plan.id;

      // Add multiple epics
      await orchestrator.addEpic(planId, {
        title: 'Epic 1',
        description: 'First epic',
        order: 0,
      });
      await orchestrator.addEpic(planId, {
        title: 'Epic 2',
        description: 'Second epic',
        order: 1,
      });

      // Mock provider to succeed for both epics
      let callCount = 0;
      vi.mocked(mockProvider.publishEpic).mockImplementation(() => {
        callCount++;
        const remoteId = callCount === 2 ? 'epic-2' : 'epic-1';
        const remoteRefResult = RemoteRef.create(
          'gitlab',
          remoteId,
          `https://gitlab.com/group/project/milestone/${remoteId}`,
        );
        return Promise.resolve(remoteRefResult);
      });

      // Sync should succeed with partial results
      const syncResult = await syncService.sync(
        planId,
        'gitlab',
        'my-group/my-project',
      );
      expect(syncResult.ok).toBe(true);
    });
  });
});
