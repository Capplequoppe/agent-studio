import type { WorkItem } from '../../api/types';
import { PriorityBadge } from './PriorityBadge';

export interface KanbanCardProps {
  workItem: WorkItem;
  onClick: () => void;
}

/**
 * Kanban Card Component (Placeholder for Task 5.1)
 *
 * Displays a work item as a clickable card in the kanban board.
 * Current implementation shows:
 * - Work item title
 * - Priority badge
 * - Clickable to open detail modal
 *
 * Full implementation with drag-and-drop, epic tags, and additional
 * metadata will be completed in Task 5.3.
 *
 * Follows DDD:
 * - Represents a WorkItem aggregate in card view
 * - Displays domain properties (title, priority)
 *
 * Follows Clean Architecture:
 * - Pure presentation component
 * - No business logic, just visual rendering
 *
 * Follows Clean Code:
 * - Simple, focused component
 * - Clear prop interface
 * - Single responsibility
 *
 * Follows SOLID:
 * - SRP: Only renders card UI
 * - OCP: Easy to extend with more fields in Task 5.3
 * - DIP: Depends on WorkItem interface
 */
export function KanbanCard({ workItem, onClick }: KanbanCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full bg-white border border-gray-200 rounded-lg p-3 shadow-sm hover:shadow-md transition-shadow cursor-pointer text-left focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
      aria-label={`View work item: ${workItem.title}`}
    >
      {/* Work Item Title */}
      <h4 className="text-sm font-medium text-gray-900 mb-2 line-clamp-2">
        {workItem.title}
      </h4>

      {/* Priority Badge */}
      <div className="flex items-center gap-2">
        <PriorityBadge priority={workItem.priority} size="small" />
      </div>
    </button>
  );
}
