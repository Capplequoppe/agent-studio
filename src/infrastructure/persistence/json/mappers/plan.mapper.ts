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
import { WorkItem } from '../../../../domain/planning/work-item.entity.js';
import type { DomainError } from '../../../../domain/shared/errors/domain-errors.js';
import { isOk, ok, type Result } from '../../../../domain/shared/result.js';
import type { MappingError } from '../../errors/persistence-errors.js';
import type {
  DependencyDto,
  EpicDto,
  PlanDto,
  RemoteRefDto,
  SyncMetadataDto,
  WorkItemDto,
} from '../dtos/plan.dto.js';

// ── SyncMetadata ────────────────────────────────────────────────

export function syncMetadataToDto(meta: SyncMetadata): SyncMetadataDto {
  return {
    lastSyncedAt: meta.lastSyncedAt?.toISOString() ?? null,
    lastModifiedLocally: meta.lastModifiedLocally?.toISOString() ?? null,
    lastModifiedRemotely: meta.lastModifiedRemotely?.toISOString() ?? null,
    remoteEtag: meta.remoteEtag ?? null,
  };
}

export function dtoToSyncMetadata(dto: SyncMetadataDto): SyncMetadata {
  const props: {
    lastSyncedAt?: Date;
    lastModifiedLocally?: Date;
    lastModifiedRemotely?: Date;
    remoteEtag?: string;
  } = {};

  if (dto.lastSyncedAt) props.lastSyncedAt = new Date(dto.lastSyncedAt);
  if (dto.lastModifiedLocally)
    props.lastModifiedLocally = new Date(dto.lastModifiedLocally);
  if (dto.lastModifiedRemotely)
    props.lastModifiedRemotely = new Date(dto.lastModifiedRemotely);
  if (dto.remoteEtag) props.remoteEtag = dto.remoteEtag;

  return SyncMetadata.create(props);
}

// ── RemoteRef ───────────────────────────────────────────────────

export function remoteRefToDto(ref: RemoteRef): RemoteRefDto {
  return {
    provider: ref.provider,
    projectId: ref.projectId,
    remoteId: ref.remoteId,
    url: ref.url ?? null,
  };
}

export function dtoToRemoteRef(
  dto: RemoteRefDto,
): Result<RemoteRef, DomainError | MappingError> {
  return RemoteRef.create(
    dto.provider,
    dto.projectId,
    dto.remoteId,
    dto.url ?? undefined,
  );
}

// ── Dependency ──────────────────────────────────────────────────

export function dependencyToDto(dep: Dependency): DependencyDto {
  return {
    fromId: dep.fromId,
    toId: dep.toId,
  };
}

export function dtoToDependency(dto: DependencyDto): Dependency {
  return Dependency.reconstitute(dto.fromId, dto.toId);
}

// ── Epic ────────────────────────────────────────────────────────

export function epicToDto(epic: Epic): EpicDto {
  return {
    id: epic.id.value,
    title: epic.title.value,
    description: epic.description,
    status: epic.status.value,
    order: epic.order,
    parentEpicRef: epic.parentEpicRef?.value ?? null,
    remoteRef: epic.remoteRef ? remoteRefToDto(epic.remoteRef) : null,
    syncMetadata: syncMetadataToDto(epic.syncMetadata),
    createdAt: epic.createdAt.toISOString(),
    updatedAt: epic.updatedAt.toISOString(),
  };
}

export function dtoToEpic(
  dto: EpicDto,
): Result<Epic, DomainError | MappingError> {
  const idResult = EpicId.create(dto.id);
  if (!isOk(idResult)) return idResult;

  const titleResult = PlanTitle.create(dto.title);
  if (!isOk(titleResult)) return titleResult;

  const statusResult = EpicStatus.create(dto.status);
  if (!isOk(statusResult)) return statusResult;

  let parentEpicRef: EpicId | undefined;
  if (dto.parentEpicRef) {
    const parentResult = EpicId.create(dto.parentEpicRef);
    if (!isOk(parentResult)) return parentResult;
    parentEpicRef = parentResult.value;
  }

  let remoteRef: RemoteRef | undefined;
  if (dto.remoteRef) {
    const remoteResult = dtoToRemoteRef(dto.remoteRef);
    if (!isOk(remoteResult)) return remoteResult;
    remoteRef = remoteResult.value;
  }

  const props: EpicProps = {
    id: idResult.value,
    title: titleResult.value,
    description: dto.description,
    status: statusResult.value,
    order: dto.order,
    parentEpicRef,
    remoteRef,
    syncMetadata: dtoToSyncMetadata(dto.syncMetadata),
    createdAt: new Date(dto.createdAt),
    updatedAt: new Date(dto.updatedAt),
  };

  return ok(Epic.create(props));
}

// ── WorkItem ────────────────────────────────────────────────────

export function workItemToDto(workItem: WorkItem): WorkItemDto {
  const dto: WorkItemDto = {
    id: workItem.id.value,
    title: workItem.title.value,
    description: workItem.description,
    status: workItem.status.value,
    priority: workItem.priority.value,
    epicRef: workItem.epicRef.value,
    taskRef: workItem.taskRef?.value ?? null,
    remoteRef: workItem.remoteRef ? remoteRefToDto(workItem.remoteRef) : null,
    syncMetadata: syncMetadataToDto(workItem.syncMetadata),
    acceptanceCriteria: [...workItem.acceptanceCriteria],

    // NEW format: body and metadata
    body: workItem.body.content,

    // Initialize legacy fields as null (will be set below if metadata exists)
    files: null,
    testCases: null,
    additionalNotes: null,
    architectureNotes: null,

    createdAt: workItem.createdAt.toISOString(),
    updatedAt: workItem.updatedAt.toISOString(),
  };

  // Add metadata if present
  if (workItem.metadata) {
    dto.metadata = {
      templateType: workItem.metadata.templateType,
      data: workItem.metadata.data,
    };

    // Also save in old format for backward compatibility
    if (workItem.metadata.templateType === 'execution-plan') {
      const execData = workItem.metadata.data;
      // Defensively copy arrays to prevent mutation
      if (execData.files) dto.files = [...(execData.files as string[])];
      if (execData.testCases) dto.testCases = execData.testCases as string;
      if (execData.additionalNotes)
        dto.additionalNotes = execData.additionalNotes as string;
      if (execData.architectureNotes)
        dto.architectureNotes = execData.architectureNotes as string;
    }
  }

  return dto;
}

export function dtoToWorkItem(
  dto: WorkItemDto,
): Result<WorkItem, DomainError | MappingError> {
  const idResult = WorkItemId.create(dto.id);
  if (!isOk(idResult)) return idResult;

  const titleResult = PlanTitle.create(dto.title);
  if (!isOk(titleResult)) return titleResult;

  const statusResult = WorkItemStatus.create(dto.status);
  if (!isOk(statusResult)) return statusResult;

  const priorityResult = WorkItemPriority.create(dto.priority);
  if (!isOk(priorityResult)) return priorityResult;

  const epicRefResult = EpicId.create(dto.epicRef);
  if (!isOk(epicRefResult)) return epicRefResult;

  let taskRef: TaskRef | undefined;
  if (dto.taskRef) {
    const taskRefResult = TaskRef.create(dto.taskRef);
    if (!isOk(taskRefResult)) return taskRefResult;
    taskRef = taskRefResult.value;
  }

  let remoteRef: RemoteRef | undefined;
  if (dto.remoteRef) {
    const remoteResult = dtoToRemoteRef(dto.remoteRef);
    if (!isOk(remoteResult)) return remoteResult;
    remoteRef = remoteResult.value;
  }

  // Handle body and metadata (new format) OR migrate from legacy format
  let body: WorkItemBody;
  let metadata: WorkItemMetadata | undefined;

  if (dto.body !== undefined) {
    // New format - use body directly
    const bodyResult = WorkItemBody.create(dto.body);
    if (!isOk(bodyResult)) return bodyResult;
    body = bodyResult.value;

    // Parse metadata if present
    if (dto.metadata) {
      const metadataResult = WorkItemMetadata.create(
        dto.metadata.templateType,
        dto.metadata.data,
      );
      if (!isOk(metadataResult)) return metadataResult;
      metadata = metadataResult.value;
    }
  } else {
    // Legacy format - migrate from description and old fields
    const bodyResult = WorkItemBody.create(dto.description);
    if (!isOk(bodyResult)) return bodyResult;
    body = bodyResult.value;

    // If any legacy fields exist, migrate to metadata
    if (
      dto.files ||
      dto.testCases ||
      dto.additionalNotes ||
      dto.architectureNotes
    ) {
      const data: Record<string, unknown> = {};
      if (dto.files) data.files = dto.files;
      if (dto.testCases) data.testCases = dto.testCases;
      if (dto.additionalNotes) data.additionalNotes = dto.additionalNotes;
      if (dto.architectureNotes) data.architectureNotes = dto.architectureNotes;

      const metadataResult = WorkItemMetadata.create('execution-plan', data);
      if (!isOk(metadataResult)) return metadataResult;
      metadata = metadataResult.value;
    }
  }

  return ok(
    WorkItem.create({
      id: idResult.value,
      title: titleResult.value,
      description: dto.description,
      status: statusResult.value,
      priority: priorityResult.value,
      epicRef: epicRefResult.value,
      taskRef,
      remoteRef,
      syncMetadata: dtoToSyncMetadata(dto.syncMetadata),
      acceptanceCriteria: [...dto.acceptanceCriteria],
      body,
      metadata,
      createdAt: new Date(dto.createdAt),
      updatedAt: new Date(dto.updatedAt),
    }),
  );
}

// ── Plan ────────────────────────────────────────────────────────

export function planToDto(plan: Plan): PlanDto {
  return {
    id: plan.id.value,
    title: plan.title.value,
    description: plan.description,
    epics: plan.epics.map(epicToDto),
    workItems: plan.workItems.map(workItemToDto),
    dependencies: plan.dependencies.map(dependencyToDto),
    remoteRef: plan.remoteRef ? remoteRefToDto(plan.remoteRef) : null,
    syncMetadata: syncMetadataToDto(plan.syncMetadata),
    createdAt: plan.createdAt.toISOString(),
    updatedAt: plan.updatedAt.toISOString(),
    version: plan.version,
  };
}

export function dtoToPlan(
  dto: PlanDto,
): Result<Plan, DomainError | MappingError> {
  const idResult = PlanId.create(dto.id);
  if (!isOk(idResult)) return idResult;

  const titleResult = PlanTitle.create(dto.title);
  if (!isOk(titleResult)) return titleResult;

  const epics: Epic[] = [];
  for (const epicDto of dto.epics) {
    const epicResult = dtoToEpic(epicDto);
    if (!isOk(epicResult)) return epicResult;
    epics.push(epicResult.value);
  }

  const workItems: WorkItem[] = [];
  for (const wiDto of dto.workItems) {
    const wiResult = dtoToWorkItem(wiDto);
    if (!isOk(wiResult)) return wiResult;
    workItems.push(wiResult.value);
  }

  const dependencies = dto.dependencies.map(dtoToDependency);

  let remoteRef: RemoteRef | undefined;
  if (dto.remoteRef) {
    const remoteResult = dtoToRemoteRef(dto.remoteRef);
    if (!isOk(remoteResult)) return remoteResult;
    remoteRef = remoteResult.value;
  }

  const props: PlanProps = {
    id: idResult.value,
    title: titleResult.value,
    description: dto.description,
    epics,
    workItems,
    dependencies,
    remoteRef,
    syncMetadata: dtoToSyncMetadata(dto.syncMetadata),
    createdAt: new Date(dto.createdAt),
    updatedAt: new Date(dto.updatedAt),
    version: dto.version,
  };

  return ok(Plan.create(props));
}
