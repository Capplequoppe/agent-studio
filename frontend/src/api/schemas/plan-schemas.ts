import { z } from 'zod';

/**
 * Plan response schema
 */
export const planSchema = z.object({
  id: z.string().uuid(),
  title: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  status: z.enum(['active', 'completed', 'archived']),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  version: z.number().int().nonnegative(),
});

export type Plan = z.infer<typeof planSchema>;

/**
 * Epic response schema
 */
export const epicSchema = z.object({
  id: z.string().uuid(),
  planId: z.string().uuid(),
  title: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  order: z.number().int().nonnegative(),
  parentEpicId: z.string().uuid().optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type Epic = z.infer<typeof epicSchema>;

/**
 * Work Item response schema
 */
export const workItemSchema = z.object({
  id: z.string().uuid(),
  planId: z.string().uuid(),
  epicId: z.string().uuid().optional(),
  title: z.string().min(1).max(100),
  status: z.enum(['ready', 'in_progress', 'blocked', 'completed', 'failed']),
  priority: z.enum(['low', 'medium', 'high', 'critical']),
  body: z.string(),
  acceptanceCriteria: z.array(z.string()),
  metadata: z.record(z.string(), z.unknown()).optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type WorkItem = z.infer<typeof workItemSchema>;

/**
 * Dependency response schema
 */
export const dependencySchema = z.object({
  fromId: z.string().uuid(),
  toId: z.string().uuid(),
});

export type Dependency = z.infer<typeof dependencySchema>;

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

export type ErrorResponse = z.infer<typeof errorResponseSchema>;
