import { describe, expect, it } from 'vitest';
import {
  Epic,
  type EpicProps,
} from '../../../../domain/planning/epic.entity.js';
import {
  Plan,
  type PlanProps,
} from '../../../../domain/planning/plan.aggregate.js';
import { Dependency } from '../../../../domain/planning/value-objects/dependency.js';
import { EpicId } from '../../../../domain/planning/value-objects/epic-id.js';
import { EpicStatus } from '../../../../domain/planning/value-objects/epic-status.js';
import { PlanId } from '../../../../domain/planning/value-objects/plan-id.js';
import { PlanTitle } from '../../../../domain/planning/value-objects/plan-title.js';
import { RemoteRef } from '../../../../domain/planning/value-objects/remote-ref.js';
import { SyncMetadata } from '../../../../domain/planning/value-objects/sync-metadata.js';
import { TaskRef } from '../../../../domain/planning/value-objects/task-ref.js';
import { WorkItemBody } from '../../../../domain/planning/value-objects/work-item-body.vo.js';
import { WorkItemId } from '../../../../domain/planning/value-objects/work-item-id.js';
import { WorkItemMetadata } from '../../../../domain/planning/value-objects/work-item-metadata.vo.js';
import { WorkItemPriority } from '../../../../domain/planning/value-objects/work-item-priority.js';
import { WorkItemStatus } from '../../../../domain/planning/value-objects/work-item-status.js';
import {
  WorkItem,
  type WorkItemProps,
} from '../../../../domain/planning/work-item.entity.js';
import { isOk } from '../../../../domain/shared/result.js';
import {
  dtoToPlan,
  dtoToWorkItem,
  planToDto,
  workItemToDto,
} from './plan.mapper.js';

function createEpicProps(overrides?: Partial<EpicProps>): EpicProps {
  const titleResult = PlanTitle.create('Test Epic');
  if (!titleResult.ok) throw new Error('Failed to create title');

  return {
    id: EpicId.generate(),
    title: titleResult.value,
    description: 'A test epic',
    status: EpicStatus.draft(),
    order: 0,
    parentEpicRef: undefined,
    remoteRef: undefined,
    syncMetadata: SyncMetadata.empty(),
    createdAt: new Date('2025-01-01T00:00:00.000Z'),
    updatedAt: new Date('2025-01-01T00:00:00.000Z'),
    ...overrides,
  };
}

function createWorkItemProps(
  epicRef: EpicId,
  overrides?: Partial<WorkItemProps>,
): WorkItemProps {
  const titleResult = PlanTitle.create('Test Work Item');
  if (!titleResult.ok) throw new Error('Failed to create title');

  const bodyResult = WorkItemBody.create('A test work item');
  if (!bodyResult.ok) throw new Error('Failed to create body');

  const props: WorkItemProps = {
    id: WorkItemId.generate(),
    title: titleResult.value,
    description: 'A test work item',
    status: WorkItemStatus.draft(),
    priority: WorkItemPriority.default(),
    epicRef,
    taskRef: undefined,
    remoteRef: undefined,
    syncMetadata: SyncMetadata.empty(),
    acceptanceCriteria: [],
    body: bodyResult.value,
    metadata: undefined,
    createdAt: new Date('2025-01-01T00:00:00.000Z'),
    updatedAt: new Date('2025-01-01T00:00:00.000Z'),
    ...overrides,
  };

  return props;
}

function createPlanProps(overrides?: Partial<PlanProps>): PlanProps {
  const titleResult = PlanTitle.create('Test Plan');
  if (!titleResult.ok) throw new Error('Failed to create title');

  return {
    id: PlanId.generate(),
    title: titleResult.value,
    description: 'A test plan',
    epics: [],
    workItems: [],
    dependencies: [],
    remoteRef: undefined,
    syncMetadata: SyncMetadata.empty(),
    createdAt: new Date('2025-01-01T00:00:00.000Z'),
    updatedAt: new Date('2025-01-01T00:00:00.000Z'),
    version: 0,
    ...overrides,
  };
}

describe('PlanMapper', () => {
  describe('planToDto', () => {
    it('should convert a full plan with epics, work items, and dependencies', () => {
      const epic = Epic.create(createEpicProps());
      const workItem1 = WorkItem.create(
        createWorkItemProps(epic.id, {
          acceptanceCriteria: ['AC1', 'AC2'],
        }),
      );
      const workItem2 = WorkItem.create(createWorkItemProps(epic.id));
      const dep = Dependency.reconstitute(
        workItem1.id.value,
        workItem2.id.value,
      );

      const plan = Plan.create(
        createPlanProps({
          epics: [epic],
          workItems: [workItem1, workItem2],
          dependencies: [dep],
          version: 3,
        }),
      );

      const dto = planToDto(plan);

      expect(dto.id).toBe(plan.id.value);
      expect(dto.title).toBe(plan.title.value);
      expect(dto.description).toBe(plan.description);
      expect(dto.epics).toHaveLength(1);
      expect(dto.workItems).toHaveLength(2);
      expect(dto.dependencies).toHaveLength(1);
      expect(dto.version).toBe(3);
      expect(dto.remoteRef).toBeNull();
    });

    it('should convert plan with remote ref', () => {
      const remoteRefResult = RemoteRef.create(
        'gitlab',
        'project-1',
        'issue-1',
        'https://gitlab.com/issue/1',
      );
      if (!remoteRefResult.ok) throw new Error('Failed to create remote ref');

      const plan = Plan.create(
        createPlanProps({ remoteRef: remoteRefResult.value }),
      );

      const dto = planToDto(plan);

      expect(dto.remoteRef).not.toBeNull();
      expect(dto.remoteRef?.provider).toBe('gitlab');
      expect(dto.remoteRef?.projectId).toBe('project-1');
      expect(dto.remoteRef?.remoteId).toBe('issue-1');
      expect(dto.remoteRef?.url).toBe('https://gitlab.com/issue/1');
    });

    it('should serialize dates as ISO 8601 strings', () => {
      const date = new Date('2025-06-15T12:30:00.000Z');
      const plan = Plan.create(
        createPlanProps({ createdAt: date, updatedAt: date }),
      );

      const dto = planToDto(plan);

      expect(dto.createdAt).toBe('2025-06-15T12:30:00.000Z');
      expect(dto.updatedAt).toBe('2025-06-15T12:30:00.000Z');
    });
  });

  describe('dtoToPlan', () => {
    it('should convert a valid DTO to a Plan', () => {
      const plan = Plan.create(createPlanProps());
      const dto = planToDto(plan);

      const result = dtoToPlan(dto);

      expect(isOk(result)).toBe(true);
      if (!isOk(result)) return;

      expect(result.value.id.value).toBe(plan.id.value);
      expect(result.value.title.value).toBe(plan.title.value);
      expect(result.value.description).toBe(plan.description);
      expect(result.value.version).toBe(plan.version);
    });

    it('should reject an invalid DTO with bad id', () => {
      const dto = planToDto(Plan.create(createPlanProps()));
      dto.id = 'not-a-uuid';

      const result = dtoToPlan(dto);

      expect(isOk(result)).toBe(false);
    });

    it('should reject an invalid DTO with empty title', () => {
      const dto = planToDto(Plan.create(createPlanProps()));
      dto.title = '';

      const result = dtoToPlan(dto);

      expect(isOk(result)).toBe(false);
    });
  });

  describe('round-trip', () => {
    it('should preserve all data through domain -> dto -> domain', () => {
      const taskRefResult = TaskRef.create('task-ref-123');
      if (!taskRefResult.ok) throw new Error('Failed to create task ref');

      const syncMeta = SyncMetadata.create({
        lastSyncedAt: new Date('2025-01-10T00:00:00.000Z'),
        lastModifiedLocally: new Date('2025-01-11T00:00:00.000Z'),
        remoteEtag: 'etag-abc',
      });

      const remoteRefResult = RemoteRef.create('github', 'proj-1', 'remote-1');
      if (!remoteRefResult.ok) throw new Error('Failed to create remote ref');

      const parentEpic = Epic.create(createEpicProps({ order: 1 }));
      const childEpic = Epic.create(
        createEpicProps({
          order: 2,
          parentEpicRef: parentEpic.id,
          remoteRef: remoteRefResult.value,
          syncMetadata: syncMeta,
        }),
      );

      const workItem = WorkItem.create(
        createWorkItemProps(parentEpic.id, {
          taskRef: taskRefResult.value,
          remoteRef: remoteRefResult.value,
          syncMetadata: syncMeta,
          acceptanceCriteria: ['Criteria 1', 'Criteria 2'],
        }),
      );

      const dep = Dependency.reconstitute(
        workItem.id.value,
        WorkItemId.generate().value,
      );

      const original = Plan.create(
        createPlanProps({
          epics: [parentEpic, childEpic],
          workItems: [workItem],
          dependencies: [dep],
          remoteRef: remoteRefResult.value,
          syncMetadata: syncMeta,
          version: 5,
        }),
      );

      const dto = planToDto(original);
      const result = dtoToPlan(dto);

      expect(isOk(result)).toBe(true);
      if (!isOk(result)) return;

      const restored = result.value;

      // Plan-level
      expect(restored.id.value).toBe(original.id.value);
      expect(restored.title.value).toBe(original.title.value);
      expect(restored.description).toBe(original.description);
      expect(restored.version).toBe(original.version);
      expect(restored.createdAt.toISOString()).toBe(
        original.createdAt.toISOString(),
      );

      // Epics
      expect(restored.epics).toHaveLength(2);
      expect(restored.epics[0]?.id.value).toBe(parentEpic.id.value);
      expect(restored.epics[1]?.parentEpicRef?.value).toBe(parentEpic.id.value);
      expect(restored.epics[1]?.remoteRef?.provider).toBe('github');

      // Work items
      expect(restored.workItems).toHaveLength(1);
      expect(restored.workItems[0]?.taskRef?.value).toBe('task-ref-123');
      expect(restored.workItems[0]?.acceptanceCriteria).toEqual([
        'Criteria 1',
        'Criteria 2',
      ]);

      // Dependencies
      expect(restored.dependencies).toHaveLength(1);
      expect(restored.dependencies[0]?.fromId).toBe(dep.fromId);
      expect(restored.dependencies[0]?.toId).toBe(dep.toId);

      // SyncMetadata
      expect(restored.syncMetadata.lastSyncedAt?.toISOString()).toBe(
        syncMeta.lastSyncedAt?.toISOString(),
      );
      expect(restored.syncMetadata.remoteEtag).toBe('etag-abc');

      // RemoteRef
      expect(restored.remoteRef?.provider).toBe('github');
      expect(restored.remoteRef?.projectId).toBe('proj-1');
    });
  });

  describe('edge cases', () => {
    it('should handle empty collections', () => {
      const plan = Plan.create(createPlanProps());
      const dto = planToDto(plan);
      const result = dtoToPlan(dto);

      expect(isOk(result)).toBe(true);
      if (!isOk(result)) return;

      expect(result.value.epics).toHaveLength(0);
      expect(result.value.workItems).toHaveLength(0);
      expect(result.value.dependencies).toHaveLength(0);
    });

    it('should handle null remote refs', () => {
      const plan = Plan.create(createPlanProps());
      const dto = planToDto(plan);

      expect(dto.remoteRef).toBeNull();

      const result = dtoToPlan(dto);
      expect(isOk(result)).toBe(true);
      if (!isOk(result)) return;

      expect(result.value.remoteRef).toBeUndefined();
    });

    it('should handle null sync metadata dates', () => {
      const plan = Plan.create(createPlanProps());
      const dto = planToDto(plan);

      expect(dto.syncMetadata.lastSyncedAt).toBeNull();

      const result = dtoToPlan(dto);
      expect(isOk(result)).toBe(true);
      if (!isOk(result)) return;

      expect(result.value.syncMetadata.lastSyncedAt).toBeUndefined();
      expect(result.value.syncMetadata.hasBeenSynced).toBe(false);
    });
  });

  describe('execution plan fields', () => {
    it('should convert workItem with files to DTO', () => {
      const epic = Epic.create(createEpicProps());
      const bodyResult = WorkItemBody.create('Test body');
      if (!bodyResult.ok) throw new Error('Failed to create body');
      const metadataResult = WorkItemMetadata.create('execution-plan', {
        files: ['src/domain/entity.ts', 'src/domain/entity.test.ts'],
      });
      if (!metadataResult.ok) throw new Error('Failed to create metadata');

      const workItem = WorkItem.create(
        createWorkItemProps(epic.id, {
          body: bodyResult.value,
          metadata: metadataResult.value,
        }),
      );
      const plan = Plan.create(
        createPlanProps({ epics: [epic], workItems: [workItem] }),
      );

      const dto = planToDto(plan);

      expect(dto.workItems[0]?.files).toEqual([
        'src/domain/entity.ts',
        'src/domain/entity.test.ts',
      ]);
    });

    it('should convert workItem with testCases to DTO', () => {
      const epic = Epic.create(createEpicProps());
      const bodyResult = WorkItemBody.create('Test body');
      if (!bodyResult.ok) throw new Error('Failed to create body');
      const metadataResult = WorkItemMetadata.create('execution-plan', {
        testCases: 'describe("test", () => { it("works", () => {}) })',
      });
      if (!metadataResult.ok) throw new Error('Failed to create metadata');

      const workItem = WorkItem.create(
        createWorkItemProps(epic.id, {
          body: bodyResult.value,
          metadata: metadataResult.value,
        }),
      );
      const plan = Plan.create(
        createPlanProps({ epics: [epic], workItems: [workItem] }),
      );

      const dto = planToDto(plan);

      expect(dto.workItems[0]?.testCases).toBe(
        'describe("test", () => { it("works", () => {}) })',
      );
    });

    it('should convert workItem with additionalNotes to DTO', () => {
      const epic = Epic.create(createEpicProps());
      const bodyResult = WorkItemBody.create('Test body');
      if (!bodyResult.ok) throw new Error('Failed to create body');
      const metadataResult = WorkItemMetadata.create('execution-plan', {
        additionalNotes: 'Be careful with migrations',
      });
      if (!metadataResult.ok) throw new Error('Failed to create metadata');

      const workItem = WorkItem.create(
        createWorkItemProps(epic.id, {
          body: bodyResult.value,
          metadata: metadataResult.value,
        }),
      );
      const plan = Plan.create(
        createPlanProps({ epics: [epic], workItems: [workItem] }),
      );

      const dto = planToDto(plan);

      expect(dto.workItems[0]?.additionalNotes).toBe(
        'Be careful with migrations',
      );
    });

    it('should convert workItem with architectureNotes to DTO', () => {
      const epic = Epic.create(createEpicProps());
      const bodyResult = WorkItemBody.create('Test body');
      if (!bodyResult.ok) throw new Error('Failed to create body');
      const metadataResult = WorkItemMetadata.create('execution-plan', {
        architectureNotes: 'Follow DDD patterns',
      });
      if (!metadataResult.ok) throw new Error('Failed to create metadata');

      const workItem = WorkItem.create(
        createWorkItemProps(epic.id, {
          body: bodyResult.value,
          metadata: metadataResult.value,
        }),
      );
      const plan = Plan.create(
        createPlanProps({ epics: [epic], workItems: [workItem] }),
      );

      const dto = planToDto(plan);

      expect(dto.workItems[0]?.architectureNotes).toBe('Follow DDD patterns');
    });

    it('should convert workItem with all execution plan fields to DTO', () => {
      const epic = Epic.create(createEpicProps());
      const bodyResult = WorkItemBody.create('Test body');
      if (!bodyResult.ok) throw new Error('Failed to create body');
      const metadataResult = WorkItemMetadata.create('execution-plan', {
        files: ['src/file1.ts', 'src/file2.ts'],
        testCases: 'test code',
        additionalNotes: 'additional context',
        architectureNotes: 'SOLID principles',
      });
      if (!metadataResult.ok) throw new Error('Failed to create metadata');

      const workItem = WorkItem.create(
        createWorkItemProps(epic.id, {
          body: bodyResult.value,
          metadata: metadataResult.value,
        }),
      );
      const plan = Plan.create(
        createPlanProps({ epics: [epic], workItems: [workItem] }),
      );

      const dto = planToDto(plan);

      expect(dto.workItems[0]?.files).toEqual(['src/file1.ts', 'src/file2.ts']);
      expect(dto.workItems[0]?.testCases).toBe('test code');
      expect(dto.workItems[0]?.additionalNotes).toBe('additional context');
      expect(dto.workItems[0]?.architectureNotes).toBe('SOLID principles');
    });

    it('should convert undefined execution plan fields to null in DTO', () => {
      const epic = Epic.create(createEpicProps());
      const workItem = WorkItem.create(createWorkItemProps(epic.id));
      const plan = Plan.create(
        createPlanProps({ epics: [epic], workItems: [workItem] }),
      );

      const dto = planToDto(plan);

      expect(dto.workItems[0]?.files).toBeNull();
      expect(dto.workItems[0]?.testCases).toBeNull();
      expect(dto.workItems[0]?.additionalNotes).toBeNull();
      expect(dto.workItems[0]?.architectureNotes).toBeNull();
    });

    it('should convert DTO with execution plan fields to domain', () => {
      const epic = Epic.create(createEpicProps());
      const bodyResult = WorkItemBody.create('Test body');
      if (!bodyResult.ok) throw new Error('Failed to create body');
      const metadataResult = WorkItemMetadata.create('execution-plan', {
        files: ['src/test.ts'],
        testCases: 'test',
        additionalNotes: 'notes',
        architectureNotes: 'arch',
      });
      if (!metadataResult.ok) throw new Error('Failed to create metadata');

      const workItem = WorkItem.create(
        createWorkItemProps(epic.id, {
          body: bodyResult.value,
          metadata: metadataResult.value,
        }),
      );
      const plan = Plan.create(
        createPlanProps({ epics: [epic], workItems: [workItem] }),
      );

      const dto = planToDto(plan);
      const result = dtoToPlan(dto);

      expect(isOk(result)).toBe(true);
      if (!isOk(result)) return;

      const restored = result.value;
      const execData = restored.workItems[0]?.getExecutionPlanMetadata();
      expect(execData?.files).toEqual(['src/test.ts']);
      expect(execData?.testCases).toBe('test');
      expect(execData?.additionalNotes).toBe('notes');
      expect(execData?.architectureNotes).toBe('arch');
    });

    it('should convert DTO with null execution plan fields to undefined', () => {
      const epic = Epic.create(createEpicProps());
      const workItem = WorkItem.create(createWorkItemProps(epic.id));
      const plan = Plan.create(
        createPlanProps({ epics: [epic], workItems: [workItem] }),
      );

      const dto = planToDto(plan);
      const result = dtoToPlan(dto);

      expect(isOk(result)).toBe(true);
      if (!isOk(result)) return;

      const restored = result.value;
      const workItemMetadata =
        restored.workItems[0]?.getExecutionPlanMetadata();
      expect(workItemMetadata?.files).toBeUndefined();
      expect(workItemMetadata?.testCases).toBeUndefined();
      expect(workItemMetadata?.additionalNotes).toBeUndefined();
      expect(workItemMetadata?.architectureNotes).toBeUndefined();
    });

    it('should defensively copy files array during round-trip', () => {
      const epic = Epic.create(createEpicProps());
      const bodyResult = WorkItemBody.create('Test body');
      if (!bodyResult.ok) throw new Error('Failed to create body');
      const files = ['src/original.ts'];
      const metadataResult = WorkItemMetadata.create('execution-plan', {
        files,
      });
      if (!metadataResult.ok) throw new Error('Failed to create metadata');

      const workItem = WorkItem.create(
        createWorkItemProps(epic.id, {
          body: bodyResult.value,
          metadata: metadataResult.value,
        }),
      );
      const plan = Plan.create(
        createPlanProps({ epics: [epic], workItems: [workItem] }),
      );

      const dto = planToDto(plan);
      files.push('src/mutated.ts');

      expect(dto.workItems[0]?.files).toEqual(['src/original.ts']);
      expect(dto.workItems[0]?.files).not.toContain('src/mutated.ts');

      const result = dtoToPlan(dto);
      expect(isOk(result)).toBe(true);
      if (!isOk(result)) return;

      const restored = result.value;
      const execData = restored.workItems[0]?.getExecutionPlanMetadata();
      expect(execData?.files).toEqual(['src/original.ts']);
    });

    it('should preserve execution plan fields through full round-trip', () => {
      const epic = Epic.create(createEpicProps());
      const bodyResult = WorkItemBody.create('Test body content');
      if (!bodyResult.ok) throw new Error('Failed to create body');
      const metadataResult = WorkItemMetadata.create('execution-plan', {
        files: ['src/file1.ts', 'src/file2.ts'],
        testCases: 'comprehensive test suite',
        additionalNotes: 'requires database setup',
        architectureNotes: 'uses repository pattern',
      });
      if (!metadataResult.ok) throw new Error('Failed to create metadata');

      const workItem = WorkItem.create(
        createWorkItemProps(epic.id, {
          body: bodyResult.value,
          metadata: metadataResult.value,
          acceptanceCriteria: ['AC1', 'AC2'],
        }),
      );
      const original = Plan.create(
        createPlanProps({ epics: [epic], workItems: [workItem] }),
      );

      const dto = planToDto(original);
      const result = dtoToPlan(dto);

      expect(isOk(result)).toBe(true);
      if (!isOk(result)) return;

      const restored = result.value;
      const execData = restored.workItems[0]?.getExecutionPlanMetadata();
      expect(execData?.files).toEqual(['src/file1.ts', 'src/file2.ts']);
      expect(execData?.testCases).toBe('comprehensive test suite');
      expect(execData?.additionalNotes).toBe('requires database setup');
      expect(execData?.architectureNotes).toBe('uses repository pattern');
      expect(restored.workItems[0]?.acceptanceCriteria).toEqual(['AC1', 'AC2']);
    });
  });

  describe('migration from legacy format', () => {
    it('should migrate legacy DTO (no body field) to new domain format', () => {
      const epic = Epic.create(createEpicProps());
      const epicDto = {
        id: epic.id.value,
        title: epic.title.value,
        description: epic.description,
        status: epic.status.value,
        order: epic.order,
        parentEpicRef: null,
        remoteRef: null,
        syncMetadata: {
          lastSyncedAt: null,
          lastModifiedLocally: null,
          lastModifiedRemotely: null,
          remoteEtag: null,
        },
        createdAt: epic.createdAt.toISOString(),
        updatedAt: epic.updatedAt.toISOString(),
      };

      // Legacy DTO format (no body, no metadata fields)
      const legacyDto = {
        id: WorkItemId.generate().value,
        title: 'Legacy Work Item',
        description: 'This is the legacy description',
        status: 'draft',
        priority: 'medium',
        epicRef: epic.id.value,
        taskRef: null,
        remoteRef: null,
        syncMetadata: {
          lastSyncedAt: null,
          lastModifiedLocally: null,
          lastModifiedRemotely: null,
          remoteEtag: null,
        },
        acceptanceCriteria: ['AC1'],
        files: ['src/legacy.ts'],
        testCases: 'legacy test cases',
        additionalNotes: 'legacy notes',
        architectureNotes: 'legacy arch notes',
        createdAt: new Date('2025-01-01T00:00:00.000Z').toISOString(),
        updatedAt: new Date('2025-01-01T00:00:00.000Z').toISOString(),
        // Note: body and metadata fields are missing (legacy format)
      };

      const planDto = {
        id: PlanId.generate().value,
        title: 'Test Plan',
        description: 'A test plan',
        epics: [epicDto],
        workItems: [legacyDto],
        dependencies: [],
        remoteRef: null,
        syncMetadata: {
          lastSyncedAt: null,
          lastModifiedLocally: null,
          lastModifiedRemotely: null,
          remoteEtag: null,
        },
        createdAt: new Date('2025-01-01T00:00:00.000Z').toISOString(),
        updatedAt: new Date('2025-01-01T00:00:00.000Z').toISOString(),
        version: 0,
      };

      const result = dtoToPlan(planDto);

      expect(isOk(result)).toBe(true);
      if (!isOk(result)) return;

      const plan = result.value;
      expect(plan.workItems).toHaveLength(1);

      const workItem = plan.workItems[0];
      expect(workItem).toBeDefined();
      if (!workItem) return;

      // Body should be migrated from description
      expect(workItem.body.content).toBe('This is the legacy description');

      // Metadata should be created from legacy fields
      expect(workItem.metadata).toBeDefined();
      expect(workItem.metadata?.templateType).toBe('execution-plan');

      const execData = workItem.getExecutionPlanMetadata();
      expect(execData).toBeDefined();
      expect(execData?.files).toEqual(['src/legacy.ts']);
      expect(execData?.testCases).toBe('legacy test cases');
      expect(execData?.additionalNotes).toBe('legacy notes');
      expect(execData?.architectureNotes).toBe('legacy arch notes');
    });

    it('should migrate legacy DTO with partial execution plan fields', () => {
      const epic = Epic.create(createEpicProps());

      // Legacy DTO with only some execution plan fields
      const legacyDto = {
        id: WorkItemId.generate().value,
        title: 'Partial Legacy',
        description: 'Description only',
        status: 'draft',
        priority: 'medium',
        epicRef: epic.id.value,
        taskRef: null,
        remoteRef: null,
        syncMetadata: {
          lastSyncedAt: null,
          lastModifiedLocally: null,
          lastModifiedRemotely: null,
          remoteEtag: null,
        },
        acceptanceCriteria: [],
        files: ['src/file.ts'],
        testCases: null,
        additionalNotes: null,
        architectureNotes: null,
        createdAt: new Date('2025-01-01T00:00:00.000Z').toISOString(),
        updatedAt: new Date('2025-01-01T00:00:00.000Z').toISOString(),
      };

      const result = dtoToWorkItem(legacyDto);

      expect(isOk(result)).toBe(true);
      if (!isOk(result)) return;

      const workItem = result.value;
      expect(workItem.body.content).toBe('Description only');
      expect(workItem.metadata).toBeDefined();

      const execData = workItem.getExecutionPlanMetadata();
      expect(execData?.files).toEqual(['src/file.ts']);
      expect(execData?.testCases).toBeUndefined();
      expect(execData?.additionalNotes).toBeUndefined();
      expect(execData?.architectureNotes).toBeUndefined();
    });

    it('should not create metadata for legacy DTO with no execution plan fields', () => {
      const epic = Epic.create(createEpicProps());

      // Legacy DTO without any execution plan fields
      const legacyDto = {
        id: WorkItemId.generate().value,
        title: 'Simple Legacy',
        description: 'Just a description',
        status: 'draft',
        priority: 'medium',
        epicRef: epic.id.value,
        taskRef: null,
        remoteRef: null,
        syncMetadata: {
          lastSyncedAt: null,
          lastModifiedLocally: null,
          lastModifiedRemotely: null,
          remoteEtag: null,
        },
        acceptanceCriteria: [],
        files: null,
        testCases: null,
        additionalNotes: null,
        architectureNotes: null,
        createdAt: new Date('2025-01-01T00:00:00.000Z').toISOString(),
        updatedAt: new Date('2025-01-01T00:00:00.000Z').toISOString(),
      };

      const result = dtoToWorkItem(legacyDto);

      expect(isOk(result)).toBe(true);
      if (!isOk(result)) return;

      const workItem = result.value;
      expect(workItem.body.content).toBe('Just a description');
      expect(workItem.metadata).toBeUndefined();
    });
  });

  describe('new format with body and metadata', () => {
    it('should handle new format with body and metadata', () => {
      const epic = Epic.create(createEpicProps());
      const bodyResult = WorkItemBody.create('New format body content');
      if (!bodyResult.ok) throw new Error('Failed to create body');

      const metadataResult = WorkItemMetadata.create('execution-plan', {
        files: ['src/new.ts'],
        testCases: 'new test cases',
      });
      if (!metadataResult.ok) throw new Error('Failed to create metadata');

      const workItem = WorkItem.create(
        createWorkItemProps(epic.id, {
          body: bodyResult.value,
          metadata: metadataResult.value,
        }),
      );

      const dto = workItemToDto(workItem);

      // Should have both new and old format
      expect(dto.body).toBe('New format body content');
      expect(dto.metadata).toBeDefined();
      expect(dto.metadata?.templateType).toBe('execution-plan');
      expect(dto.metadata?.data).toEqual({
        files: ['src/new.ts'],
        testCases: 'new test cases',
      });

      // Backward compatibility: old fields should also be populated
      expect(dto.files).toEqual(['src/new.ts']);
      expect(dto.testCases).toBe('new test cases');
      expect(dto.additionalNotes).toBeNull();
      expect(dto.architectureNotes).toBeNull();
    });

    it('should round-trip new format correctly', () => {
      const epic = Epic.create(createEpicProps());
      const bodyResult = WorkItemBody.create('Round-trip body');
      if (!bodyResult.ok) throw new Error('Failed to create body');

      const metadataResult = WorkItemMetadata.create('execution-plan', {
        files: ['src/round.ts'],
        additionalNotes: 'Important note',
      });
      if (!metadataResult.ok) throw new Error('Failed to create metadata');

      const original = WorkItem.create(
        createWorkItemProps(epic.id, {
          body: bodyResult.value,
          metadata: metadataResult.value,
        }),
      );

      const dto = workItemToDto(original);
      const result = dtoToWorkItem(dto);

      expect(isOk(result)).toBe(true);
      if (!isOk(result)) return;

      const restored = result.value;
      expect(restored.body.content).toBe('Round-trip body');
      expect(restored.metadata?.templateType).toBe('execution-plan');

      const execData = restored.getExecutionPlanMetadata();
      expect(execData?.files).toEqual(['src/round.ts']);
      expect(execData?.additionalNotes).toBe('Important note');
    });

    it('should handle new format without metadata', () => {
      const epic = Epic.create(createEpicProps());
      const bodyResult = WorkItemBody.create('Body without metadata');
      if (!bodyResult.ok) throw new Error('Failed to create body');

      const workItem = WorkItem.create(
        createWorkItemProps(epic.id, {
          body: bodyResult.value,
          metadata: undefined,
        }),
      );

      const dto = workItemToDto(workItem);

      expect(dto.body).toBe('Body without metadata');
      expect(dto.metadata).toBeUndefined();
      expect(dto.files).toBeNull();
      expect(dto.testCases).toBeNull();
      expect(dto.additionalNotes).toBeNull();
      expect(dto.architectureNotes).toBeNull();
    });

    it('should handle non-execution-plan metadata types', () => {
      const epic = Epic.create(createEpicProps());
      const bodyResult = WorkItemBody.create('Custom template body');
      if (!bodyResult.ok) throw new Error('Failed to create body');

      const metadataResult = WorkItemMetadata.create('custom-template', {
        customField: 'custom value',
      });
      if (!metadataResult.ok) throw new Error('Failed to create metadata');

      const workItem = WorkItem.create(
        createWorkItemProps(epic.id, {
          body: bodyResult.value,
          metadata: metadataResult.value,
        }),
      );

      const dto = workItemToDto(workItem);

      expect(dto.body).toBe('Custom template body');
      expect(dto.metadata?.templateType).toBe('custom-template');
      expect(dto.metadata?.data).toEqual({ customField: 'custom value' });

      // Legacy fields should be null since it's not execution-plan type
      expect(dto.files).toBeNull();
      expect(dto.testCases).toBeNull();
      expect(dto.additionalNotes).toBeNull();
      expect(dto.architectureNotes).toBeNull();
    });
  });
});
