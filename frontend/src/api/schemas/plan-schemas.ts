import { z } from 'zod';

/**
 * Zod schemas for runtime validation
 * Ensures API responses match expected structure
 */

export const planResponseSchema = z.object({
  id: z.string().uuid(),
  title: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  status: z.enum(['active', 'completed', 'archived']),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  version: z.number().int().nonnegative(),
});

export const epicResponseSchema = z.object({
  id: z.string().uuid(),
  planId: z.string().uuid(),
  title: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  order: z.number().int().nonnegative(),
  parentEpicId: z.string().uuid().optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const workItemResponseSchema = z.object({
  id: z.string().uuid(),
  planId: z.string().uuid(),
  epicId: z.string().uuid().optional(),
  title: z.string().min(1).max(100),
  status: z.enum([
    'draft',
    'ready',
    'in_progress',
    'blocked',
    'completed',
    'failed',
    'cancelled',
  ]),
  priority: z.enum(['low', 'medium', 'high', 'critical']),
  body: z.string(),
  acceptanceCriteria: z.array(z.string()),
  metadata: z.record(z.string(), z.unknown()).optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const dependencyResponseSchema = z.object({
  fromId: z.string().uuid(),
  toId: z.string().uuid(),
});

export const activityEventResponseSchema = z.object({
  id: z.string().uuid(),
  workItemId: z.string().uuid(),
  workItemTitle: z.string().min(1),
  planId: z.string().uuid(),
  planName: z.string().min(1),
  oldStatus: z.enum([
    'draft',
    'ready',
    'in_progress',
    'blocked',
    'completed',
    'failed',
    'cancelled',
  ]),
  newStatus: z.enum([
    'draft',
    'ready',
    'in_progress',
    'blocked',
    'completed',
    'failed',
    'cancelled',
  ]),
  timestamp: z.string().datetime(),
  userId: z.string().optional(),
});

export const activityResponseSchema = z.object({
  events: z.array(activityEventResponseSchema),
});

/**
 * Standard error response schema
 */
export const errorResponseSchema = z.object({
  code: z.string(),
  message: z.string(),
  details: z.record(z.string(), z.unknown()).optional(),
  timestamp: z.string().datetime(),
  path: z.string(),
});

/**
 * Array response schemas
 */
export const plansResponseSchema = z.array(planResponseSchema);
export const epicsResponseSchema = z.array(epicResponseSchema);
export const workItemsResponseSchema = z.array(workItemResponseSchema);
export const dependenciesResponseSchema = z.array(dependencyResponseSchema);
export const activityEventsResponseSchema = z.array(
  activityEventResponseSchema,
);

/**
 * Infer types from schemas (for validation only, use Domain Models in components)
 */
export type PlanResponseDto = z.infer<typeof planResponseSchema>;
export type EpicResponseDto = z.infer<typeof epicResponseSchema>;
export type WorkItemResponseDto = z.infer<typeof workItemResponseSchema>;
export type DependencyResponseDto = z.infer<typeof dependencyResponseSchema>;
export type ActivityEventDto = z.infer<typeof activityEventResponseSchema>;
export type ActivityResponseDto = z.infer<typeof activityResponseSchema>;
export type ErrorResponse = z.infer<typeof errorResponseSchema>;

/**
 * Backward compatibility exports (to be removed in Task 1.3)
 * @deprecated Use planResponseSchema and Domain Models instead
 */
export const planSchema = planResponseSchema;
export const epicSchema = epicResponseSchema;
export const workItemSchema = workItemResponseSchema;
export const dependencySchema = dependencyResponseSchema;
export type Plan = PlanResponseDto;
export type Epic = EpicResponseDto;
export type WorkItem = WorkItemResponseDto;
export type Dependency = DependencyResponseDto;
