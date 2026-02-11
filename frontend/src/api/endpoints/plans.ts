import { z } from 'zod';
import type { UnblockedWorkItem } from '../../utils/priority-sort';
import { toActivityEvents } from '../mappers/activity-mappers';
import {
  activityResponseSchema,
  planResponseSchema,
  plansResponseSchema,
} from '../schemas/plan-schemas';
import type { CreatePlanInput, Plan, UpdatePlanInput } from '../types';
import { toCreatePlanDto, toPlan, toPlans, toUpdatePlanDto } from '../types';
import type { ActivityEvent } from '../types/activity';
import { del, get, patch, post } from '../validated-client';

/**
 * Plan API endpoints
 * All functions return Domain Models (not DTOs)
 */

/**
 * Fetch all plans
 */
export async function getAllPlans(): Promise<Plan[]> {
  const data = await get('/plans', plansResponseSchema);
  return toPlans(data as import('../types/dtos').PlanResponseDto[]);
}

/**
 * Fetch plan by ID
 */
export async function getPlanById(id: string): Promise<Plan> {
  const data = await get(`/plans/${id}`, planResponseSchema);
  return toPlan(data as import('../types/dtos').PlanResponseDto);
}

/**
 * Create new plan
 */
export async function createPlan(input: CreatePlanInput): Promise<Plan> {
  const requestDto = toCreatePlanDto(input);
  const data = await post('/plans', requestDto, planResponseSchema);
  return toPlan(data as import('../types/dtos').PlanResponseDto);
}

/**
 * Update existing plan
 */
export async function updatePlan(
  id: string,
  input: UpdatePlanInput,
): Promise<Plan> {
  const requestDto = toUpdatePlanDto(input);
  const data = await patch(`/plans/${id}`, requestDto, planResponseSchema);
  return toPlan(data as import('../types/dtos').PlanResponseDto);
}

/**
 * Delete plan
 */
export async function deletePlan(id: string): Promise<void> {
  await del(`/plans/${id}`, z.object({ success: z.boolean() }));
}

/**
 * Export plan to markdown (download as ZIP)
 */
export async function exportPlanMarkdown(id: string): Promise<Blob> {
  const response = await fetch(
    `${import.meta.env.VITE_API_BASE_URL}/plans/${id}/export`,
    {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    },
  );

  if (!response.ok) {
    throw new Error(`Export failed: ${response.statusText}`);
  }

  return response.blob();
}

/**
 * Import plan from markdown (upload ZIP file)
 */
export async function importPlanMarkdown(file: File): Promise<Plan> {
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch(
    `${import.meta.env.VITE_API_BASE_URL}/plans/import`,
    {
      method: 'POST',
      body: formData,
    },
  );

  if (!response.ok) {
    throw new Error(`Import failed: ${response.statusText}`);
  }

  const dto = await response.json();
  const validatedDto = planResponseSchema.parse(dto);
  return toPlan(validatedDto as import('../types/dtos').PlanResponseDto);
}

/**
 * Fetch unblocked work items across all plans
 * Returns work items that have no incomplete blockers
 */
export async function getUnblockedItems(): Promise<UnblockedWorkItem[]> {
  const unblockedItemResponseSchema = z.object({
    id: z.string().uuid(),
    title: z.string(),
    planId: z.string().uuid(),
    planName: z.string(),
    priority: z.enum(['low', 'medium', 'high', 'critical']),
    status: z.string(),
  });

  const unblockedItemsResponseSchema = z.object({
    workItems: z.array(unblockedItemResponseSchema),
  });

  const data = await get(
    '/plans/unblocked-items',
    unblockedItemsResponseSchema,
  );

  // Map string priority to WorkItemPriority enum
  return data.workItems.map((item) => ({
    ...item,
    priority: (item.priority.charAt(0).toUpperCase() +
      item.priority.slice(
        1,
      )) as any as import('../../utils/priority-sort').UnblockedWorkItem['priority'],
  }));
}

/**
 * Fetch recent activity events
 * Returns last 20 work item status change events
 */
export async function getActivity(): Promise<ActivityEvent[]> {
  const data = await get('/plans/activity', activityResponseSchema);
  return toActivityEvents(data.events);
}
