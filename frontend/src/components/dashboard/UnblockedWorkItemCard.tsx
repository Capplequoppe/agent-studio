import type { UnblockedWorkItem } from '../../utils/priority-sort';
import { PriorityBadge } from '../planning/PriorityBadge';
import { StatusBadge } from '../planning/StatusBadge';

export interface UnblockedWorkItemCardProps {
  item: UnblockedWorkItem;
  onClick: (item: UnblockedWorkItem) => void;
}

/**
 * UnblockedWorkItemCard Component
 *
 * Displays a single unblocked work item in the dashboard widget:
 * - Work item title (truncated to 50 chars)
 * - Plan name (gray, smaller text)
 * - Priority badge (color-coded)
 * - Status badge
 * - Hover effect for interactivity
 *
 * Follows DDD:
 * - Presents work item data from domain model
 *
 * Follows Clean Architecture:
 * - Pure presentation component
 * - No business logic
 *
 * Follows SOLID:
 * - SRP: Only renders a single work item card
 * - OCP: Easy to add new fields without changing structure
 * - DIP: Depends on UnblockedWorkItem interface
 */
export function UnblockedWorkItemCard({
  item,
  onClick,
}: UnblockedWorkItemCardProps) {
  const truncatedTitle =
    item.title.length > 50 ? `${item.title.slice(0, 50)}...` : item.title;

  // Priority is already WorkItemPriority from API mapper
  const priorityEnum = item.priority;

  return (
    <button
      type="button"
      onClick={() => onClick(item)}
      className="w-full text-left p-3 rounded-lg border border-gray-200 hover:bg-gray-50 cursor-pointer transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
      aria-label={`Open work item: ${item.title}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <p className="font-medium text-gray-900 truncate" title={item.title}>
            {truncatedTitle}
          </p>
          <p className="text-xs text-gray-500 mt-1">{item.planName}</p>
        </div>
        <div className="flex items-center gap-1 flex-shrink-0">
          <PriorityBadge priority={priorityEnum} size="small" />
          <StatusBadge status={item.status as any} size="small" />
        </div>
      </div>
    </button>
  );
}
