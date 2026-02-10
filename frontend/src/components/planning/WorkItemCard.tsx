import type { Epic, WorkItem } from '../../api/types';
import { formatters } from '../../utils/formatters';
import { PriorityBadge } from './PriorityBadge';
import { StatusBadge } from './StatusBadge';

export interface WorkItemCardProps {
  workItem: WorkItem;
  epic?: Epic;
  onClick: () => void;
}

/**
 * WorkItemCard Component
 *
 * Displays a single work item as a card (mobile-friendly).
 * Shows: Title, Status badge, Priority badge, Epic name, Criteria count, Created date
 *
 * Follows Clean Code principles:
 * - Single Responsibility: Only renders card layout
 * - Pure presentation component
 * - Uses StatusBadge and PriorityBadge components for consistent styling
 */
export function WorkItemCard({ workItem, epic, onClick }: WorkItemCardProps) {
  return (
    <button
      type="button"
      className="w-full bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow cursor-pointer text-left"
      onClick={onClick}
    >
      {/* Title */}
      <h3 className="text-base font-semibold text-gray-900 mb-2 hover:text-blue-600">
        {workItem.title}
      </h3>

      {/* Status and Priority Badges */}
      <div className="flex flex-wrap gap-2 mb-3">
        <StatusBadge status={workItem.status} size="small" />
        <PriorityBadge priority={workItem.priority} size="small" />
      </div>

      {/* Epic Name */}
      {epic && (
        <div className="text-sm text-gray-600 mb-2">
          <span className="font-medium">Epic:</span> {epic.title}
        </div>
      )}

      {/* Acceptance Criteria Count */}
      <div className="text-sm text-gray-600 mb-2">
        <span className="font-medium">Criteria:</span>{' '}
        {workItem.acceptanceCriteria.length}
      </div>

      {/* Created Date */}
      <div className="text-xs text-gray-500">
        Created {formatters.formatDate(workItem.createdAt)}
      </div>
    </button>
  );
}
