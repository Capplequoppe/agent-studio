import { z } from 'zod';
import { post } from '../validated-client';

/**
 * Sync API endpoints for remote provider integration (GitLab/GitHub)
 */

/**
 * Sync result interface
 */
export interface SyncResult {
  published: number;
  pulled: number;
  conflicts: number;
}

/**
 * Sync request input
 */
export interface SyncRequest {
  provider: 'gitlab' | 'github';
  projectId: string;
}

/**
 * Test connection response
 */
export interface TestConnectionResponse {
  success: boolean;
  projectName: string;
  projectUrl: string;
}

/**
 * Sync result schema
 */
const syncResultSchema = z.object({
  published: z.number().int().nonnegative(),
  pulled: z.number().int().nonnegative(),
  conflicts: z.number().int().nonnegative(),
});

/**
 * Sync plan with remote provider (publish + pull)
 */
export async function syncPlan(
  planId: string,
  request: SyncRequest,
): Promise<SyncResult> {
  return post(`/plans/${planId}/sync`, request, syncResultSchema);
}

/**
 * Publish plan to remote provider (one-way sync)
 */
export async function publishPlan(
  planId: string,
  request: SyncRequest,
): Promise<SyncResult> {
  return post(`/plans/${planId}/sync/publish`, request, syncResultSchema);
}

/**
 * Pull from remote provider (one-way sync)
 */
export async function pullPlan(
  planId: string,
  request: SyncRequest,
): Promise<SyncResult> {
  return post(`/plans/${planId}/sync/pull`, request, syncResultSchema);
}

/**
 * Resolve conflict by choosing local or remote version
 */
export async function resolveConflict(
  planId: string,
  entityId: string,
  resolution: 'local' | 'remote',
): Promise<void> {
  await post(
    `/plans/${planId}/sync/resolve`,
    { entityId, resolution },
    z.object({ success: z.boolean() }),
  );
}

/**
 * Test connection schema
 */
const testConnectionSchema = z.object({
  success: z.boolean(),
  projectName: z.string(),
  projectUrl: z.string(),
});

/**
 * Test connection to remote provider
 */
export async function testConnection(
  planId: string,
  provider: 'gitlab' | 'github',
  projectId: string,
): Promise<TestConnectionResponse> {
  return post(
    `/plans/${planId}/sync/test`,
    { provider, projectId },
    testConnectionSchema,
  );
}
