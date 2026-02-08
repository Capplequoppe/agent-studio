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
import { WorkItemId } from '../../../../domain/planning/value-objects/work-item-id.js';
import { WorkItemPriority } from '../../../../domain/planning/value-objects/work-item-priority.js';
import { WorkItemStatus } from '../../../../domain/planning/value-objects/work-item-status.js';
import {
  WorkItem,
  type WorkItemProps,
} from '../../../../domain/planning/work-item.entity.js';
import { isOk } from '../../../../domain/shared/result.js';
import { dtoToPlan, planToDto } from './plan.mapper.js';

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
    createdAt: new Date('2025-01-01T00:00:00.000Z'),
    updatedAt: new Date('2025-01-01T00:00:00.000Z'),
    ...overrides,
  };

  // Conditionally add execution plan fields if provided in overrides
  if (overrides?.files !== undefined) props.files = overrides.files;
  if (overrides?.testCases !== undefined) props.testCases = overrides.testCases;
  if (overrides?.additionalNotes !== undefined)
    props.additionalNotes = overrides.additionalNotes;
  if (overrides?.architectureNotes !== undefined)
    props.architectureNotes = overrides.architectureNotes;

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
      const workItem = WorkItem.create(
        createWorkItemProps(epic.id, {
          files: ['src/domain/entity.ts', 'src/domain/entity.test.ts'],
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
      const workItem = WorkItem.create(
        createWorkItemProps(epic.id, {
          testCases: 'describe("test", () => { it("works", () => {}) })',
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
      const workItem = WorkItem.create(
        createWorkItemProps(epic.id, {
          additionalNotes: 'Be careful with migrations',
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
      const workItem = WorkItem.create(
        createWorkItemProps(epic.id, {
          architectureNotes: 'Follow DDD patterns',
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
      const workItem = WorkItem.create(
        createWorkItemProps(epic.id, {
          files: ['src/file1.ts', 'src/file2.ts'],
          testCases: 'test code',
          additionalNotes: 'additional context',
          architectureNotes: 'SOLID principles',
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
      const workItem = WorkItem.create(
        createWorkItemProps(epic.id, {
          files: ['src/test.ts'],
          testCases: 'test',
          additionalNotes: 'notes',
          architectureNotes: 'arch',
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
      expect(restored.workItems[0]?.files).toEqual(['src/test.ts']);
      expect(restored.workItems[0]?.testCases).toBe('test');
      expect(restored.workItems[0]?.additionalNotes).toBe('notes');
      expect(restored.workItems[0]?.architectureNotes).toBe('arch');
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
      expect(restored.workItems[0]?.files).toBeUndefined();
      expect(restored.workItems[0]?.testCases).toBeUndefined();
      expect(restored.workItems[0]?.additionalNotes).toBeUndefined();
      expect(restored.workItems[0]?.architectureNotes).toBeUndefined();
    });

    it('should defensively copy files array during round-trip', () => {
      const epic = Epic.create(createEpicProps());
      const files = ['src/original.ts'];
      const workItem = WorkItem.create(createWorkItemProps(epic.id, { files }));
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
      expect(restored.workItems[0]?.files).toEqual(['src/original.ts']);
    });

    it('should preserve execution plan fields through full round-trip', () => {
      const epic = Epic.create(createEpicProps());
      const workItem = WorkItem.create(
        createWorkItemProps(epic.id, {
          files: ['src/file1.ts', 'src/file2.ts'],
          testCases: 'comprehensive test suite',
          additionalNotes: 'requires database setup',
          architectureNotes: 'uses repository pattern',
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
      expect(restored.workItems[0]?.files).toEqual([
        'src/file1.ts',
        'src/file2.ts',
      ]);
      expect(restored.workItems[0]?.testCases).toBe('comprehensive test suite');
      expect(restored.workItems[0]?.additionalNotes).toBe(
        'requires database setup',
      );
      expect(restored.workItems[0]?.architectureNotes).toBe(
        'uses repository pattern',
      );
      expect(restored.workItems[0]?.acceptanceCriteria).toEqual(['AC1', 'AC2']);
    });
  });
});
