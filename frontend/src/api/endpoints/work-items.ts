import { z } from 'zod';
import {
  toCreateWorkItemDto,
  toUpdateWorkItemDto,
  toWorkItem,
  toWorkItems,
} from '../mappers/plan-mappers';
import {
  workItemResponseSchema,
  workItemsResponseSchema,
} from '../schemas/plan-schemas';
import type {
  CreateWorkItemInput,
  UpdateWorkItemInput,
  WorkItem,
} from '../types';
import type { WorkItemResponseDto } from '../types/dtos';
import { del, get, patch, post } from '../validated-client';

/**
 * Work Item API endpoints
 * All functions return Domain Models (not DTOs)
 */

/**
 * Fetch all work items for a plan
 */
export async function getWorkItemsByPlanId(
  planId: string,
): Promise<WorkItem[]> {
  const data = await get(
    `/plans/${planId}/work-items`,
    workItemsResponseSchema,
  );
  return toWorkItems(data as WorkItemResponseDto[]);
}

/**
 * Fetch work item by ID
 */
export async function getWorkItemById(
  planId: string,
  workItemId: string,
): Promise<WorkItem> {
  const data = await get(
    `/plans/${planId}/work-items/${workItemId}`,
    workItemResponseSchema,
  );
  return toWorkItem(data as WorkItemResponseDto);
}

/**
 * Create new work item
 */
export async function createWorkItem(
  planId: string,
  input: CreateWorkItemInput,
): Promise<WorkItem> {
  const requestDto = toCreateWorkItemDto(input);
  const data = await post(
    `/plans/${planId}/work-items`,
    requestDto,
    workItemResponseSchema,
  );
  return toWorkItem(data as WorkItemResponseDto);
}

/**
 * Update existing work item
 */
export async function updateWorkItem(
  planId: string,
  workItemId: string,
  input: UpdateWorkItemInput,
): Promise<WorkItem> {
  const requestDto = toUpdateWorkItemDto(input);
  const data = await patch(
    `/plans/${planId}/work-items/${workItemId}`,
    requestDto,
    workItemResponseSchema,
  );
  return toWorkItem(data as WorkItemResponseDto);
}

/**
 * Delete work item
 */
export async function deleteWorkItem(
  planId: string,
  workItemId: string,
): Promise<void> {
  await del(
    `/plans/${planId}/work-items/${workItemId}`,
    z.object({ success: z.boolean() }),
  );
}

/**
 * Start work on a work item (transition to in_progress)
 */
export async function startWorkItem(
  planId: string,
  workItemId: string,
): Promise<WorkItem> {
  const data = await post(
    `/plans/${planId}/work-items/${workItemId}/start`,
    {},
    workItemResponseSchema,
  );
  return toWorkItem(data as WorkItemResponseDto);
}

/**
 * Complete a work item (transition to completed)
 */
export async function completeWorkItem(
  planId: string,
  workItemId: string,
): Promise<WorkItem> {
  const data = await post(
    `/plans/${planId}/work-items/${workItemId}/complete`,
    {},
    workItemResponseSchema,
  );
  return toWorkItem(data as WorkItemResponseDto);
}

/**
 * Mark work item as blocked
 */
export async function blockWorkItem(
  planId: string,
  workItemId: string,
): Promise<WorkItem> {
  const data = await post(
    `/plans/${planId}/work-items/${workItemId}/block`,
    {},
    workItemResponseSchema,
  );
  return toWorkItem(data as WorkItemResponseDto);
}

/**
 * Mark work item as ready (unblock)
 */
export async function unblockWorkItem(
  planId: string,
  workItemId: string,
): Promise<WorkItem> {
  const data = await post(
    `/plans/${planId}/work-items/${workItemId}/ready`,
    {},
    workItemResponseSchema,
  );
  return toWorkItem(data as WorkItemResponseDto);
}

/**
 * Mark work item as failed
 */
export async function failWorkItem(
  planId: string,
  workItemId: string,
): Promise<WorkItem> {
  const data = await post(
    `/plans/${planId}/work-items/${workItemId}/fail`,
    {},
    workItemResponseSchema,
  );
  return toWorkItem(data as WorkItemResponseDto);
}
