import { z } from 'zod';
import {
  toCreateEpicDto,
  toEpic,
  toEpics,
  toUpdateEpicDto,
} from '../mappers/plan-mappers';
import {
  epicResponseSchema,
  epicsResponseSchema,
} from '../schemas/plan-schemas';
import type { CreateEpicInput, Epic, UpdateEpicInput } from '../types';
import { del, get, patch, post } from '../validated-client';

/**
 * Epic API endpoints
 * All functions return Domain Models (not DTOs)
 */

/**
 * Fetch all epics for a plan
 */
export async function getEpicsByPlanId(planId: string): Promise<Epic[]> {
  const data = await get(`/plans/${planId}/epics`, epicsResponseSchema);
  return toEpics(data as import('../types/dtos').EpicResponseDto[]);
}

/**
 * Fetch epic by ID
 */
export async function getEpicById(
  planId: string,
  epicId: string,
): Promise<Epic> {
  const data = await get(
    `/plans/${planId}/epics/${epicId}`,
    epicResponseSchema,
  );
  return toEpic(data as import('../types/dtos').EpicResponseDto);
}

/**
 * Create new epic
 */
export async function createEpic(
  planId: string,
  input: CreateEpicInput,
): Promise<Epic> {
  const requestDto = toCreateEpicDto(input);
  const data = await post(
    `/plans/${planId}/epics`,
    requestDto,
    epicResponseSchema,
  );
  return toEpic(data as import('../types/dtos').EpicResponseDto);
}

/**
 * Update existing epic
 */
export async function updateEpic(
  planId: string,
  epicId: string,
  input: UpdateEpicInput,
): Promise<Epic> {
  const requestDto = toUpdateEpicDto(input);
  const data = await patch(
    `/plans/${planId}/epics/${epicId}`,
    requestDto,
    epicResponseSchema,
  );
  return toEpic(data as import('../types/dtos').EpicResponseDto);
}

/**
 * Delete epic
 */
export async function deleteEpic(
  planId: string,
  epicId: string,
): Promise<void> {
  await del(
    `/plans/${planId}/epics/${epicId}`,
    z.object({ success: z.boolean() }),
  );
}

/**
 * Reorder epics
 */
export async function reorderEpics(
  planId: string,
  epicIds: string[],
): Promise<Epic[]> {
  const data = await post(
    `/plans/${planId}/epics/reorder`,
    { epicIds },
    epicsResponseSchema,
  );
  return toEpics(data as import('../types/dtos').EpicResponseDto[]);
}
