import { WorkItemPriority } from '../api/types';

/**
 * Priority sorting order mapping
 * Lower values = higher priority
 */
const PRIORITY_ORDER: Record<WorkItemPriority, number> = {
  [WorkItemPriority.Critical]: 0,
  [WorkItemPriority.High]: 1,
  [WorkItemPriority.Medium]: 2,
  [WorkItemPriority.Low]: 3,
};

/**
 * UnblockedWorkItem interface
 * Represents a work item that is ready to be worked on (no incomplete blockers)
 */
export interface UnblockedWorkItem {
  id: string;
  title: string;
  planId: string;
  planName: string;
  priority: WorkItemPriority;
  status: string;
}

/**
 * Sort unblocked work items by priority
 *
 * Priority order (high to low):
 * - Critical
 * - High
 * - Medium
 * - Low
 *
 * @param items - Array of unblocked work items
 * @returns Sorted array (does not mutate original)
 *
 * Follows Clean Code:
 * - Pure function (no side effects)
 * - Single responsibility
 * - Explicit naming
 */
export function sortByPriority(
  items: UnblockedWorkItem[],
): UnblockedWorkItem[] {
  return [...items].sort((a, b) => {
    return PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
  });
}
