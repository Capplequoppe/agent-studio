import { WorkItemStatus } from '../api/types';

/**
 * Status Transition Rules
 *
 * Defines the allowed status transitions for work items in the kanban board.
 * Used by both drag-and-drop and mobile button fallback to enforce consistent
 * workflow rules.
 *
 * Status flow:
 * - Draft → Ready → In Progress → Completed
 * - Failed/Blocked → Ready (recovery path)
 * - Completed → Ready (reopen)
 * - Cancelled has no next status (terminal state)
 *
 * Follows DDD:
 * - Encapsulates domain rules for WorkItem status transitions
 * - Enforces workflow constraints at the presentation layer
 *
 * Follows Clean Architecture:
 * - Pure functions, no side effects
 * - Domain logic separated from UI components
 * - Can be reused across different views
 *
 * Follows Clean Code:
 * - Descriptive function names (getNextStatus, getPreviousStatus)
 * - Clear documentation of rules
 * - Type-safe with WorkItemStatus enum
 *
 * Follows SOLID:
 * - SRP: Only handles status transition logic
 * - OCP: Easy to add new statuses by extending the maps
 */

/**
 * Get the next allowed status for a work item
 *
 * @param current - Current work item status
 * @returns Next allowed status, or null if no transition is allowed
 */
export function getNextStatus(current: WorkItemStatus): WorkItemStatus | null {
  const flow: Record<WorkItemStatus, WorkItemStatus | null> = {
    [WorkItemStatus.Draft]: WorkItemStatus.Ready,
    [WorkItemStatus.Ready]: WorkItemStatus.InProgress,
    [WorkItemStatus.InProgress]: WorkItemStatus.Completed,
    [WorkItemStatus.Completed]: null,
    [WorkItemStatus.Failed]: WorkItemStatus.Ready,
    [WorkItemStatus.Blocked]: WorkItemStatus.Ready,
    [WorkItemStatus.Cancelled]: null,
  };

  return flow[current];
}

/**
 * Get the previous allowed status for a work item
 *
 * @param current - Current work item status
 * @returns Previous allowed status, or null if no backward transition is allowed
 */
export function getPreviousStatus(
  current: WorkItemStatus,
): WorkItemStatus | null {
  const flow: Record<WorkItemStatus, WorkItemStatus | null> = {
    [WorkItemStatus.Draft]: null,
    [WorkItemStatus.Ready]: WorkItemStatus.Draft,
    [WorkItemStatus.InProgress]: WorkItemStatus.Ready,
    [WorkItemStatus.Completed]: WorkItemStatus.Ready,
    [WorkItemStatus.Failed]: WorkItemStatus.Ready,
    [WorkItemStatus.Blocked]: WorkItemStatus.Ready,
    [WorkItemStatus.Cancelled]: WorkItemStatus.Ready,
  };

  return flow[current];
}

/**
 * Check if a status transition is allowed
 *
 * @param from - Current status
 * @param to - Target status
 * @returns true if transition is allowed, false otherwise
 */
export function isValidTransition(
  from: WorkItemStatus,
  to: WorkItemStatus,
): boolean {
  // No-op: same status
  if (from === to) {
    return false;
  }

  const nextStatus = getNextStatus(from);
  const prevStatus = getPreviousStatus(from);

  return to === nextStatus || to === prevStatus;
}

/**
 * Get human-readable label for a status
 */
export const STATUS_LABELS: Record<WorkItemStatus, string> = {
  [WorkItemStatus.Draft]: 'Draft',
  [WorkItemStatus.Ready]: 'Ready',
  [WorkItemStatus.InProgress]: 'In Progress',
  [WorkItemStatus.Completed]: 'Completed',
  [WorkItemStatus.Failed]: 'Failed',
  [WorkItemStatus.Blocked]: 'Blocked',
  [WorkItemStatus.Cancelled]: 'Cancelled',
};
