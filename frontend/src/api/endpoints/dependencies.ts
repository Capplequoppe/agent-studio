import { z } from 'zod';
import {
  toCreateDependencyDto,
  toDependencies,
  toDependency,
  toWorkItems,
} from '../mappers/plan-mappers';
import {
  dependenciesResponseSchema,
  dependencyResponseSchema,
  workItemsResponseSchema,
} from '../schemas/plan-schemas';
import type { Dependency, WorkItem } from '../types';
import type { DependencyResponseDto, WorkItemResponseDto } from '../types/dtos';
import { del, get, post } from '../validated-client';

/**
 * Dependency API endpoints
 * All functions return Domain Models (not DTOs)
 */

/**
 * Fetch all dependencies for a plan
 */
export async function getDependenciesByPlanId(
  planId: string,
): Promise<Dependency[]> {
  const data = await get(
    `/plans/${planId}/dependencies`,
    dependenciesResponseSchema,
  );
  return toDependencies(data as DependencyResponseDto[]);
}

/**
 * Add dependency between work items
 */
export async function addDependency(
  planId: string,
  fromId: string,
  toId: string,
): Promise<Dependency> {
  const requestDto = toCreateDependencyDto({ fromId, toId });
  const data = await post(
    `/plans/${planId}/dependencies`,
    requestDto,
    dependencyResponseSchema,
  );
  return toDependency(data as DependencyResponseDto);
}

/**
 * Remove dependency between work items
 */
export async function removeDependency(
  planId: string,
  fromId: string,
  toId: string,
): Promise<void> {
  await del(
    `/plans/${planId}/dependencies?fromId=${fromId}&toId=${toId}`,
    z.object({ success: z.boolean() }),
  );
}

/**
 * Get unblocked work items (no incomplete blockers)
 */
export async function getUnblockedWorkItems(
  planId: string,
): Promise<WorkItem[]> {
  const data = await get(
    `/plans/${planId}/unblocked-items`,
    workItemsResponseSchema,
  );
  return toWorkItems(data as WorkItemResponseDto[]);
}

/**
 * Get dependency graph for a plan
 */
export async function getDependencyGraph(planId: string): Promise<{
  nodes: Array<{
    id: string;
    title: string;
    status: string;
    isBlocked: boolean;
  }>;
  edges: Array<{ fromId: string; toId: string }>;
}> {
  const data = await get(
    `/plans/${planId}/dependency-graph`,
    z.object({
      nodes: z.array(
        z.object({
          id: z.string().uuid(),
          title: z.string(),
          status: z.string(),
          isBlocked: z.boolean(),
        }),
      ),
      edges: z.array(
        z.object({
          fromId: z.string().uuid(),
          toId: z.string().uuid(),
        }),
      ),
    }),
  );
  return data;
}

/**
 * Check if a work item is blocked
 */
export async function isWorkItemBlocked(
  planId: string,
  workItemId: string,
): Promise<boolean> {
  const result = await get(
    `/plans/${planId}/work-items/${workItemId}/blocked`,
    z.object({ blocked: z.boolean() }),
  );
  return result.blocked;
}

/**
 * Get all transitive blockers for a work item
 */
export async function getWorkItemBlockers(
  planId: string,
  workItemId: string,
): Promise<WorkItem[]> {
  const data = await get(
    `/plans/${planId}/work-items/${workItemId}/blockers`,
    workItemsResponseSchema,
  );
  return toWorkItems(data as WorkItemResponseDto[]);
}
