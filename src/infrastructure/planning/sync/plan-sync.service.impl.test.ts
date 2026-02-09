import type { EventEmitter2 } from '@nestjs/event-emitter';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  EpicRemoteData,
  RemotePlanProvider,
  WorkItemRemoteData,
} from '../../../application/planning/remote-plan-provider.js';
import { Epic } from '../../../domain/planning/epic.entity.js';
import { PlanSyncedEvent } from '../../../domain/planning/events/plan-synced.event.js';
import { Plan } from '../../../domain/planning/plan.aggregate.js';
import type { PlanRepository } from '../../../domain/planning/plan.repository.js';
import { Dependency } from '../../../domain/planning/value-objects/dependency.js';
import { EpicId } from '../../../domain/planning/value-objects/epic-id.js';
import { EpicStatus } from '../../../domain/planning/value-objects/epic-status.js';
import { PlanId } from '../../../domain/planning/value-objects/plan-id.js';
import { PlanTitle } from '../../../domain/planning/value-objects/plan-title.js';
import { RemoteRef } from '../../../domain/planning/value-objects/remote-ref.js';
import { SyncMetadata } from '../../../domain/planning/value-objects/sync-metadata.js';
import { WorkItemBody } from '../../../domain/planning/value-objects/work-item-body.vo.js';
import { WorkItemId } from '../../../domain/planning/value-objects/work-item-id.js';
import { WorkItemPriority } from '../../../domain/planning/value-objects/work-item-priority.js';
import { WorkItemStatus } from '../../../domain/planning/value-objects/work-item-status.js';
import { WorkItem } from '../../../domain/planning/work-item.entity.js';
import {
  AggregateNotFoundError,
  BusinessRuleError,
} from '../../../domain/shared/errors/domain-errors.js';
import { err, ok, unwrap } from '../../../domain/shared/result.js';
import type { DependencyMetricsService } from '../observability/metrics.service.js';
import type { RemoteProviderRegistry } from '../remote/remote-provider-registry.js';
import { PlanSyncServiceImpl } from './plan-sync.service.impl.js';

// ── Test helpers ────────────────────────────────────────────────────

const projectId = 'my-group/my-project';

function createMockPlanRepository(): PlanRepository {
  return {
    findById: vi.fn(),
    findAll: vi.fn(),
    save: vi.fn(),
    delete: vi.fn(),
    findByWorkItemTaskRef: vi.fn(),
  };
}

function createMockEventEmitter(): EventEmitter2 {
  return {
    emit: vi.fn(),
  } as unknown as EventEmitter2;
}

function createMockProvider(): RemotePlanProvider {
  return {
    providerType: 'gitlab',
    publishPlan: vi.fn(),
    pullPlan: vi.fn(),
    publishEpic: vi.fn(),
    pullEpic: vi.fn(),
    publishWorkItem: vi.fn(),
    pullWorkItem: vi.fn(),
    updateWorkItemStatus: vi.fn(),
    updateWorkItemLabels: vi.fn(),
  };
}

function createMockProviderRegistry(
  provider: RemotePlanProvider | null = null,
): RemoteProviderRegistry {
  return {
    getProvider: vi.fn().mockReturnValue(provider),
    register: vi.fn(),
    hasProvider: vi.fn().mockReturnValue(provider !== null),
    getAvailableProviders: vi.fn().mockReturnValue(provider ? ['gitlab'] : []),
  } as unknown as RemoteProviderRegistry;
}

function createMockMetricsService(): DependencyMetricsService {
  return {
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
}

function createTestEpic(overrides?: {
  id?: EpicId;
  syncMetadata?: SyncMetadata;
  remoteRef?: RemoteRef;
}): Epic {
  const title = unwrap(PlanTitle.create('Test Epic'));
  const epicId = overrides?.id ?? EpicId.generate();

  const props: {
    id: EpicId;
    title: PlanTitle;
    description: string;
    status: EpicStatus;
    order: number;
    parentEpicRef: EpicId | undefined;
    remoteRef: RemoteRef | undefined;
    syncMetadata: SyncMetadata;
    createdAt: Date;
    updatedAt: Date;
  } = {
    id: epicId,
    title,
    description: 'A test epic description',
    status: EpicStatus.draft(),
    order: 1,
    parentEpicRef: undefined,
    remoteRef: undefined,
    syncMetadata: overrides?.syncMetadata ?? SyncMetadata.empty(),
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  if (overrides?.remoteRef !== undefined) {
    props.remoteRef = overrides.remoteRef;
  }

  return Epic.create(props);
}

function createTestWorkItem(
  epicRef: EpicId,
  overrides?: {
    id?: WorkItemId;
    syncMetadata?: SyncMetadata;
    remoteRef?: RemoteRef;
    status?: WorkItemStatus;
  },
): WorkItem {
  const title = unwrap(PlanTitle.create('Test Work Item'));
  const body = unwrap(WorkItemBody.create('A test work item'));

  return WorkItem.create({
    id: overrides?.id ?? WorkItemId.generate(),
    title,
    description: 'A test work item',
    status: overrides?.status ?? WorkItemStatus.draft(),
    priority: WorkItemPriority.medium(),
    epicRef,
    taskRef: undefined,
    remoteRef: overrides?.remoteRef,
    syncMetadata: overrides?.syncMetadata ?? SyncMetadata.empty(),
    acceptanceCriteria: ['Criterion 1'],
    body,
    metadata: undefined,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
}

function createTestPlan(opts: {
  epics?: Epic[];
  workItems?: WorkItem[];
}): Plan {
  const title = unwrap(PlanTitle.create('Test Plan'));
  return Plan.create({
    id: PlanId.generate(),
    title,
    description: 'Test plan description',
    epics: opts.epics ?? [],
    workItems: opts.workItems ?? [],
    dependencies: [],
    remoteRef: undefined,
    syncMetadata: SyncMetadata.empty(),
    createdAt: new Date(),
    updatedAt: new Date(),
    version: 1,
  });
}

function locallyModifiedMetadata(): SyncMetadata {
  return SyncMetadata.create({
    lastModifiedLocally: new Date(),
  });
}

function syncedMetadata(): SyncMetadata {
  const past = new Date('2024-01-01');
  return SyncMetadata.create({
    lastSyncedAt: past,
    lastModifiedLocally: new Date('2023-12-01'),
  });
}

function conflictingMetadata(): SyncMetadata {
  const syncTime = new Date('2024-01-01');
  return SyncMetadata.create({
    lastSyncedAt: syncTime,
    lastModifiedLocally: new Date('2024-01-02'),
    lastModifiedRemotely: new Date('2024-01-03'),
  });
}

function makeRemoteRef(): RemoteRef {
  return unwrap(
    RemoteRef.create(
      'gitlab',
      projectId,
      '42',
      'https://gitlab.example.com/milestones/1',
    ),
  );
}

function makeWorkItemRemoteRef(): RemoteRef {
  return unwrap(
    RemoteRef.create(
      'gitlab',
      projectId,
      '100',
      'https://gitlab.example.com/issues/5',
    ),
  );
}

// ── Tests ───────────────────────────────────────────────────────────

describe('PlanSyncServiceImpl', () => {
  let syncService: PlanSyncServiceImpl;
  let mockRepository: PlanRepository;
  let mockEventEmitter: EventEmitter2;
  let mockProvider: RemotePlanProvider;
  let mockRegistry: RemoteProviderRegistry;
  let mockMetricsService: DependencyMetricsService;

  beforeEach(() => {
    mockRepository = createMockPlanRepository();
    mockEventEmitter = createMockEventEmitter();
    mockProvider = createMockProvider();
    mockRegistry = createMockProviderRegistry(mockProvider);
    mockMetricsService = createMockMetricsService();

    syncService = new PlanSyncServiceImpl(
      mockRepository,
      mockRegistry,
      mockEventEmitter,
      mockMetricsService,
    );
  });

  // ── publishToRemote ─────────────────────────────────────────────

  describe('publishToRemote', () => {
    it('should publish new epics and work items', async () => {
      const epic = createTestEpic({
        syncMetadata: locallyModifiedMetadata(),
      });
      const workItem = createTestWorkItem(epic.id, {
        syncMetadata: locallyModifiedMetadata(),
      });
      const plan = createTestPlan({ epics: [epic], workItems: [workItem] });

      vi.mocked(mockRepository.findById).mockResolvedValue(plan);

      const epicRemoteRef = makeRemoteRef();
      const wiRemoteRef = makeWorkItemRemoteRef();

      vi.mocked(mockProvider.publishEpic).mockResolvedValue(ok(epicRemoteRef));
      vi.mocked(mockProvider.publishWorkItem).mockResolvedValue(
        ok(wiRemoteRef),
      );

      const result = await syncService.publishToRemote(
        plan.id,
        'gitlab',
        projectId,
      );

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      expect(result.value.published).toBe(2);
      expect(result.value.pulled).toBe(0);
      expect(result.value.conflicts).toHaveLength(0);

      expect(mockProvider.publishEpic).toHaveBeenCalledOnce();
      expect(mockProvider.publishWorkItem).toHaveBeenCalledOnce();
    });

    it('should only publish entities with local changes', async () => {
      const epicWithChanges = createTestEpic({
        syncMetadata: locallyModifiedMetadata(),
      });
      const epicWithoutChanges = createTestEpic({
        syncMetadata: syncedMetadata(),
      });
      const plan = createTestPlan({
        epics: [epicWithChanges, epicWithoutChanges],
      });

      vi.mocked(mockRepository.findById).mockResolvedValue(plan);
      vi.mocked(mockProvider.publishEpic).mockResolvedValue(
        ok(makeRemoteRef()),
      );

      const result = await syncService.publishToRemote(
        plan.id,
        'gitlab',
        projectId,
      );

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      expect(result.value.published).toBe(1);
      expect(mockProvider.publishEpic).toHaveBeenCalledOnce();
    });

    it('should update sync metadata after publish', async () => {
      const epic = createTestEpic({
        syncMetadata: locallyModifiedMetadata(),
      });
      const plan = createTestPlan({ epics: [epic] });

      vi.mocked(mockRepository.findById).mockResolvedValue(plan);
      vi.mocked(mockProvider.publishEpic).mockResolvedValue(
        ok(makeRemoteRef()),
      );

      await syncService.publishToRemote(plan.id, 'gitlab', projectId);

      // Verify save was called with updated sync metadata
      expect(mockRepository.save).toHaveBeenCalled();

      const savedPlan = vi.mocked(mockRepository.save).mock.calls[0]?.[0];
      expect(savedPlan).toBeDefined();
      if (!savedPlan) return;

      const savedEpic = savedPlan.epics[0];
      expect(savedEpic).toBeDefined();
      if (!savedEpic) return;

      expect(savedEpic.syncMetadata.hasBeenSynced).toBe(true);
      expect(savedEpic.remoteRef).toBeDefined();
      expect(savedEpic.remoteRef?.remoteId).toBe('42');
    });

    it('should continue publishing after individual entity failure', async () => {
      const epic1 = createTestEpic({
        syncMetadata: locallyModifiedMetadata(),
      });
      const epic2 = createTestEpic({
        syncMetadata: locallyModifiedMetadata(),
      });
      const plan = createTestPlan({ epics: [epic1, epic2] });

      vi.mocked(mockRepository.findById).mockResolvedValue(plan);

      // First epic fails, second succeeds
      vi.mocked(mockProvider.publishEpic)
        .mockResolvedValueOnce(
          err(new BusinessRuleError('PublishFailed', 'API error')),
        )
        .mockResolvedValueOnce(ok(makeRemoteRef()));

      const result = await syncService.publishToRemote(
        plan.id,
        'gitlab',
        projectId,
      );

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      expect(result.value.published).toBe(1);
      expect(mockProvider.publishEpic).toHaveBeenCalledTimes(2);
    });

    it('should return failed count for failed entities', async () => {
      const epic = createTestEpic({
        syncMetadata: locallyModifiedMetadata(),
      });
      const plan = createTestPlan({ epics: [epic] });

      vi.mocked(mockRepository.findById).mockResolvedValue(plan);
      vi.mocked(mockProvider.publishEpic).mockResolvedValue(
        err(new BusinessRuleError('PublishFailed', 'Remote API error')),
      );

      const result = await syncService.publishToRemote(
        plan.id,
        'gitlab',
        projectId,
      );

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      expect(result.value.published).toBe(0);
      // The service does not include failed in SyncResult, but it continues gracefully
      expect(result.value.success).toBe(true);
    });

    it('should emit PlanSyncedEvent after publish', async () => {
      const epic = createTestEpic({
        syncMetadata: locallyModifiedMetadata(),
      });
      const plan = createTestPlan({ epics: [epic] });

      vi.mocked(mockRepository.findById).mockResolvedValue(plan);
      vi.mocked(mockProvider.publishEpic).mockResolvedValue(
        ok(makeRemoteRef()),
      );

      await syncService.publishToRemote(plan.id, 'gitlab', projectId);

      expect(mockEventEmitter.emit).toHaveBeenCalledWith(
        PlanSyncedEvent.eventName,
        expect.any(PlanSyncedEvent),
      );
    });

    it('should not emit PlanSyncedEvent when nothing was published', async () => {
      const epic = createTestEpic({
        syncMetadata: syncedMetadata(),
      });
      const plan = createTestPlan({ epics: [epic] });

      vi.mocked(mockRepository.findById).mockResolvedValue(plan);

      await syncService.publishToRemote(plan.id, 'gitlab', projectId);

      expect(mockEventEmitter.emit).not.toHaveBeenCalled();
    });

    it('should return error when plan is not found', async () => {
      vi.mocked(mockRepository.findById).mockResolvedValue(null);

      const planId = PlanId.generate();
      const result = await syncService.publishToRemote(
        planId,
        'gitlab',
        projectId,
      );

      expect(result.ok).toBe(false);
      if (result.ok) return;
      expect(result.error).toBeInstanceOf(AggregateNotFoundError);
    });

    it('should return error when provider is not registered', async () => {
      const plan = createTestPlan({});
      vi.mocked(mockRepository.findById).mockResolvedValue(plan);

      const emptyRegistry = createMockProviderRegistry(null);
      const service = new PlanSyncServiceImpl(
        mockRepository,
        emptyRegistry,
        mockEventEmitter,
        mockMetricsService,
      );

      const result = await service.publishToRemote(
        plan.id,
        'gitlab',
        projectId,
      );

      expect(result.ok).toBe(false);
      if (result.ok) return;
      expect(result.error).toBeInstanceOf(BusinessRuleError);
      expect(result.error.message).toContain('not registered');
    });

    it('should save plan after each entity publish for atomicity', async () => {
      const epic = createTestEpic({
        syncMetadata: locallyModifiedMetadata(),
      });
      const workItem = createTestWorkItem(epic.id, {
        syncMetadata: locallyModifiedMetadata(),
      });
      const plan = createTestPlan({ epics: [epic], workItems: [workItem] });

      vi.mocked(mockRepository.findById).mockResolvedValue(plan);
      vi.mocked(mockProvider.publishEpic).mockResolvedValue(
        ok(makeRemoteRef()),
      );
      vi.mocked(mockProvider.publishWorkItem).mockResolvedValue(
        ok(makeWorkItemRemoteRef()),
      );

      await syncService.publishToRemote(plan.id, 'gitlab', projectId);

      // Save should be called once per published entity (epic + work item)
      expect(mockRepository.save).toHaveBeenCalledTimes(2);
    });

    it('should handle unexpected exceptions gracefully', async () => {
      const epic = createTestEpic({
        syncMetadata: locallyModifiedMetadata(),
      });
      const plan = createTestPlan({ epics: [epic] });

      vi.mocked(mockRepository.findById).mockResolvedValue(plan);
      vi.mocked(mockProvider.publishEpic).mockRejectedValue(
        new Error('Network error'),
      );

      const result = await syncService.publishToRemote(
        plan.id,
        'gitlab',
        projectId,
      );

      expect(result.ok).toBe(true);
      if (!result.ok) return;
      expect(result.value.published).toBe(0);
    });
  });

  // ── pullFromRemote ──────────────────────────────────────────────

  describe('pullFromRemote', () => {
    it('should pull remote changes', async () => {
      const remoteRef = makeRemoteRef();
      const epic = createTestEpic({
        syncMetadata: syncedMetadata(),
        remoteRef,
      });
      const plan = createTestPlan({ epics: [epic] });

      vi.mocked(mockRepository.findById).mockResolvedValue(plan);

      const remoteData: EpicRemoteData = {
        title: 'Updated Remote Epic',
        description: 'Updated remote description',
        status: 'active',
        remoteRef,
      };
      vi.mocked(mockProvider.pullEpic).mockResolvedValue(ok(remoteData));

      const result = await syncService.pullFromRemote(
        plan.id,
        'gitlab',
        projectId,
      );

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      expect(result.value.pulled).toBe(1);
      expect(result.value.conflicts).toHaveLength(0);
    });

    it('should detect conflicts when both sides modified', async () => {
      const remoteRef = makeRemoteRef();
      const epic = createTestEpic({
        syncMetadata: conflictingMetadata(),
        remoteRef,
      });
      const plan = createTestPlan({ epics: [epic] });

      vi.mocked(mockRepository.findById).mockResolvedValue(plan);

      const remoteData: EpicRemoteData = {
        title: 'Remote Title',
        description: 'Remote desc',
        status: 'active',
        remoteRef,
      };
      vi.mocked(mockProvider.pullEpic).mockResolvedValue(ok(remoteData));

      const result = await syncService.pullFromRemote(
        plan.id,
        'gitlab',
        projectId,
      );

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      expect(result.value.pulled).toBe(0);
      expect(result.value.conflicts).toHaveLength(1);

      const conflict = result.value.conflicts[0];
      expect(conflict).toBeDefined();
      if (!conflict) return;
      expect(conflict.entityType).toBe('epic');
      expect(conflict.entityId).toBe(epic.id.value);
    });

    it('should apply non-conflicting changes', async () => {
      const remoteRef = makeRemoteRef();
      // Epic with no local changes (synced metadata, not locally modified after sync)
      const epic = createTestEpic({
        syncMetadata: syncedMetadata(),
        remoteRef,
      });
      const plan = createTestPlan({ epics: [epic] });

      vi.mocked(mockRepository.findById).mockResolvedValue(plan);

      const remoteData: EpicRemoteData = {
        title: 'Remote Title',
        description: 'Remote description',
        status: 'active',
        remoteRef,
      };
      vi.mocked(mockProvider.pullEpic).mockResolvedValue(ok(remoteData));

      const result = await syncService.pullFromRemote(
        plan.id,
        'gitlab',
        projectId,
      );

      expect(result.ok).toBe(true);
      if (!result.ok) return;
      expect(result.value.pulled).toBe(1);

      // Verify plan was saved with updated remote ref
      expect(mockRepository.save).toHaveBeenCalled();
    });

    it('should not overwrite conflicting entities', async () => {
      const remoteRef = makeRemoteRef();
      const epic = createTestEpic({
        syncMetadata: conflictingMetadata(),
        remoteRef,
      });
      const plan = createTestPlan({ epics: [epic] });

      vi.mocked(mockRepository.findById).mockResolvedValue(plan);

      const remoteData: EpicRemoteData = {
        title: 'Remote Title',
        description: 'Remote description',
        status: 'active',
        remoteRef,
      };
      vi.mocked(mockProvider.pullEpic).mockResolvedValue(ok(remoteData));

      const result = await syncService.pullFromRemote(
        plan.id,
        'gitlab',
        projectId,
      );

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      // Should NOT be counted as pulled
      expect(result.value.pulled).toBe(0);

      // Should be in conflicts list
      expect(result.value.conflicts).toHaveLength(1);
    });

    it('should return conflict details in SyncResult', async () => {
      const remoteRef = makeRemoteRef();
      const wiRemoteRef = makeWorkItemRemoteRef();

      const epic = createTestEpic({
        syncMetadata: conflictingMetadata(),
        remoteRef,
      });
      const workItem = createTestWorkItem(epic.id, {
        syncMetadata: conflictingMetadata(),
        remoteRef: wiRemoteRef,
      });
      const plan = createTestPlan({
        epics: [epic],
        workItems: [workItem],
      });

      vi.mocked(mockRepository.findById).mockResolvedValue(plan);

      vi.mocked(mockProvider.pullEpic).mockResolvedValue(
        ok({
          title: 'Remote Epic',
          description: 'Remote epic desc',
          status: 'active',
          remoteRef,
        }),
      );

      vi.mocked(mockProvider.pullWorkItem).mockResolvedValue(
        ok({
          title: 'Remote WI',
          description: 'Remote wi desc',
          status: 'in_progress',
          priority: 'high',
          acceptanceCriteria: ['AC 1'],
          remoteRef: wiRemoteRef,
        }),
      );

      const result = await syncService.pullFromRemote(
        plan.id,
        'gitlab',
        projectId,
      );

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      expect(result.value.conflicts).toHaveLength(2);

      const epicConflict = result.value.conflicts.find(
        (c) => c.entityType === 'epic',
      );
      expect(epicConflict).toBeDefined();
      if (!epicConflict) return;
      expect(epicConflict.localVersion).toBeDefined();
      expect(epicConflict.remoteVersion).toBeDefined();

      const wiConflict = result.value.conflicts.find(
        (c) => c.entityType === 'workItem',
      );
      expect(wiConflict).toBeDefined();
    });

    it('should skip entities without remote ref', async () => {
      const epic = createTestEpic({
        syncMetadata: locallyModifiedMetadata(),
        // No remoteRef
      });
      const plan = createTestPlan({ epics: [epic] });

      vi.mocked(mockRepository.findById).mockResolvedValue(plan);

      const result = await syncService.pullFromRemote(
        plan.id,
        'gitlab',
        projectId,
      );

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      expect(result.value.pulled).toBe(0);
      expect(mockProvider.pullEpic).not.toHaveBeenCalled();
    });

    it('should save plan after each entity pull for atomicity', async () => {
      const remoteRef1 = makeRemoteRef();
      const remoteRef2 = unwrap(
        RemoteRef.create(
          'gitlab',
          projectId,
          '43',
          'https://gitlab.example.com/milestones/2',
        ),
      );

      const epic1 = createTestEpic({
        syncMetadata: syncedMetadata(),
        remoteRef: remoteRef1,
      });
      const epic2 = createTestEpic({
        syncMetadata: syncedMetadata(),
        remoteRef: remoteRef2,
      });

      const wiRemoteRef = makeWorkItemRemoteRef();
      const workItem = createTestWorkItem(epic1.id, {
        syncMetadata: syncedMetadata(),
        remoteRef: wiRemoteRef,
      });

      const plan = createTestPlan({
        epics: [epic1, epic2],
        workItems: [workItem],
      });

      vi.mocked(mockRepository.findById).mockResolvedValue(plan);

      vi.mocked(mockProvider.pullEpic)
        .mockResolvedValueOnce(
          ok({
            title: 'Remote Epic 1',
            description: 'Remote desc 1',
            status: 'active',
            remoteRef: remoteRef1,
          }),
        )
        .mockResolvedValueOnce(
          ok({
            title: 'Remote Epic 2',
            description: 'Remote desc 2',
            status: 'active',
            remoteRef: remoteRef2,
          }),
        );

      vi.mocked(mockProvider.pullWorkItem).mockResolvedValue(
        ok({
          title: 'Remote WI',
          description: 'Remote wi desc',
          status: 'in_progress',
          priority: 'high',
          acceptanceCriteria: ['AC 1'],
          remoteRef: wiRemoteRef,
        }),
      );

      await syncService.pullFromRemote(plan.id, 'gitlab', projectId);

      // Save should be called once per pulled entity (2 epics + 1 work item = 3)
      expect(mockRepository.save).toHaveBeenCalledTimes(3);
    });

    it('should return error when plan is not found', async () => {
      vi.mocked(mockRepository.findById).mockResolvedValue(null);

      const planId = PlanId.generate();
      const result = await syncService.pullFromRemote(
        planId,
        'gitlab',
        projectId,
      );

      expect(result.ok).toBe(false);
      if (result.ok) return;
      expect(result.error).toBeInstanceOf(AggregateNotFoundError);
    });
  });

  // ── sync ────────────────────────────────────────────────────────

  describe('sync', () => {
    it('should publish then pull', async () => {
      const remoteRef = makeRemoteRef();
      const epic = createTestEpic({
        syncMetadata: locallyModifiedMetadata(),
      });
      const plan = createTestPlan({ epics: [epic] });

      vi.mocked(mockRepository.findById).mockResolvedValue(plan);
      vi.mocked(mockProvider.publishEpic).mockResolvedValue(ok(remoteRef));

      const result = await syncService.sync(plan.id, 'gitlab', projectId);

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      // Publish should have been called (for the locally modified epic)
      expect(mockProvider.publishEpic).toHaveBeenCalledOnce();
    });

    it('should return combined results', async () => {
      const epicRemoteRef = makeRemoteRef();
      const epicForPublish = createTestEpic({
        syncMetadata: locallyModifiedMetadata(),
      });
      const plan = createTestPlan({ epics: [epicForPublish] });

      vi.mocked(mockRepository.findById).mockResolvedValue(plan);
      vi.mocked(mockProvider.publishEpic).mockResolvedValue(ok(epicRemoteRef));

      const result = await syncService.sync(plan.id, 'gitlab', projectId);

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      expect(result.value.published).toBe(1);
      expect(result.value.success).toBe(true);
    });

    it('should return error if publish fails', async () => {
      vi.mocked(mockRepository.findById).mockResolvedValue(null);

      const planId = PlanId.generate();
      const result = await syncService.sync(planId, 'gitlab', projectId);

      expect(result.ok).toBe(false);
      if (result.ok) return;
      expect(result.error).toBeInstanceOf(AggregateNotFoundError);
    });
  });

  // ── resolveConflict ────────────────────────────────────────────

  describe('resolveConflict', () => {
    it('should apply local resolution (keep local)', async () => {
      const remoteRef = makeRemoteRef();
      const epic = createTestEpic({
        syncMetadata: conflictingMetadata(),
        remoteRef,
      });
      const plan = createTestPlan({ epics: [epic] });

      vi.mocked(mockRepository.findById).mockResolvedValue(plan);

      const result = await syncService.resolveConflict(
        plan.id,
        epic.id.value,
        'local',
      );

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      // Plan should be saved
      expect(mockRepository.save).toHaveBeenCalledOnce();

      // The epic's sync metadata should be marked as synced (no more conflict)
      const savedPlan = vi.mocked(mockRepository.save).mock.calls[0]?.[0];
      expect(savedPlan).toBeDefined();
      if (!savedPlan) return;

      const resolvedEpic = savedPlan.epics.find(
        (e) => e.id.value === epic.id.value,
      );
      expect(resolvedEpic).toBeDefined();
      if (!resolvedEpic) return;
      expect(resolvedEpic.syncMetadata.hasConflict).toBe(false);
      expect(resolvedEpic.syncMetadata.hasBeenSynced).toBe(true);

      // Title should remain the local value
      expect(resolvedEpic.title.value).toBe('Test Epic');
    });

    it('should apply remote resolution (overwrite with remote)', async () => {
      const remoteRef = makeRemoteRef();
      const epic = createTestEpic({
        syncMetadata: conflictingMetadata(),
        remoteRef,
      });
      const plan = createTestPlan({ epics: [epic] });

      vi.mocked(mockRepository.findById).mockResolvedValue(plan);

      const remoteData: EpicRemoteData = {
        title: 'Remote Updated Title',
        description: 'Remote updated description',
        status: 'active',
        remoteRef,
      };
      vi.mocked(mockProvider.pullEpic).mockResolvedValue(ok(remoteData));

      const result = await syncService.resolveConflict(
        plan.id,
        epic.id.value,
        'remote',
      );

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      // Provider should have been called to fetch latest remote state
      expect(mockProvider.pullEpic).toHaveBeenCalledWith(remoteRef);

      // Plan should be saved with updated remote ref and synced metadata
      expect(mockRepository.save).toHaveBeenCalledOnce();
      const savedPlan = vi.mocked(mockRepository.save).mock.calls[0]?.[0];
      expect(savedPlan).toBeDefined();
      if (!savedPlan) return;

      const resolvedEpic = savedPlan.epics.find(
        (e) => e.id.value === epic.id.value,
      );
      expect(resolvedEpic).toBeDefined();
      if (!resolvedEpic) return;
      expect(resolvedEpic.syncMetadata.hasBeenSynced).toBe(true);
    });

    it('should update sync metadata after resolution', async () => {
      const wiRemoteRef = makeWorkItemRemoteRef();
      const epicId = EpicId.generate();
      const epic = createTestEpic({ id: epicId });
      const workItem = createTestWorkItem(epicId, {
        syncMetadata: conflictingMetadata(),
        remoteRef: wiRemoteRef,
      });
      const plan = createTestPlan({
        epics: [epic],
        workItems: [workItem],
      });

      vi.mocked(mockRepository.findById).mockResolvedValue(plan);

      const result = await syncService.resolveConflict(
        plan.id,
        workItem.id.value,
        'local',
      );

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      const savedPlan = vi.mocked(mockRepository.save).mock.calls[0]?.[0];
      expect(savedPlan).toBeDefined();
      if (!savedPlan) return;

      const resolvedWi = savedPlan.workItems.find(
        (w) => w.id.value === workItem.id.value,
      );
      expect(resolvedWi).toBeDefined();
      if (!resolvedWi) return;
      expect(resolvedWi.syncMetadata.hasConflict).toBe(false);
    });

    it('should reject resolution for non-conflicting entity', async () => {
      const remoteRef = makeRemoteRef();
      const epic = createTestEpic({
        syncMetadata: syncedMetadata(),
        remoteRef,
      });
      const plan = createTestPlan({ epics: [epic] });

      vi.mocked(mockRepository.findById).mockResolvedValue(plan);

      const result = await syncService.resolveConflict(
        plan.id,
        epic.id.value,
        'local',
      );

      expect(result.ok).toBe(false);
      if (result.ok) return;
      expect(result.error).toBeInstanceOf(BusinessRuleError);
      expect(result.error.message).toContain('does not have a conflict');
    });

    it('should return error when entity is not found', async () => {
      const plan = createTestPlan({});
      vi.mocked(mockRepository.findById).mockResolvedValue(plan);

      const result = await syncService.resolveConflict(
        plan.id,
        'nonexistent-id',
        'local',
      );

      expect(result.ok).toBe(false);
      if (result.ok) return;
      expect(result.error).toBeInstanceOf(BusinessRuleError);
      expect(result.error.message).toContain('not found');
    });

    it('should return error when plan is not found', async () => {
      vi.mocked(mockRepository.findById).mockResolvedValue(null);

      const planId = PlanId.generate();
      const result = await syncService.resolveConflict(
        planId,
        'some-entity-id',
        'local',
      );

      expect(result.ok).toBe(false);
      if (result.ok) return;
      expect(result.error).toBeInstanceOf(AggregateNotFoundError);
    });

    it('should resolve work item conflict with remote resolution', async () => {
      const wiRemoteRef = makeWorkItemRemoteRef();
      const epicId = EpicId.generate();
      const epic = createTestEpic({ id: epicId });
      const workItem = createTestWorkItem(epicId, {
        syncMetadata: conflictingMetadata(),
        remoteRef: wiRemoteRef,
      });
      const plan = createTestPlan({
        epics: [epic],
        workItems: [workItem],
      });

      vi.mocked(mockRepository.findById).mockResolvedValue(plan);

      const remoteData: WorkItemRemoteData = {
        title: 'Remote WI',
        description: 'Remote description',
        status: 'in_progress',
        priority: 'high',
        acceptanceCriteria: ['Remote AC'],
        remoteRef: wiRemoteRef,
      };
      vi.mocked(mockProvider.pullWorkItem).mockResolvedValue(ok(remoteData));

      const result = await syncService.resolveConflict(
        plan.id,
        workItem.id.value,
        'remote',
      );

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      expect(mockProvider.pullWorkItem).toHaveBeenCalledWith(wiRemoteRef);
      expect(mockRepository.save).toHaveBeenCalledOnce();
    });
  });

  // ── Blocked Label Syncing ──────────────────────────────────────────

  describe('publishToRemote - blocked label syncing', () => {
    it('should add blocked label when work item has incomplete blockers', async () => {
      const epic = createTestEpic();
      const workItemA = createTestWorkItem(epic.id, {
        syncMetadata: SyncMetadata.empty(), // No local changes
        remoteRef: unwrap(RemoteRef.create('gitlab', projectId, '1')),
      });
      const workItemB = createTestWorkItem(epic.id, {
        syncMetadata: SyncMetadata.empty(), // No local changes
        remoteRef: unwrap(RemoteRef.create('gitlab', projectId, '2')),
      });

      // B depends on A (B is blocked by A)
      const dependency = Dependency.reconstitute(
        workItemB.id.value,
        workItemA.id.value,
      );

      const plan = Plan.create({
        id: PlanId.generate(),
        title: unwrap(PlanTitle.create('Test')),
        description: 'Test',
        epics: [epic],
        workItems: [workItemA, workItemB],
        dependencies: [dependency],
      });

      vi.mocked(mockRepository.findById).mockResolvedValue(plan);
      vi.mocked(mockRepository.save).mockResolvedValue(undefined);
      vi.mocked(mockProvider.publishEpic).mockResolvedValue(
        ok(unwrap(RemoteRef.create('gitlab', projectId, '1'))),
      );
      vi.mocked(mockProvider.publishWorkItem).mockResolvedValue(
        ok(unwrap(RemoteRef.create('gitlab', projectId, '2'))),
      );
      vi.mocked(mockProvider.updateWorkItemLabels).mockResolvedValue(
        ok(undefined),
      );

      const result = await syncService.publishToRemote(
        plan.id,
        'gitlab',
        projectId,
      );

      expect(result.ok).toBe(true);

      // Verify blocked label was added for workItemB (which is blocked)
      expect(mockProvider.updateWorkItemLabels).toHaveBeenCalledWith(
        expect.objectContaining({ remoteId: '2' }),
        ['blocked'], // Labels to add
        [], // Labels to remove
      );
    });

    it('should remove blocked label when work item has all blockers completed', async () => {
      const epic = createTestEpic();
      const workItemA = createTestWorkItem(epic.id, {
        syncMetadata: SyncMetadata.empty(), // No local changes
        status: WorkItemStatus.completed(), // Blocker is completed
        remoteRef: unwrap(RemoteRef.create('gitlab', projectId, '1')),
      });
      const workItemB = createTestWorkItem(epic.id, {
        syncMetadata: SyncMetadata.empty(), // No local changes
        remoteRef: unwrap(RemoteRef.create('gitlab', projectId, '2')),
      });

      // B depends on A (B is blocked by A, but A is completed)
      const dependency = Dependency.reconstitute(
        workItemB.id.value,
        workItemA.id.value,
      );

      const plan = Plan.create({
        id: PlanId.generate(),
        title: unwrap(PlanTitle.create('Test')),
        description: 'Test',
        epics: [epic],
        workItems: [workItemA, workItemB],
        dependencies: [dependency],
      });

      vi.mocked(mockRepository.findById).mockResolvedValue(plan);
      vi.mocked(mockRepository.save).mockResolvedValue(undefined);
      vi.mocked(mockProvider.publishEpic).mockResolvedValue(
        ok(unwrap(RemoteRef.create('gitlab', projectId, '1'))),
      );
      vi.mocked(mockProvider.publishWorkItem).mockResolvedValue(
        ok(unwrap(RemoteRef.create('gitlab', projectId, '2'))),
      );
      vi.mocked(mockProvider.updateWorkItemLabels).mockResolvedValue(
        ok(undefined),
      );

      const result = await syncService.publishToRemote(
        plan.id,
        'gitlab',
        projectId,
      );

      expect(result.ok).toBe(true);

      // Verify blocked label was removed for workItemB (which is unblocked)
      expect(mockProvider.updateWorkItemLabels).toHaveBeenCalledWith(
        expect.objectContaining({ remoteId: '2' }),
        [], // Labels to add
        ['blocked'], // Labels to remove
      );
    });

    it('should handle work items with no dependencies', async () => {
      const epic = createTestEpic();
      const workItem = createTestWorkItem(epic.id, {
        syncMetadata: SyncMetadata.empty(), // No local changes
        remoteRef: unwrap(RemoteRef.create('gitlab', projectId, '1')),
      });

      const plan = Plan.create({
        id: PlanId.generate(),
        title: unwrap(PlanTitle.create('Test')),
        description: 'Test',
        epics: [epic],
        workItems: [workItem],
        dependencies: [], // No dependencies
      });

      vi.mocked(mockRepository.findById).mockResolvedValue(plan);
      vi.mocked(mockRepository.save).mockResolvedValue(undefined);
      vi.mocked(mockProvider.publishEpic).mockResolvedValue(
        ok(unwrap(RemoteRef.create('gitlab', projectId, '1'))),
      );
      vi.mocked(mockProvider.publishWorkItem).mockResolvedValue(
        ok(unwrap(RemoteRef.create('gitlab', projectId, '1'))),
      );
      vi.mocked(mockProvider.updateWorkItemLabels).mockResolvedValue(
        ok(undefined),
      );

      const result = await syncService.publishToRemote(
        plan.id,
        'gitlab',
        projectId,
      );

      expect(result.ok).toBe(true);

      // Verify blocked label was removed (item has no dependencies, so not blocked)
      expect(mockProvider.updateWorkItemLabels).toHaveBeenCalledWith(
        expect.objectContaining({ remoteId: '1' }),
        [], // Labels to add
        ['blocked'], // Labels to remove
      );
    });

    it('should skip work items without remote refs', async () => {
      const epic = createTestEpic();
      const workItem = createTestWorkItem(epic.id, {
        syncMetadata: SyncMetadata.empty(), // No local changes, won't be published
        remoteRef: undefined, // No remote ref
      });

      const plan = Plan.create({
        id: PlanId.generate(),
        title: unwrap(PlanTitle.create('Test')),
        description: 'Test',
        epics: [epic],
        workItems: [workItem],
        dependencies: [],
      });

      vi.mocked(mockRepository.findById).mockResolvedValue(plan);
      vi.mocked(mockRepository.save).mockResolvedValue(undefined);

      const result = await syncService.publishToRemote(
        plan.id,
        'gitlab',
        projectId,
      );

      expect(result.ok).toBe(true);

      // updateWorkItemLabels should not be called for work items without remote refs
      expect(mockProvider.updateWorkItemLabels).not.toHaveBeenCalled();
    });

    it('should continue on label update failure', async () => {
      const epic = createTestEpic();
      const workItem = createTestWorkItem(epic.id, {
        syncMetadata: SyncMetadata.empty(), // No local changes
        remoteRef: unwrap(RemoteRef.create('gitlab', projectId, '1')),
      });

      const plan = Plan.create({
        id: PlanId.generate(),
        title: unwrap(PlanTitle.create('Test')),
        description: 'Test',
        epics: [epic],
        workItems: [workItem],
        dependencies: [],
      });

      vi.mocked(mockRepository.findById).mockResolvedValue(plan);
      vi.mocked(mockRepository.save).mockResolvedValue(undefined);
      vi.mocked(mockProvider.publishEpic).mockResolvedValue(
        ok(unwrap(RemoteRef.create('gitlab', projectId, '1'))),
      );
      vi.mocked(mockProvider.publishWorkItem).mockResolvedValue(
        ok(unwrap(RemoteRef.create('gitlab', projectId, '1'))),
      );
      vi.mocked(mockProvider.updateWorkItemLabels).mockResolvedValue(
        err(
          new BusinessRuleError('LabelUpdateFailed', 'Failed to update labels'),
        ),
      );

      const result = await syncService.publishToRemote(
        plan.id,
        'gitlab',
        projectId,
      );

      // Sync should still succeed even if label update fails
      expect(result.ok).toBe(true);
    });
  });
});
