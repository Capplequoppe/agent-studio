import { describe, expect, it } from 'vitest';
import { Epic } from '../../domain/planning/epic.entity.js';
import { Plan } from '../../domain/planning/plan.aggregate.js';
import { Dependency } from '../../domain/planning/value-objects/dependency.js';
import { EpicId } from '../../domain/planning/value-objects/epic-id.js';
import { EpicStatus } from '../../domain/planning/value-objects/epic-status.js';
import { PlanId } from '../../domain/planning/value-objects/plan-id.js';
import { PlanTitle } from '../../domain/planning/value-objects/plan-title.js';
import { RemoteRef } from '../../domain/planning/value-objects/remote-ref.js';
import { SyncMetadata } from '../../domain/planning/value-objects/sync-metadata.js';
import { TaskRef } from '../../domain/planning/value-objects/task-ref.js';
import { WorkItemBody } from '../../domain/planning/value-objects/work-item-body.vo.js';
import { WorkItemId } from '../../domain/planning/value-objects/work-item-id.js';
import { WorkItemMetadata } from '../../domain/planning/value-objects/work-item-metadata.vo.js';
import { WorkItemPriority } from '../../domain/planning/value-objects/work-item-priority.js';
import { WorkItemStatus } from '../../domain/planning/value-objects/work-item-status.js';
import { WorkItem } from '../../domain/planning/work-item.entity.js';
import type {
  CreateEpicRequestDto,
  CreatePlanRequestDto,
  CreateWorkItemRequestDto,
  UpdateEpicRequestDto,
  UpdatePlanRequestDto,
  UpdateWorkItemRequestDto,
} from '../dto/planning.dto.js';
import { PlanningMapper } from './planning.mapper.js';

// ── Test Factories ─────────────────────────────────────────────────

function createTestPlan(overrides?: {
  id?: PlanId;
  title?: PlanTitle;
  description?: string;
  epics?: Epic[];
  workItems?: WorkItem[];
  dependencies?: Dependency[];
  remoteRef?: RemoteRef;
  syncMetadata?: SyncMetadata;
  createdAt?: Date;
  updatedAt?: Date;
}): Plan {
  const planId = overrides?.id ?? PlanId.generate();
  const titleResult = PlanTitle.create(overrides?.title?.value ?? 'Test Plan');
  if (!titleResult.ok) throw new Error('Failed to create title');

  const now = new Date('2023-01-01T00:00:00.000Z');

  return Plan.create({
    id: planId,
    title: titleResult.value,
    description: overrides?.description ?? 'Test plan description',
    epics: overrides?.epics ?? [],
    workItems: overrides?.workItems ?? [],
    dependencies: overrides?.dependencies ?? [],
    remoteRef: overrides?.remoteRef,
    syncMetadata: overrides?.syncMetadata ?? SyncMetadata.empty(),
    createdAt: overrides?.createdAt ?? now,
    updatedAt: overrides?.updatedAt ?? now,
    version: 0,
  });
}

function createTestEpic(overrides?: {
  id?: EpicId;
  title?: PlanTitle;
  description?: string;
  status?: EpicStatus;
  order?: number;
  parentEpicRef?: EpicId;
  remoteRef?: RemoteRef;
  syncMetadata?: SyncMetadata;
  createdAt?: Date;
  updatedAt?: Date;
}): Epic {
  const epicId = overrides?.id ?? EpicId.generate();
  const titleResult = PlanTitle.create(overrides?.title?.value ?? 'Test Epic');
  if (!titleResult.ok) throw new Error('Failed to create title');

  const now = new Date('2023-01-01T00:00:00.000Z');

  return Epic.create({
    id: epicId,
    title: titleResult.value,
    description: overrides?.description ?? 'Test epic description',
    status: overrides?.status ?? EpicStatus.draft(),
    order: overrides?.order ?? 1,
    parentEpicRef: overrides?.parentEpicRef,
    remoteRef: overrides?.remoteRef,
    syncMetadata: overrides?.syncMetadata ?? SyncMetadata.empty(),
    createdAt: overrides?.createdAt ?? now,
    updatedAt: overrides?.updatedAt ?? now,
  });
}

function createTestWorkItem(overrides?: {
  id?: WorkItemId;
  title?: PlanTitle;
  description?: string;
  status?: WorkItemStatus;
  priority?: WorkItemPriority;
  epicRef?: EpicId;
  taskRef?: TaskRef;
  remoteRef?: RemoteRef;
  syncMetadata?: SyncMetadata;
  acceptanceCriteria?: string[];
  files?: string[];
  testCases?: string;
  additionalNotes?: string;
  architectureNotes?: string;
  createdAt?: Date;
  updatedAt?: Date;
}): WorkItem {
  const workItemId = overrides?.id ?? WorkItemId.generate();
  const titleResult = PlanTitle.create(
    overrides?.title?.value ?? 'Test Work Item',
  );
  if (!titleResult.ok) throw new Error('Failed to create title');

  const bodyResult = WorkItemBody.create(
    overrides?.description ?? 'Test work item description',
  );
  if (!bodyResult.ok) throw new Error('Failed to create body');

  const now = new Date('2023-01-01T00:00:00.000Z');

  // Create metadata if any execution plan fields are provided
  let metadata: WorkItemMetadata | undefined;
  if (
    overrides?.files ||
    overrides?.testCases ||
    overrides?.additionalNotes ||
    overrides?.architectureNotes
  ) {
    const data: Record<string, unknown> = {};
    if (overrides?.files) data.files = overrides.files;
    if (overrides?.testCases) data.testCases = overrides.testCases;
    if (overrides?.additionalNotes)
      data.additionalNotes = overrides.additionalNotes;
    if (overrides?.architectureNotes)
      data.architectureNotes = overrides.architectureNotes;

    const metadataResult = WorkItemMetadata.create('execution-plan', data);
    if (!metadataResult.ok) throw new Error('Failed to create metadata');
    metadata = metadataResult.value;
  }

  return WorkItem.create({
    id: workItemId,
    title: titleResult.value,
    description: overrides?.description ?? 'Test work item description',
    status: overrides?.status ?? WorkItemStatus.draft(),
    priority: overrides?.priority ?? WorkItemPriority.medium(),
    epicRef: overrides?.epicRef ?? EpicId.generate(),
    taskRef: overrides?.taskRef,
    remoteRef: overrides?.remoteRef,
    syncMetadata: overrides?.syncMetadata ?? SyncMetadata.empty(),
    acceptanceCriteria: overrides?.acceptanceCriteria ?? [
      'Acceptance criterion 1',
      'Acceptance criterion 2',
    ],
    body: bodyResult.value,
    metadata,
    createdAt: overrides?.createdAt ?? now,
    updatedAt: overrides?.updatedAt ?? now,
  });
}

function createTestDependency(
  fromId: WorkItemId,
  toId: WorkItemId,
): Dependency {
  return Dependency.reconstitute(fromId.value, toId.value);
}

// ── Plan Response Mapping ──────────────────────────────────────────

describe('PlanningMapper - planToResponseDto', () => {
  it('should map plan with all required fields', () => {
    const plan = createTestPlan({
      description: 'A comprehensive test plan',
    });

    const dto = PlanningMapper.planToResponseDto(plan);

    expect(dto.id).toBe(plan.id.value);
    expect(dto.title).toBe(plan.title.value);
    expect(dto.description).toBe('A comprehensive test plan');
    expect(dto.remoteRef).toBe(null);
    expect(dto.epics).toEqual([]);
    expect(dto.workItems).toEqual([]);
    expect(dto.dependencies).toEqual([]);
    expect(dto.createdAt).toBeInstanceOf(Date);
    expect(dto.updatedAt).toBeInstanceOf(Date);
  });

  it('should map plan with remoteRef', () => {
    const remoteRefResult = RemoteRef.create(
      'gitlab',
      'project-123',
      'milestone-456',
      'https://gitlab.com/project-123/milestones/456',
    );
    if (!remoteRefResult.ok) throw new Error('Failed to create remoteRef');

    const plan = createTestPlan({
      remoteRef: remoteRefResult.value,
    });

    const dto = PlanningMapper.planToResponseDto(plan);

    expect(dto.remoteRef).toBe('https://gitlab.com/project-123/milestones/456');
  });

  it('should map plan with nested epics', () => {
    const epic1 = createTestEpic({
      description: 'Epic 1',
      order: 1,
    });
    const epic2 = createTestEpic({
      description: 'Epic 2',
      order: 2,
    });

    const plan = createTestPlan({
      epics: [epic1, epic2],
    });

    const dto = PlanningMapper.planToResponseDto(plan);

    expect(dto.epics).toHaveLength(2);
    expect(dto.epics[0]?.id).toBe(epic1.id.value);
    expect(dto.epics[0]?.description).toBe('Epic 1');
    expect(dto.epics[1]?.id).toBe(epic2.id.value);
    expect(dto.epics[1]?.description).toBe('Epic 2');
  });

  it('should map plan with nested work items', () => {
    const epicId = EpicId.generate();
    const workItem1 = createTestWorkItem({
      description: 'Work Item 1',
      epicRef: epicId,
    });
    const workItem2 = createTestWorkItem({
      description: 'Work Item 2',
      epicRef: epicId,
    });

    const plan = createTestPlan({
      workItems: [workItem1, workItem2],
    });

    const dto = PlanningMapper.planToResponseDto(plan);

    expect(dto.workItems).toHaveLength(2);
    expect(dto.workItems[0]?.id).toBe(workItem1.id.value);
    expect(dto.workItems[0]?.description).toBe('Work Item 1');
    expect(dto.workItems[1]?.id).toBe(workItem2.id.value);
    expect(dto.workItems[1]?.description).toBe('Work Item 2');
  });

  it('should map plan with dependencies', () => {
    const workItem1Id = WorkItemId.generate();
    const workItem2Id = WorkItemId.generate();
    const dependency = createTestDependency(workItem1Id, workItem2Id);

    const epicId = EpicId.generate();
    const workItem1 = createTestWorkItem({ id: workItem1Id, epicRef: epicId });
    const workItem2 = createTestWorkItem({ id: workItem2Id, epicRef: epicId });

    const plan = createTestPlan({
      workItems: [workItem1, workItem2],
      dependencies: [dependency],
    });

    const dto = PlanningMapper.planToResponseDto(plan);

    expect(dto.dependencies).toHaveLength(1);
    expect(dto.dependencies[0]?.fromId).toBe(workItem1Id.value);
    expect(dto.dependencies[0]?.toId).toBe(workItem2Id.value);
  });

  it('should preserve date instances', () => {
    const createdAt = new Date('2023-06-01T10:00:00.000Z');
    const updatedAt = new Date('2023-06-15T14:30:00.000Z');

    const plan = createTestPlan({
      createdAt,
      updatedAt,
    });

    const dto = PlanningMapper.planToResponseDto(plan);

    expect(dto.createdAt).toEqual(createdAt);
    expect(dto.updatedAt).toEqual(updatedAt);
  });
});

// ── Epic Response Mapping ──────────────────────────────────────────

describe('PlanningMapper - epicToResponseDto', () => {
  it('should map epic with all required fields', () => {
    const epic = createTestEpic({
      description: 'A comprehensive epic',
      status: EpicStatus.active(),
      order: 2,
    });

    const dto = PlanningMapper.epicToResponseDto(epic);

    expect(dto.id).toBe(epic.id.value);
    expect(dto.title).toBe(epic.title.value);
    expect(dto.description).toBe('A comprehensive epic');
    expect(dto.status).toBe('active');
    expect(dto.order).toBe(2);
    expect(dto.parentEpicRef).toBe(null);
    expect(dto.remoteRef).toBe(null);
    expect(dto.createdAt).toBeInstanceOf(Date);
    expect(dto.updatedAt).toBeInstanceOf(Date);
  });

  it('should map epic with parentEpicRef', () => {
    const parentEpicId = EpicId.generate();
    const epic = createTestEpic({
      parentEpicRef: parentEpicId,
    });

    const dto = PlanningMapper.epicToResponseDto(epic);

    expect(dto.parentEpicRef).toBe(parentEpicId.value);
  });

  it('should map epic with remoteRef', () => {
    const remoteRefResult = RemoteRef.create(
      'github',
      'owner/repo',
      'milestone-789',
      'https://github.com/owner/repo/milestone/789',
    );
    if (!remoteRefResult.ok) throw new Error('Failed to create remoteRef');

    const epic = createTestEpic({
      remoteRef: remoteRefResult.value,
    });

    const dto = PlanningMapper.epicToResponseDto(epic);

    expect(dto.remoteRef).toBe('https://github.com/owner/repo/milestone/789');
  });

  it('should map epic in different statuses', () => {
    const statuses = [
      EpicStatus.draft(),
      EpicStatus.active(),
      EpicStatus.completed(),
      EpicStatus.cancelled(),
    ];

    for (const status of statuses) {
      const epic = createTestEpic({ status });
      const dto = PlanningMapper.epicToResponseDto(epic);

      expect(dto.status).toBe(status.value);
    }
  });

  it('should preserve date instances', () => {
    const createdAt = new Date('2023-03-10T08:00:00.000Z');
    const updatedAt = new Date('2023-03-20T16:45:00.000Z');

    const epic = createTestEpic({
      createdAt,
      updatedAt,
    });

    const dto = PlanningMapper.epicToResponseDto(epic);

    expect(dto.createdAt).toEqual(createdAt);
    expect(dto.updatedAt).toEqual(updatedAt);
  });
});

// ── WorkItem Response Mapping ──────────────────────────────────────

describe('PlanningMapper - workItemToResponseDto', () => {
  it('should map work item with all required fields', () => {
    const epicId = EpicId.generate();
    const workItem = createTestWorkItem({
      description: 'A comprehensive work item',
      status: WorkItemStatus.ready(),
      priority: WorkItemPriority.high(),
      epicRef: epicId,
      acceptanceCriteria: ['Criterion A', 'Criterion B', 'Criterion C'],
    });

    const dto = PlanningMapper.workItemToResponseDto(workItem);

    expect(dto.id).toBe(workItem.id.value);
    expect(dto.title).toBe(workItem.title.value);
    expect(dto.description).toBe('A comprehensive work item');
    expect(dto.status).toBe('ready');
    expect(dto.priority).toBe('high');
    expect(dto.epicRef).toBe(epicId.value);
    expect(dto.taskRef).toBe(null);
    expect(dto.acceptanceCriteria).toEqual([
      'Criterion A',
      'Criterion B',
      'Criterion C',
    ]);
    expect(dto.body).toBe('A comprehensive work item');
    expect(dto.remoteRef).toBe(null);
    expect(dto.createdAt).toBeInstanceOf(Date);
    expect(dto.updatedAt).toBeInstanceOf(Date);
  });

  it('should map work item with taskRef', () => {
    const taskRefResult = TaskRef.create('task-abc-123');
    if (!taskRefResult.ok) throw new Error('Failed to create taskRef');

    const epicId = EpicId.generate();
    const workItem = createTestWorkItem({
      epicRef: epicId,
      taskRef: taskRefResult.value,
    });

    const dto = PlanningMapper.workItemToResponseDto(workItem);

    expect(dto.taskRef).toBe('task-abc-123');
  });

  it('should map work item with remoteRef', () => {
    const remoteRefResult = RemoteRef.create(
      'gitlab',
      'project-456',
      'issue-999',
      'https://gitlab.com/project-456/issues/999',
    );
    if (!remoteRefResult.ok) throw new Error('Failed to create remoteRef');

    const epicId = EpicId.generate();
    const workItem = createTestWorkItem({
      epicRef: epicId,
      remoteRef: remoteRefResult.value,
    });

    const dto = PlanningMapper.workItemToResponseDto(workItem);

    expect(dto.remoteRef).toBe('https://gitlab.com/project-456/issues/999');
  });

  it('should map work item in different statuses', () => {
    const statuses = [
      WorkItemStatus.draft(),
      WorkItemStatus.ready(),
      WorkItemStatus.inProgress(),
      WorkItemStatus.completed(),
      WorkItemStatus.failed(),
      WorkItemStatus.blocked(),
      WorkItemStatus.cancelled(),
    ];

    const epicId = EpicId.generate();
    for (const status of statuses) {
      const workItem = createTestWorkItem({ status, epicRef: epicId });
      const dto = PlanningMapper.workItemToResponseDto(workItem);

      expect(dto.status).toBe(status.value);
    }
  });

  it('should map work item with different priorities', () => {
    const priorities = [
      WorkItemPriority.low(),
      WorkItemPriority.medium(),
      WorkItemPriority.high(),
      WorkItemPriority.critical(),
    ];

    const epicId = EpicId.generate();
    for (const priority of priorities) {
      const workItem = createTestWorkItem({ priority, epicRef: epicId });
      const dto = PlanningMapper.workItemToResponseDto(workItem);

      expect(dto.priority).toBe(priority.value);
    }
  });

  it('should preserve date instances', () => {
    const createdAt = new Date('2023-04-05T09:15:00.000Z');
    const updatedAt = new Date('2023-04-12T11:20:00.000Z');

    const epicId = EpicId.generate();
    const workItem = createTestWorkItem({
      epicRef: epicId,
      createdAt,
      updatedAt,
    });

    const dto = PlanningMapper.workItemToResponseDto(workItem);

    expect(dto.createdAt).toEqual(createdAt);
    expect(dto.updatedAt).toEqual(updatedAt);
  });

  it('should handle empty acceptance criteria', () => {
    const epicId = EpicId.generate();
    const workItem = createTestWorkItem({
      epicRef: epicId,
      acceptanceCriteria: [],
    });

    const dto = PlanningMapper.workItemToResponseDto(workItem);

    expect(dto.acceptanceCriteria).toEqual([]);
  });

  it('should map work item with files', () => {
    const epicId = EpicId.generate();
    const workItem = createTestWorkItem({
      epicRef: epicId,
      files: ['src/file1.ts', 'src/file2.ts', 'src/file3.ts'],
    });

    const dto = PlanningMapper.workItemToResponseDto(workItem);

    expect(dto.files).toEqual(['src/file1.ts', 'src/file2.ts', 'src/file3.ts']);
  });

  it('should map work item without files as null', () => {
    const epicId = EpicId.generate();
    const workItem = createTestWorkItem({
      epicRef: epicId,
    });

    const dto = PlanningMapper.workItemToResponseDto(workItem);

    expect(dto.files).toBeUndefined();
    expect(dto.metadata).toBeUndefined();
  });

  it('should map work item with testCases', () => {
    const epicId = EpicId.generate();
    const workItem = createTestWorkItem({
      epicRef: epicId,
      testCases: 'Test with valid input\nTest with invalid input',
    });

    const dto = PlanningMapper.workItemToResponseDto(workItem);

    expect(dto.testCases).toBe(
      'Test with valid input\nTest with invalid input',
    );
  });

  it('should map work item with additionalNotes', () => {
    const epicId = EpicId.generate();
    const workItem = createTestWorkItem({
      epicRef: epicId,
      additionalNotes: 'Important implementation notes',
    });

    const dto = PlanningMapper.workItemToResponseDto(workItem);

    expect(dto.additionalNotes).toBe('Important implementation notes');
  });

  it('should map work item with architectureNotes', () => {
    const epicId = EpicId.generate();
    const workItem = createTestWorkItem({
      epicRef: epicId,
      architectureNotes: 'Depends on task 1.1\nRequires domain layer',
    });

    const dto = PlanningMapper.workItemToResponseDto(workItem);

    expect(dto.architectureNotes).toBe(
      'Depends on task 1.1\nRequires domain layer',
    );
  });

  it('should map work item with all new fields', () => {
    const epicId = EpicId.generate();
    const workItem = createTestWorkItem({
      epicRef: epicId,
      acceptanceCriteria: ['AC1', 'AC2'],
      files: ['file1.ts', 'file2.ts'],
      testCases: 'Test cases here',
      additionalNotes: 'Additional notes here',
      architectureNotes: 'Architecture notes here',
    });

    const dto = PlanningMapper.workItemToResponseDto(workItem);

    expect(dto.files).toEqual(['file1.ts', 'file2.ts']);
    expect(dto.testCases).toBe('Test cases here');
    expect(dto.additionalNotes).toBe('Additional notes here');
    expect(dto.architectureNotes).toBe('Architecture notes here');
  });

  it('should map work item with metadata field', () => {
    const epicId = EpicId.generate();
    const workItem = createTestWorkItem({
      epicRef: epicId,
      files: ['file1.ts'],
      testCases: 'Test cases',
    });

    const dto = PlanningMapper.workItemToResponseDto(workItem);

    expect(dto.metadata).toBeDefined();
    expect(dto.metadata?.templateType).toBe('execution-plan');
    expect(dto.metadata?.data).toEqual({
      files: ['file1.ts'],
      testCases: 'Test cases',
    });
  });

  it('should provide backward-compatible deprecated fields for execution-plan metadata', () => {
    const epicId = EpicId.generate();
    const workItem = createTestWorkItem({
      epicRef: epicId,
      files: ['src/test.ts'],
      testCases: 'Unit tests',
      additionalNotes: 'Notes',
      architectureNotes: 'Arch notes',
    });

    const dto = PlanningMapper.workItemToResponseDto(workItem);

    // New field should have the metadata
    expect(dto.metadata?.templateType).toBe('execution-plan');

    // Old fields should still be populated for backward compatibility
    expect(dto.files).toEqual(['src/test.ts']);
    expect(dto.testCases).toBe('Unit tests');
    expect(dto.additionalNotes).toBe('Notes');
    expect(dto.architectureNotes).toBe('Arch notes');
  });
});

// ── Dependency Response Mapping ────────────────────────────────────

describe('PlanningMapper - dependencyToResponseDto', () => {
  it('should map dependency with fromId and toId', () => {
    const fromId = WorkItemId.generate();
    const toId = WorkItemId.generate();
    const dependency = createTestDependency(fromId, toId);

    const dto = PlanningMapper.dependencyToResponseDto(dependency);

    expect(dto.fromId).toBe(fromId.value);
    expect(dto.toId).toBe(toId.value);
  });

  it('should map multiple dependencies', () => {
    const workItem1 = WorkItemId.generate();
    const workItem2 = WorkItemId.generate();
    const workItem3 = WorkItemId.generate();

    const dependencies = [
      createTestDependency(workItem1, workItem2),
      createTestDependency(workItem2, workItem3),
      createTestDependency(workItem1, workItem3),
    ];

    const dtos = dependencies.map((dep) =>
      PlanningMapper.dependencyToResponseDto(dep),
    );

    expect(dtos).toHaveLength(3);
    expect(dtos[0]?.fromId).toBe(workItem1.value);
    expect(dtos[0]?.toId).toBe(workItem2.value);
    expect(dtos[1]?.fromId).toBe(workItem2.value);
    expect(dtos[1]?.toId).toBe(workItem3.value);
    expect(dtos[2]?.fromId).toBe(workItem1.value);
    expect(dtos[2]?.toId).toBe(workItem3.value);
  });
});

// ── Create Plan Request Mapping ────────────────────────────────────

describe('PlanningMapper - createPlanRequestToDomain', () => {
  it('should map create plan request with all fields', () => {
    const dto: CreatePlanRequestDto = {
      title: 'New Project Plan',
      description: 'This is a comprehensive project plan',
    };

    const result = PlanningMapper.createPlanRequestToDomain(dto);

    expect(result.title).toBe('New Project Plan');
    expect(result.description).toBe('This is a comprehensive project plan');
  });

  it('should map create plan request with minimal data', () => {
    const dto: CreatePlanRequestDto = {
      title: 'Minimal Plan',
      description: '',
    };

    const result = PlanningMapper.createPlanRequestToDomain(dto);

    expect(result.title).toBe('Minimal Plan');
    expect(result.description).toBe('');
  });
});

// ── Update Plan Request Mapping ────────────────────────────────────

describe('PlanningMapper - updatePlanRequestToDomain', () => {
  it('should map update plan request with title only', () => {
    const dto: UpdatePlanRequestDto = {
      title: 'Updated Plan Title',
    };

    const result = PlanningMapper.updatePlanRequestToDomain(dto);

    expect(result.title).toBe('Updated Plan Title');
    expect(result.description).toBeUndefined();
  });

  it('should map update plan request with description only', () => {
    const dto: UpdatePlanRequestDto = {
      description: 'Updated plan description',
    };

    const result = PlanningMapper.updatePlanRequestToDomain(dto);

    expect(result.title).toBeUndefined();
    expect(result.description).toBe('Updated plan description');
  });

  it('should map update plan request with both fields', () => {
    const dto: UpdatePlanRequestDto = {
      title: 'Fully Updated Title',
      description: 'Fully updated description',
    };

    const result = PlanningMapper.updatePlanRequestToDomain(dto);

    expect(result.title).toBe('Fully Updated Title');
    expect(result.description).toBe('Fully updated description');
  });

  it('should map update plan request with no fields', () => {
    const dto: UpdatePlanRequestDto = {};

    const result = PlanningMapper.updatePlanRequestToDomain(dto);

    expect(result.title).toBeUndefined();
    expect(result.description).toBeUndefined();
  });

  it('should not include undefined fields in result object', () => {
    const dto: UpdatePlanRequestDto = {
      title: 'Only Title',
    };

    const result = PlanningMapper.updatePlanRequestToDomain(dto);

    expect(Object.keys(result)).toEqual(['title']);
    expect('description' in result).toBe(false);
  });
});

// ── Create Epic Request Mapping ────────────────────────────────────

describe('PlanningMapper - createEpicRequestToDomain', () => {
  it('should map create epic request with all required fields', () => {
    const dto: CreateEpicRequestDto = {
      title: 'New Epic',
      description: 'Epic description',
      order: 3,
    };

    const result = PlanningMapper.createEpicRequestToDomain(dto);

    expect(result.title).toBe('New Epic');
    expect(result.description).toBe('Epic description');
    expect(result.order).toBe(3);
    expect(result.parentEpicRef).toBeUndefined();
  });

  it('should map create epic request with parentEpicRef', () => {
    const parentEpicId = EpicId.generate();
    const dto: CreateEpicRequestDto = {
      title: 'Child Epic',
      description: 'This is a child epic',
      order: 1,
      parentEpicRef: parentEpicId.value,
    };

    const result = PlanningMapper.createEpicRequestToDomain(dto);

    expect(result.title).toBe('Child Epic');
    expect(result.description).toBe('This is a child epic');
    expect(result.order).toBe(1);
    expect(result.parentEpicRef).toBe(parentEpicId.value);
  });

  it('should handle null parentEpicRef', () => {
    const dto: CreateEpicRequestDto = {
      title: 'Root Epic',
      description: 'Root epic description',
      order: 0,
      parentEpicRef: null,
    };

    const result = PlanningMapper.createEpicRequestToDomain(dto);

    expect(result.parentEpicRef).toBeUndefined();
  });

  it('should not include parentEpicRef in result if not provided', () => {
    const dto: CreateEpicRequestDto = {
      title: 'Epic Without Parent',
      description: 'Description',
      order: 2,
    };

    const result = PlanningMapper.createEpicRequestToDomain(dto);

    expect('parentEpicRef' in result).toBe(false);
  });
});

// ── Update Epic Request Mapping ────────────────────────────────────

describe('PlanningMapper - updateEpicRequestToDomain', () => {
  it('should map update epic request with title only', () => {
    const dto: UpdateEpicRequestDto = {
      title: 'Updated Epic Title',
    };

    const result = PlanningMapper.updateEpicRequestToDomain(dto);

    expect(result.title).toBe('Updated Epic Title');
    expect(result.description).toBeUndefined();
    expect(result.order).toBeUndefined();
  });

  it('should map update epic request with description only', () => {
    const dto: UpdateEpicRequestDto = {
      description: 'Updated epic description',
    };

    const result = PlanningMapper.updateEpicRequestToDomain(dto);

    expect(result.title).toBeUndefined();
    expect(result.description).toBe('Updated epic description');
    expect(result.order).toBeUndefined();
  });

  it('should map update epic request with order only', () => {
    const dto: UpdateEpicRequestDto = {
      order: 5,
    };

    const result = PlanningMapper.updateEpicRequestToDomain(dto);

    expect(result.title).toBeUndefined();
    expect(result.description).toBeUndefined();
    expect(result.order).toBe(5);
  });

  it('should map update epic request with all fields', () => {
    const dto: UpdateEpicRequestDto = {
      title: 'Fully Updated Epic',
      description: 'Fully updated description',
      order: 10,
    };

    const result = PlanningMapper.updateEpicRequestToDomain(dto);

    expect(result.title).toBe('Fully Updated Epic');
    expect(result.description).toBe('Fully updated description');
    expect(result.order).toBe(10);
  });

  it('should map update epic request with no fields', () => {
    const dto: UpdateEpicRequestDto = {};

    const result = PlanningMapper.updateEpicRequestToDomain(dto);

    expect(result.title).toBeUndefined();
    expect(result.description).toBeUndefined();
    expect(result.order).toBeUndefined();
  });

  it('should not include undefined fields in result object', () => {
    const dto: UpdateEpicRequestDto = {
      title: 'Only Title',
    };

    const result = PlanningMapper.updateEpicRequestToDomain(dto);

    expect(Object.keys(result)).toEqual(['title']);
    expect('description' in result).toBe(false);
    expect('order' in result).toBe(false);
  });
});

// ── Create WorkItem Request Mapping ────────────────────────────────

describe('PlanningMapper - createWorkItemRequestToDomain', () => {
  it('should map create work item request with all fields', () => {
    const epicId = EpicId.generate();
    const dto: CreateWorkItemRequestDto = {
      title: 'New Work Item',
      description: 'Work item description',
      priority: 'high',
      epicRef: epicId.value,
      acceptanceCriteria: ['AC 1', 'AC 2', 'AC 3'],
    };

    const result = PlanningMapper.createWorkItemRequestToDomain(dto);

    expect(result.title).toBe('New Work Item');
    expect(result.description).toBe('Work item description');
    expect(result.priority).toBe('high');
    expect(result.epicId).toBe(epicId.value);
    expect(result.acceptanceCriteria).toEqual(['AC 1', 'AC 2', 'AC 3']);
  });

  it('should map epicRef to epicId', () => {
    const epicId = EpicId.generate();
    const dto: CreateWorkItemRequestDto = {
      title: 'Work Item',
      description: 'Description',
      priority: 'medium',
      epicRef: epicId.value,
      acceptanceCriteria: [],
    };

    const result = PlanningMapper.createWorkItemRequestToDomain(dto);

    expect(result.epicId).toBe(epicId.value);
    expect('epicRef' in result).toBe(false);
  });

  it('should handle empty acceptance criteria', () => {
    const epicId = EpicId.generate();
    const dto: CreateWorkItemRequestDto = {
      title: 'Work Item No Criteria',
      description: 'Description',
      priority: 'low',
      epicRef: epicId.value,
      acceptanceCriteria: [],
    };

    const result = PlanningMapper.createWorkItemRequestToDomain(dto);

    expect(result.acceptanceCriteria).toEqual([]);
  });

  it('should handle different priority values', () => {
    const priorities: Array<'low' | 'medium' | 'high' | 'critical'> = [
      'low',
      'medium',
      'high',
      'critical',
    ];

    const epicId = EpicId.generate();
    for (const priority of priorities) {
      const dto: CreateWorkItemRequestDto = {
        title: 'Work Item',
        description: 'Description',
        priority,
        epicRef: epicId.value,
        acceptanceCriteria: [],
      };

      const result = PlanningMapper.createWorkItemRequestToDomain(dto);

      expect(result.priority).toBe(priority);
    }
  });

  it('should not include new fields when set to null', () => {
    const epicId = EpicId.generate();
    const dto: CreateWorkItemRequestDto = {
      title: 'Work Item',
      description: 'Description',
      priority: 'medium',
      epicRef: epicId.value,
      acceptanceCriteria: [],
      files: null,
      testCases: null,
      additionalNotes: null,
      architectureNotes: null,
    };

    const result = PlanningMapper.createWorkItemRequestToDomain(dto);

    expect('body' in result).toBe(true);
    expect(result.body.content).toBe('Description');
    expect('metadata' in result).toBe(false);
  });

  it('should handle new format with body and metadata', () => {
    const epicId = EpicId.generate();
    const dto: CreateWorkItemRequestDto = {
      title: 'Work Item',
      description: 'Description',
      priority: 'medium',
      epicRef: epicId.value,
      acceptanceCriteria: [],
      body: 'Detailed body content',
      metadata: {
        templateType: 'execution-plan',
        data: { files: ['src/test.ts'], testCases: 'Test cases' },
      },
    };

    const result = PlanningMapper.createWorkItemRequestToDomain(dto);

    expect(result.body.content).toBe('Detailed body content');
    expect(result.metadata).toBeDefined();
    expect(result.metadata?.templateType).toBe('execution-plan');
    expect(result.metadata?.data).toEqual({
      files: ['src/test.ts'],
      testCases: 'Test cases',
    });
  });

  it('should migrate legacy fields to body and metadata', () => {
    const epicId = EpicId.generate();
    const dto: CreateWorkItemRequestDto = {
      title: 'Work Item',
      description: 'Description',
      priority: 'medium',
      epicRef: epicId.value,
      acceptanceCriteria: [],
      files: ['src/legacy.ts'],
      testCases: 'Legacy test cases',
    };

    const result = PlanningMapper.createWorkItemRequestToDomain(dto);

    expect(result.body.content).toBe('Description');
    expect(result.metadata).toBeDefined();
    expect(result.metadata?.templateType).toBe('execution-plan');
    expect(result.metadata?.data).toEqual({
      files: ['src/legacy.ts'],
      testCases: 'Legacy test cases',
    });
  });
});

// ── Update WorkItem Request Mapping ────────────────────────────────

describe('PlanningMapper - updateWorkItemRequestToDomain', () => {
  it('should map update work item request with title only', () => {
    const dto: UpdateWorkItemRequestDto = {
      title: 'Updated Work Item Title',
    };

    const result = PlanningMapper.updateWorkItemRequestToDomain(dto);

    expect(result.title).toBe('Updated Work Item Title');
    expect(result.description).toBeUndefined();
    expect(result.priority).toBeUndefined();
    expect(result.acceptanceCriteria).toBeUndefined();
  });

  it('should map update work item request with description only', () => {
    const dto: UpdateWorkItemRequestDto = {
      description: 'Updated work item description',
    };

    const result = PlanningMapper.updateWorkItemRequestToDomain(dto);

    expect(result.title).toBeUndefined();
    expect(result.description).toBe('Updated work item description');
    expect(result.priority).toBeUndefined();
    expect(result.acceptanceCriteria).toBeUndefined();
  });

  it('should map update work item request with priority only', () => {
    const dto: UpdateWorkItemRequestDto = {
      priority: 'critical',
    };

    const result = PlanningMapper.updateWorkItemRequestToDomain(dto);

    expect(result.title).toBeUndefined();
    expect(result.description).toBeUndefined();
    expect(result.priority).toBe('critical');
    expect(result.acceptanceCriteria).toBeUndefined();
  });

  it('should map update work item request with acceptanceCriteria only', () => {
    const dto: UpdateWorkItemRequestDto = {
      acceptanceCriteria: ['New AC 1', 'New AC 2'],
    };

    const result = PlanningMapper.updateWorkItemRequestToDomain(dto);

    expect(result.title).toBeUndefined();
    expect(result.description).toBeUndefined();
    expect(result.priority).toBeUndefined();
    expect(result.acceptanceCriteria).toEqual(['New AC 1', 'New AC 2']);
  });

  it('should map update work item request with all fields', () => {
    const dto: UpdateWorkItemRequestDto = {
      title: 'Fully Updated Work Item',
      description: 'Fully updated description',
      priority: 'high',
      acceptanceCriteria: ['Updated AC 1', 'Updated AC 2', 'Updated AC 3'],
    };

    const result = PlanningMapper.updateWorkItemRequestToDomain(dto);

    expect(result.title).toBe('Fully Updated Work Item');
    expect(result.description).toBe('Fully updated description');
    expect(result.priority).toBe('high');
    expect(result.acceptanceCriteria).toEqual([
      'Updated AC 1',
      'Updated AC 2',
      'Updated AC 3',
    ]);
  });

  it('should map update work item request with no fields', () => {
    const dto: UpdateWorkItemRequestDto = {};

    const result = PlanningMapper.updateWorkItemRequestToDomain(dto);

    expect(result.title).toBeUndefined();
    expect(result.description).toBeUndefined();
    expect(result.priority).toBeUndefined();
    expect(result.acceptanceCriteria).toBeUndefined();
  });

  it('should not include undefined fields in result object', () => {
    const dto: UpdateWorkItemRequestDto = {
      title: 'Only Title',
    };

    const result = PlanningMapper.updateWorkItemRequestToDomain(dto);

    expect(Object.keys(result)).toEqual(['title']);
    expect('description' in result).toBe(false);
    expect('priority' in result).toBe(false);
    expect('acceptanceCriteria' in result).toBe(false);
  });

  it('should handle empty acceptanceCriteria array', () => {
    const dto: UpdateWorkItemRequestDto = {
      acceptanceCriteria: [],
    };

    const result = PlanningMapper.updateWorkItemRequestToDomain(dto);

    expect(result.acceptanceCriteria).toEqual([]);
  });

  it('should not include new fields when not provided', () => {
    const dto: UpdateWorkItemRequestDto = {
      title: 'Only Title',
    };

    const result = PlanningMapper.updateWorkItemRequestToDomain(dto);

    expect('body' in result).toBe(false);
    expect('metadata' in result).toBe(false);
  });

  it('should handle update with new body field', () => {
    const dto: UpdateWorkItemRequestDto = {
      body: 'Updated body content',
    };

    const result = PlanningMapper.updateWorkItemRequestToDomain(dto);

    expect(result.body).toBeDefined();
    expect(result.body?.content).toBe('Updated body content');
  });

  it('should handle update with new metadata field', () => {
    const dto: UpdateWorkItemRequestDto = {
      metadata: {
        templateType: 'execution-plan',
        data: { files: ['src/updated.ts'] },
      },
    };

    const result = PlanningMapper.updateWorkItemRequestToDomain(dto);

    expect(result.metadata).toBeDefined();
    expect(result.metadata?.templateType).toBe('execution-plan');
    expect(result.metadata?.data).toEqual({ files: ['src/updated.ts'] });
  });

  it('should handle update with metadata set to null', () => {
    const dto: UpdateWorkItemRequestDto = {
      metadata: null,
    };

    const result = PlanningMapper.updateWorkItemRequestToDomain(dto);

    expect(result.metadata).toBe(null);
  });

  it('should migrate legacy update fields to metadata when body/metadata not provided', () => {
    const dto: UpdateWorkItemRequestDto = {
      files: ['src/legacy-update.ts'],
      testCases: 'Updated test cases',
    };

    const result = PlanningMapper.updateWorkItemRequestToDomain(dto);

    expect(result.metadata).toBeDefined();
    expect(result.metadata?.templateType).toBe('execution-plan');
    expect(result.metadata?.data).toEqual({
      files: ['src/legacy-update.ts'],
      testCases: 'Updated test cases',
    });
  });

  it('should not migrate legacy fields when body or metadata is explicitly provided', () => {
    const dto: UpdateWorkItemRequestDto = {
      body: 'New body',
      files: ['src/should-be-ignored.ts'],
    };

    const result = PlanningMapper.updateWorkItemRequestToDomain(dto);

    expect(result.body?.content).toBe('New body');
    expect(result.metadata).toBeUndefined();
  });
});

// ── Integration Tests ──────────────────────────────────────────────

describe('PlanningMapper - Integration Tests', () => {
  it('should correctly map a complete plan with all nested entities', () => {
    // Create a parent epic
    const parentEpic = createTestEpic({
      description: 'Parent Epic',
      order: 1,
      status: EpicStatus.active(),
    });

    // Create a child epic
    const childEpic = createTestEpic({
      description: 'Child Epic',
      order: 2,
      parentEpicRef: parentEpic.id,
      status: EpicStatus.draft(),
    });

    // Create work items for both epics
    const taskRefResult = TaskRef.create('task-123');
    if (!taskRefResult.ok) throw new Error('Failed to create taskRef');

    const workItem1 = createTestWorkItem({
      description: 'Work Item 1',
      epicRef: parentEpic.id,
      status: WorkItemStatus.inProgress(),
      priority: WorkItemPriority.high(),
      taskRef: taskRefResult.value,
      acceptanceCriteria: ['Criterion 1', 'Criterion 2'],
    });

    const workItem2 = createTestWorkItem({
      description: 'Work Item 2',
      epicRef: childEpic.id,
      status: WorkItemStatus.ready(),
      priority: WorkItemPriority.medium(),
      acceptanceCriteria: ['Criterion 3'],
    });

    // Create dependency
    const dependency = createTestDependency(workItem1.id, workItem2.id);

    // Create remote ref
    const remoteRefResult = RemoteRef.create(
      'gitlab',
      'project-789',
      'milestone-101',
      'https://gitlab.com/project-789/milestones/101',
    );
    if (!remoteRefResult.ok) throw new Error('Failed to create remoteRef');

    // Create complete plan
    const plan = createTestPlan({
      description: 'Complete Test Plan',
      epics: [parentEpic, childEpic],
      workItems: [workItem1, workItem2],
      dependencies: [dependency],
      remoteRef: remoteRefResult.value,
    });

    const dto = PlanningMapper.planToResponseDto(plan);

    // Verify plan level
    expect(dto.id).toBe(plan.id.value);
    expect(dto.title).toBe('Test Plan');
    expect(dto.description).toBe('Complete Test Plan');
    expect(dto.remoteRef).toBe('https://gitlab.com/project-789/milestones/101');

    // Verify epics
    expect(dto.epics).toHaveLength(2);
    expect(dto.epics[0]?.description).toBe('Parent Epic');
    expect(dto.epics[0]?.status).toBe('active');
    expect(dto.epics[0]?.parentEpicRef).toBe(null);
    expect(dto.epics[1]?.description).toBe('Child Epic');
    expect(dto.epics[1]?.status).toBe('draft');
    expect(dto.epics[1]?.parentEpicRef).toBe(parentEpic.id.value);

    // Verify work items
    expect(dto.workItems).toHaveLength(2);
    expect(dto.workItems[0]?.description).toBe('Work Item 1');
    expect(dto.workItems[0]?.status).toBe('in_progress');
    expect(dto.workItems[0]?.priority).toBe('high');
    expect(dto.workItems[0]?.epicRef).toBe(parentEpic.id.value);
    expect(dto.workItems[0]?.taskRef).toBe('task-123');
    expect(dto.workItems[0]?.acceptanceCriteria).toEqual([
      'Criterion 1',
      'Criterion 2',
    ]);
    expect(dto.workItems[1]?.description).toBe('Work Item 2');
    expect(dto.workItems[1]?.status).toBe('ready');
    expect(dto.workItems[1]?.priority).toBe('medium');
    expect(dto.workItems[1]?.epicRef).toBe(childEpic.id.value);
    expect(dto.workItems[1]?.taskRef).toBe(null);

    // Verify dependencies
    expect(dto.dependencies).toHaveLength(1);
    expect(dto.dependencies[0]?.fromId).toBe(workItem1.id.value);
    expect(dto.dependencies[0]?.toId).toBe(workItem2.id.value);
  });

  it('should handle remoteRef with undefined url', () => {
    const remoteRefResult = RemoteRef.create(
      'github',
      'owner/repo',
      'milestone-999',
    );
    if (!remoteRefResult.ok) throw new Error('Failed to create remoteRef');

    const plan = createTestPlan({
      remoteRef: remoteRefResult.value,
    });

    const dto = PlanningMapper.planToResponseDto(plan);

    // When url is undefined, it should map to null
    expect(dto.remoteRef).toBe(null);
  });

  it('should correctly handle multiple layers of epic hierarchy', () => {
    const rootEpic = createTestEpic({
      description: 'Root Epic',
      order: 1,
    });

    const childEpic1 = createTestEpic({
      description: 'Child Epic 1',
      order: 2,
      parentEpicRef: rootEpic.id,
    });

    const childEpic2 = createTestEpic({
      description: 'Child Epic 2',
      order: 3,
      parentEpicRef: rootEpic.id,
    });

    const grandchildEpic = createTestEpic({
      description: 'Grandchild Epic',
      order: 4,
      parentEpicRef: childEpic1.id,
    });

    const plan = createTestPlan({
      epics: [rootEpic, childEpic1, childEpic2, grandchildEpic],
    });

    const dto = PlanningMapper.planToResponseDto(plan);

    expect(dto.epics).toHaveLength(4);
    expect(dto.epics[0]?.parentEpicRef).toBe(null);
    expect(dto.epics[1]?.parentEpicRef).toBe(rootEpic.id.value);
    expect(dto.epics[2]?.parentEpicRef).toBe(rootEpic.id.value);
    expect(dto.epics[3]?.parentEpicRef).toBe(childEpic1.id.value);
  });
});

// ── Dependency Graph Mapper Tests ──────────────────────────────────────────

describe('PlanningMapper - toDependencyGraphResponseDto', () => {
  it('should map dependency graph with nodes and edges', () => {
    const epic = createTestEpic();
    const workItem1 = createTestWorkItem({ epicRef: epic.id });
    const workItem2 = createTestWorkItem({ epicRef: epic.id });
    const workItem3 = createTestWorkItem({ epicRef: epic.id });

    const dep1 = Dependency.reconstitute(
      workItem1.id.value,
      workItem2.id.value,
    );
    const dep2 = Dependency.reconstitute(
      workItem1.id.value,
      workItem3.id.value,
    );

    const plan = createTestPlan({
      epics: [epic],
      workItems: [workItem1, workItem2, workItem3],
      dependencies: [dep1, dep2],
    });

    const graph = plan.getDependencyGraph();
    const dto = PlanningMapper.toDependencyGraphResponseDto(
      graph,
      plan.workItems,
    );

    expect(dto.nodes).toHaveLength(3);
    expect(dto.edges).toHaveLength(2);

    // Verify nodes - workItem1 depends on workItem2 and workItem3, so workItem1 is blocked
    expect(dto.nodes[0]?.workItemId).toBe(workItem1.id.value);
    expect(dto.nodes[0]?.title).toBe(workItem1.title.value);
    expect(dto.nodes[0]?.status).toBe(workItem1.status.value);
    expect(dto.nodes[0]?.isBlocked).toBe(true); // workItem1 is blocked by workItem2 and workItem3

    // workItem2 and workItem3 have no blockers
    expect(dto.nodes[1]?.isBlocked).toBe(false);
    expect(dto.nodes[2]?.isBlocked).toBe(false);

    // Verify edges
    expect(dto.edges[0]?.fromId).toBe(workItem1.id.value);
    expect(dto.edges[0]?.toId).toBe(workItem2.id.value);
    expect(dto.edges[1]?.fromId).toBe(workItem1.id.value);
    expect(dto.edges[1]?.toId).toBe(workItem3.id.value);
  });

  it('should handle empty graph', () => {
    const plan = createTestPlan();
    const graph = plan.getDependencyGraph();
    const dto = PlanningMapper.toDependencyGraphResponseDto(
      graph,
      plan.workItems,
    );

    expect(dto.nodes).toEqual([]);
    expect(dto.edges).toEqual([]);
  });

  it('should handle graph with no dependencies', () => {
    const epic = createTestEpic();
    const workItem1 = createTestWorkItem({ epicRef: epic.id });
    const workItem2 = createTestWorkItem({ epicRef: epic.id });

    const plan = createTestPlan({
      epics: [epic],
      workItems: [workItem1, workItem2],
      dependencies: [],
    });

    const graph = plan.getDependencyGraph();
    const dto = PlanningMapper.toDependencyGraphResponseDto(
      graph,
      plan.workItems,
    );

    expect(dto.nodes).toHaveLength(2);
    expect(dto.edges).toEqual([]);
    expect(dto.nodes[0]?.isBlocked).toBe(false);
    expect(dto.nodes[1]?.isBlocked).toBe(false);
  });
});

describe('PlanningMapper - toUnblockedItemsResponseDto', () => {
  it('should map unblocked work items', () => {
    const epic = createTestEpic();
    const workItem1 = createTestWorkItem({ epicRef: epic.id });
    const workItem2 = createTestWorkItem({ epicRef: epic.id });

    const dto = PlanningMapper.toUnblockedItemsResponseDto([
      workItem1,
      workItem2,
    ]);

    expect(dto.items).toHaveLength(2);
    expect(dto.items[0]?.id).toBe(workItem1.id.value);
    expect(dto.items[0]?.title).toBe(workItem1.title.value);
    expect(dto.items[1]?.id).toBe(workItem2.id.value);
    expect(dto.items[1]?.title).toBe(workItem2.title.value);
  });

  it('should handle empty array', () => {
    const dto = PlanningMapper.toUnblockedItemsResponseDto([]);

    expect(dto.items).toEqual([]);
  });
});

describe('PlanningMapper - toBlockedStatusResponseDto', () => {
  it('should map blocked status with blockers', () => {
    const epic = createTestEpic();
    const blocker1 = createTestWorkItem({ epicRef: epic.id });
    const blocker2 = createTestWorkItem({ epicRef: epic.id });

    const dto = PlanningMapper.toBlockedStatusResponseDto(true, [
      blocker1,
      blocker2,
    ]);

    expect(dto.isBlocked).toBe(true);
    expect(dto.blockerCount).toBe(2);
  });

  it('should map unblocked status with no blockers', () => {
    const dto = PlanningMapper.toBlockedStatusResponseDto(false, []);

    expect(dto.isBlocked).toBe(false);
    expect(dto.blockerCount).toBe(0);
  });

  it('should calculate blocker count from array length', () => {
    const epic = createTestEpic();
    const blocker1 = createTestWorkItem({ epicRef: epic.id });
    const blocker2 = createTestWorkItem({ epicRef: epic.id });
    const blocker3 = createTestWorkItem({ epicRef: epic.id });

    const dto = PlanningMapper.toBlockedStatusResponseDto(true, [
      blocker1,
      blocker2,
      blocker3,
    ]);

    expect(dto.blockerCount).toBe(3);
  });
});

describe('PlanningMapper - toBlockersResponseDto', () => {
  it('should map blockers', () => {
    const epic = createTestEpic();
    const blocker1 = createTestWorkItem({ epicRef: epic.id });
    const blocker2 = createTestWorkItem({ epicRef: epic.id });

    const dto = PlanningMapper.toBlockersResponseDto([blocker1, blocker2]);

    expect(dto.blockers).toHaveLength(2);
    expect(dto.blockers[0]?.id).toBe(blocker1.id.value);
    expect(dto.blockers[0]?.title).toBe(blocker1.title.value);
    expect(dto.blockers[1]?.id).toBe(blocker2.id.value);
    expect(dto.blockers[1]?.title).toBe(blocker2.title.value);
  });

  it('should handle empty array', () => {
    const dto = PlanningMapper.toBlockersResponseDto([]);

    expect(dto.blockers).toEqual([]);
  });
});
