import type {
  CreateDependencyRequestDto,
  CreateEpicRequestDto,
  CreatePlanRequestDto,
  CreateWorkItemRequestDto,
  DependencyResponseDto,
  EpicResponseDto,
  PlanResponseDto,
  UpdateEpicRequestDto,
  UpdatePlanRequestDto,
  UpdateWorkItemRequestDto,
  WorkItemResponseDto,
} from '../types/dtos';
import type {
  CreateEpicInput,
  CreatePlanInput,
  CreateWorkItemInput,
  Dependency,
  Epic,
  Plan,
  UpdateEpicInput,
  UpdatePlanInput,
  UpdateWorkItemInput,
  WorkItem,
} from '../types/models';

/**
 * Transform API DTO to Domain Model
 * Protects domain model from backend API changes
 */

export function toPlan(dto: PlanResponseDto): Plan {
  const plan: Plan = {
    id: dto.id,
    title: dto.title,
    status: dto.status as Plan['status'],
    createdAt: new Date(dto.createdAt), // Transform ISO string to Date
    updatedAt: new Date(dto.updatedAt),
    version: dto.version,
  };

  const result = { ...plan };

  if (dto.description !== undefined) {
    result.description = dto.description;
  }

  if (dto.remoteRef !== undefined) {
    result.remoteRef = dto.remoteRef;
  }

  return result;
}

export function toEpic(dto: EpicResponseDto): Epic {
  const epic: Epic = {
    id: dto.id,
    planId: dto.planId,
    title: dto.title,
    order: dto.order,
    createdAt: new Date(dto.createdAt),
    updatedAt: new Date(dto.updatedAt),
  };

  const result = { ...epic };

  if (dto.description !== undefined) {
    result.description = dto.description;
  }

  if (dto.parentEpicId !== undefined) {
    result.parentEpicId = dto.parentEpicId;
  }

  return result;
}

export function toWorkItem(dto: WorkItemResponseDto): WorkItem {
  const workItem: WorkItem = {
    id: dto.id,
    planId: dto.planId,
    title: dto.title,
    status: dto.status as WorkItem['status'],
    priority: dto.priority as WorkItem['priority'],
    body: dto.body,
    acceptanceCriteria: dto.acceptanceCriteria,
    createdAt: new Date(dto.createdAt),
    updatedAt: new Date(dto.updatedAt),
  };

  const result = { ...workItem };

  if (dto.epicId !== undefined) {
    result.epicId = dto.epicId;
  }

  if (dto.metadata !== undefined) {
    result.metadata = dto.metadata;
  }

  return result;
}

export function toDependency(dto: DependencyResponseDto): Dependency {
  return {
    fromId: dto.fromId,
    toId: dto.toId,
  };
}

/**
 * Transform Domain Model to API DTO (for requests)
 */

export function toCreatePlanDto(input: CreatePlanInput): CreatePlanRequestDto {
  if (!input.title) {
    throw new Error('Plan title is required');
  }

  return {
    title: input.title,
    ...(input.description !== undefined && { description: input.description }),
  };
}

export function toUpdatePlanDto(input: UpdatePlanInput): UpdatePlanRequestDto {
  const dto: UpdatePlanRequestDto = {};

  if (input.title !== undefined) {
    dto.title = input.title;
  }

  if (input.description !== undefined) {
    dto.description = input.description;
  }

  if (input.status !== undefined) {
    dto.status = input.status;
  }

  if (input.remoteRef !== undefined) {
    dto.remoteRef = input.remoteRef;
  }

  return dto;
}

export function toCreateEpicDto(input: CreateEpicInput): CreateEpicRequestDto {
  return {
    title: input.title,
    ...(input.description !== undefined && { description: input.description }),
    ...(input.order !== undefined && { order: input.order }),
    ...(input.parentEpicId !== undefined && {
      parentEpicId: input.parentEpicId,
    }),
  };
}

export function toUpdateEpicDto(input: UpdateEpicInput): UpdateEpicRequestDto {
  const dto: UpdateEpicRequestDto = {};

  if (input.title !== undefined) {
    dto.title = input.title;
  }

  if (input.description !== undefined) {
    dto.description = input.description;
  }

  if (input.order !== undefined) {
    dto.order = input.order;
  }

  if (input.parentEpicId !== undefined) {
    dto.parentEpicId = input.parentEpicId;
  }

  return dto;
}

export function toCreateWorkItemDto(
  input: CreateWorkItemInput,
): CreateWorkItemRequestDto {
  if (!input.title) {
    throw new Error('Work item title is required');
  }

  if (!input.body) {
    throw new Error('Work item body is required');
  }

  return {
    title: input.title,
    body: input.body,
    ...(input.epicId !== undefined && { epicId: input.epicId }),
    ...(input.status !== undefined && { status: input.status }),
    ...(input.priority !== undefined && { priority: input.priority }),
    ...(input.acceptanceCriteria !== undefined && {
      acceptanceCriteria: [...input.acceptanceCriteria],
    }),
    ...(input.metadata !== undefined && { metadata: input.metadata }),
  };
}

export function toUpdateWorkItemDto(
  input: UpdateWorkItemInput,
): UpdateWorkItemRequestDto {
  const dto: UpdateWorkItemRequestDto = {};

  if (input.title !== undefined) {
    dto.title = input.title;
  }

  if (input.epicId !== undefined) {
    dto.epicId = input.epicId;
  }

  if (input.status !== undefined) {
    dto.status = input.status;
  }

  if (input.priority !== undefined) {
    dto.priority = input.priority;
  }

  if (input.body !== undefined) {
    dto.body = input.body;
  }

  if (input.acceptanceCriteria !== undefined) {
    dto.acceptanceCriteria = [...input.acceptanceCriteria];
  }

  if (input.metadata !== undefined) {
    dto.metadata = input.metadata;
  }

  return dto;
}

export function toCreateDependencyDto(
  dependency: Dependency,
): CreateDependencyRequestDto {
  return {
    fromId: dependency.fromId,
    toId: dependency.toId,
  };
}

/**
 * Batch transformation helpers
 */

export function toPlans(dtos: PlanResponseDto[]): Plan[] {
  return dtos.map(toPlan);
}

export function toEpics(dtos: EpicResponseDto[]): Epic[] {
  return dtos.map(toEpic);
}

export function toWorkItems(dtos: WorkItemResponseDto[]): WorkItem[] {
  return dtos.map(toWorkItem);
}

export function toDependencies(dtos: DependencyResponseDto[]): Dependency[] {
  return dtos.map(toDependency);
}
