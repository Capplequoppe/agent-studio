import { Injectable } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import type { Epic } from '../../domain/planning/epic.entity.js';
import type { Plan } from '../../domain/planning/plan.aggregate.js';
import type { Dependency } from '../../domain/planning/value-objects/dependency.js';
import type { DependencyGraph } from '../../domain/planning/value-objects/dependency-graph.vo.js';
import { WorkItemBody } from '../../domain/planning/value-objects/work-item-body.vo.js';
import { WorkItemMetadata } from '../../domain/planning/value-objects/work-item-metadata.vo.js';
import type { WorkItem } from '../../domain/planning/work-item.entity.js';
import {
  BlockedStatusResponseDto,
  BlockersResponseDto,
  type CreateEpicRequestDto,
  type CreatePlanRequestDto,
  type CreateWorkItemRequestDto,
  DependencyGraphEdgeDto,
  DependencyGraphNodeDto,
  DependencyGraphResponseDto,
  DependencyResponseDto,
  EpicResponseDto,
  PlanResponseDto,
  UnblockedItemsResponseDto,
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
    const response: WorkItemResponseDto = plainToInstance(WorkItemResponseDto, {
      id: workItem.id.value,
      title: workItem.title.value,
      description: workItem.description,
      status: workItem.status.value,
      priority: workItem.priority.value,
      epicRef: workItem.epicRef.value,
      taskRef: workItem.taskRef?.value ?? null,
      acceptanceCriteria: workItem.acceptanceCriteria,
      body: workItem.body.content,
      remoteRef: workItem.remoteRef?.url ?? null,
      createdAt: workItem.createdAt,
      updatedAt: workItem.updatedAt,
    });

    // Add metadata if present
    if (workItem.metadata) {
      response.metadata = {
        templateType: workItem.metadata.templateType,
        data: workItem.metadata.data,
      };

      // Backward compatibility: expose execution-plan metadata as top-level deprecated fields
      const execMetadata = workItem.getExecutionPlanMetadata();
      if (execMetadata) {
        response.files = execMetadata.files ?? null;
        response.testCases = execMetadata.testCases ?? null;
        response.additionalNotes = execMetadata.additionalNotes ?? null;
        response.architectureNotes = execMetadata.architectureNotes ?? null;
      }
    }

    return response;
  }

  static createWorkItemRequestToDomain(dto: CreateWorkItemRequestDto): {
    title: string;
    description: string;
    priority: string;
    epicId: string;
    acceptanceCriteria: string[];
    body: WorkItemBody;
    metadata?: WorkItemMetadata;
  } {
    // Handle new format (body + metadata)
    let body: WorkItemBody;
    let metadata: WorkItemMetadata | undefined;

    if (dto.body) {
      const bodyResult = WorkItemBody.create(dto.body);
      if (!bodyResult.ok) throw new Error('Failed to create WorkItemBody');
      body = bodyResult.value;

      if (dto.metadata) {
        const metadataResult = WorkItemMetadata.create(
          dto.metadata.templateType,
          dto.metadata.data,
        );
        if (!metadataResult.ok)
          throw new Error('Failed to create WorkItemMetadata');
        metadata = metadataResult.value;
      }
    } else {
      // Legacy support: migrate old fields to new structure
      const bodyResult = WorkItemBody.create(dto.description);
      if (!bodyResult.ok) throw new Error('Failed to create WorkItemBody');
      body = bodyResult.value;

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
        if (dto.architectureNotes)
          data.architectureNotes = dto.architectureNotes;

        const metadataResult = WorkItemMetadata.create('execution-plan', data);
        if (!metadataResult.ok)
          throw new Error('Failed to create WorkItemMetadata');
        metadata = metadataResult.value;
      }
    }

    const result: {
      title: string;
      description: string;
      priority: string;
      epicId: string;
      acceptanceCriteria: string[];
      body: WorkItemBody;
      metadata?: WorkItemMetadata;
    } = {
      title: dto.title,
      description: dto.description,
      priority: dto.priority,
      epicId: dto.epicRef,
      acceptanceCriteria: dto.acceptanceCriteria,
      body,
    };

    if (metadata) {
      result.metadata = metadata;
    }

    return result;
  }

  static updateWorkItemRequestToDomain(dto: UpdateWorkItemRequestDto): {
    title?: string;
    description?: string;
    priority?: string;
    acceptanceCriteria?: string[];
    body?: WorkItemBody;
    metadata?: WorkItemMetadata | null;
  } {
    const result: {
      title?: string;
      description?: string;
      priority?: string;
      acceptanceCriteria?: string[];
      body?: WorkItemBody;
      metadata?: WorkItemMetadata | null;
    } = {};

    if (dto.title !== undefined) result.title = dto.title;
    if (dto.description !== undefined) result.description = dto.description;
    if (dto.priority !== undefined) result.priority = dto.priority;
    if (dto.acceptanceCriteria !== undefined)
      result.acceptanceCriteria = dto.acceptanceCriteria;

    // Handle new format (body + metadata)
    if (dto.body !== undefined) {
      const bodyResult = WorkItemBody.create(dto.body);
      if (!bodyResult.ok) throw new Error('Failed to create WorkItemBody');
      result.body = bodyResult.value;
    }

    if (dto.metadata !== undefined) {
      if (dto.metadata === null) {
        result.metadata = null;
      } else {
        const metadataResult = WorkItemMetadata.create(
          dto.metadata.templateType,
          dto.metadata.data,
        );
        if (!metadataResult.ok)
          throw new Error('Failed to create WorkItemMetadata');
        result.metadata = metadataResult.value;
      }
    }

    // Legacy support: if old fields are provided without body/metadata, migrate them
    if (
      dto.body === undefined &&
      dto.metadata === undefined &&
      (dto.files !== undefined ||
        dto.testCases !== undefined ||
        dto.additionalNotes !== undefined ||
        dto.architectureNotes !== undefined)
    ) {
      const data: Record<string, unknown> = {};
      let hasData = false;

      if (dto.files !== undefined && dto.files !== null) {
        data.files = dto.files;
        hasData = true;
      }
      if (dto.testCases !== undefined && dto.testCases !== null) {
        data.testCases = dto.testCases;
        hasData = true;
      }
      if (dto.additionalNotes !== undefined && dto.additionalNotes !== null) {
        data.additionalNotes = dto.additionalNotes;
        hasData = true;
      }
      if (
        dto.architectureNotes !== undefined &&
        dto.architectureNotes !== null
      ) {
        data.architectureNotes = dto.architectureNotes;
        hasData = true;
      }

      if (hasData) {
        const metadataResult = WorkItemMetadata.create('execution-plan', data);
        if (!metadataResult.ok)
          throw new Error('Failed to create WorkItemMetadata');
        result.metadata = metadataResult.value;
      }
    }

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

  /**
   * Map DependencyGraph and WorkItems to DependencyGraphResponseDto
   */
  static toDependencyGraphResponseDto(
    graph: DependencyGraph,
    workItems: readonly WorkItem[],
  ): DependencyGraphResponseDto {
    // Create a map of work item ID to work item for quick lookup
    const workItemMap = new Map(workItems.map((wi) => [wi.id.value, wi]));

    // Map nodes from graph (they already have isBlocked calculated)
    const nodes: DependencyGraphNodeDto[] = graph.nodes.map((node) => {
      const workItem = workItemMap.get(node.workItemId);
      return plainToInstance(DependencyGraphNodeDto, {
        workItemId: node.workItemId,
        title: workItem?.title.value ?? '',
        status: node.status,
        isBlocked: node.isBlocked,
      });
    });

    // Map edges from graph
    const edges: DependencyGraphEdgeDto[] = graph.edges.map((edge) =>
      plainToInstance(DependencyGraphEdgeDto, {
        fromId: edge.fromId,
        toId: edge.toId,
      }),
    );

    return plainToInstance(DependencyGraphResponseDto, {
      nodes,
      edges,
    });
  }

  /**
   * Map unblocked work items to UnblockedItemsResponseDto
   */
  static toUnblockedItemsResponseDto(
    items: readonly WorkItem[],
  ): UnblockedItemsResponseDto {
    return plainToInstance(UnblockedItemsResponseDto, {
      items: items.map((item) => PlanningMapper.workItemToResponseDto(item)),
    });
  }

  /**
   * Map blocked status to BlockedStatusResponseDto
   */
  static toBlockedStatusResponseDto(
    isBlocked: boolean,
    blockers: readonly WorkItem[],
  ): BlockedStatusResponseDto {
    return plainToInstance(BlockedStatusResponseDto, {
      isBlocked,
      blockerCount: blockers.length,
    });
  }

  /**
   * Map blockers to BlockersResponseDto
   */
  static toBlockersResponseDto(
    blockers: readonly WorkItem[],
  ): BlockersResponseDto {
    return plainToInstance(BlockersResponseDto, {
      blockers: blockers.map((blocker) =>
        PlanningMapper.workItemToResponseDto(blocker),
      ),
    });
  }
}
