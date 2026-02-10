import { useWorkItemBlockers } from '../../api/hooks/useDependencies';
import type { Epic, WorkItem } from '../../api/types';
import { formatters } from '../../utils/formatters';
import { PriorityBadge } from './PriorityBadge';
import { StatusBadge } from './StatusBadge';

export interface WorkItemCardProps {
  workItem: WorkItem;
  epic?: Epic;
  onClick: () => void;
  planId: string;
}

/**
 * WorkItemCard Component
 *
 * Displays a single work item as a card (mobile-friendly).
 * Shows: Title, Status badge, Priority badge, Epic name, Criteria count, Created date, Blocker indicator
 *
 * Follows Clean Code principles:
 * - Single Responsibility: Only renders card layout
 * - Pure presentation component
 * - Uses StatusBadge and PriorityBadge components for consistent styling
 */
export function WorkItemCard({
  workItem,
  epic,
  onClick,
  planId,
}: WorkItemCardProps) {
  const { data: blockers } = useWorkItemBlockers(planId, workItem.id);

  const blockerCount = blockers?.length ?? 0;
  const isBlocked = blockerCount > 0;
  const blockerTitles = blockers?.map((b) => b.title).join(', ') ?? '';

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
        {isBlocked && (
          <span
            className="inline-flex items-center px-2 py-0.5 text-xs font-semibold bg-red-100 text-red-800 rounded"
            title={blockerTitles}
          >
            Blocked by {blockerCount}
          </span>
        )}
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
