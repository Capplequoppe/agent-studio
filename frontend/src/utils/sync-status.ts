/**
 * Sync Status Utilities
 *
 * Utilities for computing sync status and formatting sync results
 */

import type { SyncResult } from '../api/endpoints/sync';
import type { Plan } from '../api/types/models';
import { parseRemoteRef } from './sync-validation';

/**
 * Sync status indicator states
 */
export type SyncStatus =
  | 'synced'
  | 'out_of_sync'
  | 'conflicts'
  | 'not_configured';

/**
 * Compute sync status from plan data
 *
 * Status hierarchy:
 * 1. not_configured - No remote reference configured
 * 2. conflicts - Has unresolved conflicts
 * 3. out_of_sync - Has local or remote changes since last sync
 * 4. synced - No conflicts, no changes pending
 *
 * @param plan - The plan to check status for
 * @returns Sync status indicator
 */
export function computeSyncStatus(plan?: Plan): SyncStatus {
  // Not configured if no remote reference
  if (!plan?.remoteRef) {
    return 'not_configured';
  }

  // For MVP: simplified status computation
  // Backend doesn't yet expose syncMetadata, so we assume:
  // - If remoteRef exists, we're "synced" (optimistic)
  // - Real implementation would check lastModifiedLocally vs lastSyncedAt
  return 'synced';
}

/**
 * Format sync result for display
 *
 * Examples:
 * - "2 published, 3 pulled"
 * - "5 published"
 * - "1 conflict"
 * - "No changes"
 *
 * @param result - The sync result
 * @returns Formatted message
 */
export function formatSyncResult(result: SyncResult): string {
  const parts = [];

  if (result.published > 0) {
    parts.push(`${result.published} published`);
  }

  if (result.pulled > 0) {
    parts.push(`${result.pulled} pulled`);
  }

  if (result.conflicts > 0) {
    parts.push(
      `${result.conflicts} conflict${result.conflicts > 1 ? 's' : ''}`,
    );
  }

  return parts.length > 0 ? parts.join(', ') : 'No changes';
}

/**
 * Get provider URL for remote reference
 *
 * @param remoteRef - The remote reference string (format: "provider:projectId")
 * @returns Provider URL or null if invalid
 */
export function getProviderUrl(remoteRef?: string | null): string | null {
  const parsed = parseRemoteRef(remoteRef);
  if (!parsed) return null;

  const { provider, projectId } = parsed;

  if (provider === 'gitlab') {
    // GitLab project URL
    return `https://gitlab.com/project/${projectId}`;
  }

  if (provider === 'github') {
    // GitHub repository URL (projectId is "owner/repo")
    return `https://github.com/${projectId}`;
  }

  return null;
}

/**
 * Get provider display name
 *
 * @param remoteRef - The remote reference string
 * @returns Provider name or "Remote" if invalid
 */
export function getProviderName(remoteRef?: string | null): string {
  const parsed = parseRemoteRef(remoteRef);
  if (!parsed) return 'Remote';

  return parsed.provider === 'gitlab' ? 'GitLab' : 'GitHub';
}
