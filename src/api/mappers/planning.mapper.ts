import { Injectable } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import type { Epic } from '../../domain/planning/epic.entity.js';
import type { Plan } from '../../domain/planning/plan.aggregate.js';
import type { Dependency } from '../../domain/planning/value-objects/dependency.js';
import type { WorkItem } from '../../domain/planning/work-item.entity.js';
import {
  type CreateEpicRequestDto,
  type CreatePlanRequestDto,
  type CreateWorkItemRequestDto,
  DependencyResponseDto,
  EpicResponseDto,
  PlanResponseDto,
  type UpdateEpicRequestDto,
  type UpdatePlanRequestDto,
  type UpdateWorkItemRequestDto,
  WorkItemResponseDto,
} from '../dto/planning.dto.js';

@Injectable()
export class PlanningMapper {
  static planToResponseDto(plan: Plan): PlanResponseDto {
    return plainToInstance(PlanResponseDto, {
      id: plan.id.value,
      title: plan.title.value,
      description: plan.description,
      remoteRef: plan.remoteRef?.url ?? null,
      epics: plan.epics.map((epic) => PlanningMapper.epicToResponseDto(epic)),
      workItems: plan.workItems.map((workItem) =>
        PlanningMapper.workItemToResponseDto(workItem),
      ),
      dependencies: plan.dependencies.map((dependency) =>
        PlanningMapper.dependencyToResponseDto(dependency),
      ),
      createdAt: plan.createdAt,
      updatedAt: plan.updatedAt,
    });
  }

  static createPlanRequestToDomain(dto: CreatePlanRequestDto): {
    title: string;
    description: string;
  } {
    return {
      title: dto.title,
      description: dto.description,
    };
  }

  static updatePlanRequestToDomain(dto: UpdatePlanRequestDto): {
    title?: string;
    description?: string;
  } {
    const result: { title?: string; description?: string } = {};
    if (dto.title !== undefined) result.title = dto.title;
    if (dto.description !== undefined) result.description = dto.description;
    return result;
  }

  static epicToResponseDto(epic: Epic): EpicResponseDto {
    return plainToInstance(EpicResponseDto, {
      id: epic.id.value,
      title: epic.title.value,
      description: epic.description,
      status: epic.status.value,
      order: epic.order,
      parentEpicRef: epic.parentEpicRef?.value ?? null,
      remoteRef: epic.remoteRef?.url ?? null,
      createdAt: epic.createdAt,
      updatedAt: epic.updatedAt,
    });
  }

  static createEpicRequestToDomain(dto: CreateEpicRequestDto): {
    title: string;
    description: string;
    order: number;
    parentEpicRef?: string;
  } {
    const result: {
      title: string;
      description: string;
      order: number;
      parentEpicRef?: string;
    } = {
      title: dto.title,
      description: dto.description,
      order: dto.order,
    };
    if (dto.parentEpicRef) result.parentEpicRef = dto.parentEpicRef;
    return result;
  }

  static updateEpicRequestToDomain(dto: UpdateEpicRequestDto): {
    title?: string;
    description?: string;
    order?: number;
  } {
    const result: { title?: string; description?: string; order?: number } = {};
    if (dto.title !== undefined) result.title = dto.title;
    if (dto.description !== undefined) result.description = dto.description;
    if (dto.order !== undefined) result.order = dto.order;
    return result;
  }

  static workItemToResponseDto(workItem: WorkItem): WorkItemResponseDto {
    return plainToInstance(WorkItemResponseDto, {
      id: workItem.id.value,
      title: workItem.title.value,
      description: workItem.description,
      status: workItem.status.value,
      priority: workItem.priority.value,
      epicRef: workItem.epicRef.value,
      taskRef: workItem.taskRef?.value ?? null,
      acceptanceCriteria: workItem.acceptanceCriteria,
      files: workItem.files ? [...workItem.files] : null,
      testCases: workItem.testCases ?? null,
      additionalNotes: workItem.additionalNotes ?? null,
      architectureNotes: workItem.architectureNotes ?? null,
      remoteRef: workItem.remoteRef?.url ?? null,
      createdAt: workItem.createdAt,
      updatedAt: workItem.updatedAt,
    });
  }

  static createWorkItemRequestToDomain(dto: CreateWorkItemRequestDto): {
    title: string;
    description: string;
    priority: string;
    epicId: string;
    acceptanceCriteria: string[];
    files?: string[];
    testCases?: string;
    additionalNotes?: string;
    architectureNotes?: string;
  } {
    const result: {
      title: string;
      description: string;
      priority: string;
      epicId: string;
      acceptanceCriteria: string[];
      files?: string[];
      testCases?: string;
      additionalNotes?: string;
      architectureNotes?: string;
    } = {
      title: dto.title,
      description: dto.description,
      priority: dto.priority,
      epicId: dto.epicRef,
      acceptanceCriteria: dto.acceptanceCriteria,
    };
    if (dto.files !== undefined && dto.files !== null) result.files = dto.files;
    if (dto.testCases !== undefined && dto.testCases !== null)
      result.testCases = dto.testCases;
    if (dto.additionalNotes !== undefined && dto.additionalNotes !== null)
      result.additionalNotes = dto.additionalNotes;
    if (dto.architectureNotes !== undefined && dto.architectureNotes !== null)
      result.architectureNotes = dto.architectureNotes;
    return result;
  }

  static updateWorkItemRequestToDomain(dto: UpdateWorkItemRequestDto): {
    title?: string;
    description?: string;
    priority?: string;
    acceptanceCriteria?: string[];
    files?: string[] | null;
    testCases?: string | null;
    additionalNotes?: string | null;
    architectureNotes?: string | null;
  } {
    const result: {
      title?: string;
      description?: string;
      priority?: string;
      acceptanceCriteria?: string[];
      files?: string[] | null;
      testCases?: string | null;
      additionalNotes?: string | null;
      architectureNotes?: string | null;
    } = {};
    if (dto.title !== undefined) result.title = dto.title;
    if (dto.description !== undefined) result.description = dto.description;
    if (dto.priority !== undefined) result.priority = dto.priority;
    if (dto.acceptanceCriteria !== undefined)
      result.acceptanceCriteria = dto.acceptanceCriteria;
    if (dto.files !== undefined) result.files = dto.files;
    if (dto.testCases !== undefined) result.testCases = dto.testCases;
    if (dto.additionalNotes !== undefined)
      result.additionalNotes = dto.additionalNotes;
    if (dto.architectureNotes !== undefined)
      result.architectureNotes = dto.architectureNotes;
    return result;
  }

  static dependencyToResponseDto(
    dependency: Dependency,
  ): DependencyResponseDto {
    return plainToInstance(DependencyResponseDto, {
      fromId: dependency.fromId,
      toId: dependency.toId,
    });
  }
}
