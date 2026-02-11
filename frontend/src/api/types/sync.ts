/**
 * Sync-related types for conflict resolution and remote provider integration
 */

/**
 * Sync conflict representing divergent local and remote changes
 */
export interface SyncConflict {
  entityType: 'epic' | 'work_item';
  entityId: string;
  entityTitle: string;
  field: string; // 'title', 'description', 'status', 'priority', etc.
  localValue: string;
  remoteValue: string;
}

/**
 * Resolution strategy for a conflict
 */
export type ConflictResolution = 'local' | 'remote';

/**
 * Map of entity IDs to resolution strategies
 */
export interface ConflictResolutionMap {
  [entityId: string]: ConflictResolution;
}

/**
 * Response from conflict resolution endpoint
 */
export interface ResolveConflictsResponse {
  resolved: number;
  failed: number;
}
