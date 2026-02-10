import type { WorkItem, WorkItemStatus } from '../../api/types';
import {
  getNextStatus,
  getPreviousStatus,
  STATUS_LABELS,
} from '../../utils/status-transitions';
import { PriorityBadge } from './PriorityBadge';

export interface KanbanCardProps {
  workItem: WorkItem;
  onClick: () => void;
  // Drag-and-drop props (optional, for desktop/tablet)
  isDragging?: boolean;
  // Mobile fallback props (optional, for mobile)
  isMobile?: boolean;
  onStatusChange?: (workItemId: string, newStatus: WorkItemStatus) => void;
  disabled?: boolean;
}

/**
 * Kanban Card Component
 *
 * Displays a work item as a card in the kanban board with two modes:
 *
 * **Desktop/Tablet mode (drag-and-drop):**
 * - Draggable card with visual feedback
 * - Lifts with shadow during drag
 * - Reduced opacity during drag
 *
 * **Mobile mode (status transition buttons):**
 * - Shows Next Status and Previous Status buttons
 * - Buttons follow status transition rules
 * - Min touch target 44x44px (accessibility)
 * - Disabled state during API calls
 *
 * Follows DDD:
 * - Represents a WorkItem aggregate in card view
 * - Displays domain properties (title, priority, status)
 * - Status transitions follow domain rules
 *
 * Follows Clean Architecture:
 * - Pure presentation component
 * - Delegates status changes to parent
 * - No direct API calls
 *
 * Follows Clean Code:
 * - Single level of abstraction
 * - Clear conditional rendering
 * - Descriptive prop names
 *
 * Follows SOLID:
 * - SRP: Only renders card UI (drag behavior handled by parent)
 * - OCP: Easy to extend with more fields
 * - DIP: Depends on WorkItem interface
 */
export function KanbanCard({
  workItem,
  onClick,
  isDragging = false,
  isMobile = false,
  onStatusChange,
  disabled = false,
}: KanbanCardProps) {
  const nextStatus = getNextStatus(workItem.status);
  const prevStatus = getPreviousStatus(workItem.status);

  // Handle status change for mobile buttons
  const handleStatusChange = (newStatus: WorkItemStatus) => {
    if (onStatusChange && !disabled) {
      onStatusChange(workItem.id, newStatus);
    }
  };

  // Base card styles
  const baseStyles =
    'w-full bg-white border border-gray-200 rounded-lg p-3 text-left';

  // Desktop drag styles
  const dragStyles = isDragging
    ? 'shadow-lg opacity-80 rotate-2'
    : 'shadow-sm hover:shadow-md transition-shadow';

  // Card container (div for drag-and-drop, button for mobile)
  const cardContent = (
    <>
      {/* Work Item Title */}
      <h4 className="text-sm font-medium text-gray-900 mb-2 line-clamp-2">
        {workItem.title}
      </h4>

      {/* Priority Badge */}
      <div className="flex items-center gap-2">
        <PriorityBadge priority={workItem.priority} size="small" />
      </div>

      {/* Mobile Status Transition Buttons */}
      {isMobile && (
        <div className="flex gap-2 mt-3">
          {prevStatus && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleStatusChange(prevStatus);
              }}
              disabled={disabled}
              className="flex-1 min-h-[44px] min-w-[44px] px-3 py-2 text-xs font-medium text-gray-700 bg-gray-100 rounded border border-gray-300 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-gray-400"
              aria-label={`Move to ${STATUS_LABELS[prevStatus]}`}
            >
              ← {STATUS_LABELS[prevStatus]}
            </button>
          )}
          {nextStatus && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleStatusChange(nextStatus);
              }}
              disabled={disabled}
              title={
                nextStatus === 'in_progress'
                  ? 'Task integration required'
                  : undefined
              }
              className="flex-1 min-h-[44px] min-w-[44px] px-3 py-2 text-xs font-medium text-white bg-blue-600 rounded border border-blue-700 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-blue-500"
              aria-label={`Move to ${STATUS_LABELS[nextStatus]}`}
            >
              {STATUS_LABELS[nextStatus]} →
            </button>
          )}
        </div>
      )}
    </>
  );

  // Mobile mode: clickable button with status buttons inside
  if (isMobile) {
    return (
      <div className={`${baseStyles} ${dragStyles}`}>
        <button
          type="button"
          onClick={onClick}
          className="w-full text-left focus:outline-none focus:ring-2 focus:ring-blue-500 rounded"
          aria-label={`View work item: ${workItem.title}`}
        >
          <h4 className="text-sm font-medium text-gray-900 mb-2 line-clamp-2">
            {workItem.title}
          </h4>
          <div className="flex items-center gap-2">
            <PriorityBadge priority={workItem.priority} size="small" />
          </div>
        </button>

        {/* Status Transition Buttons */}
        <div className="flex gap-2 mt-3">
          {prevStatus && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleStatusChange(prevStatus);
              }}
              disabled={disabled}
              className="flex-1 min-h-[44px] min-w-[44px] px-3 py-2 text-xs font-medium text-gray-700 bg-gray-100 rounded border border-gray-300 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-gray-400"
              aria-label={`Move to ${STATUS_LABELS[prevStatus]}`}
            >
              ← {STATUS_LABELS[prevStatus]}
            </button>
          )}
          {nextStatus && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleStatusChange(nextStatus);
              }}
              disabled={disabled}
              title={
                nextStatus === 'in_progress'
                  ? 'Task integration required'
                  : undefined
              }
              className="flex-1 min-h-[44px] min-w-[44px] px-3 py-2 text-xs font-medium text-white bg-blue-600 rounded border border-blue-700 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-blue-500"
              aria-label={`Move to ${STATUS_LABELS[nextStatus]}`}
            >
              {STATUS_LABELS[nextStatus]} →
            </button>
          )}
        </div>
      </div>
    );
  }

  // Desktop/tablet mode: draggable div (drag behavior handled by parent via DnD library)
  return (
    <div
      className={`${baseStyles} ${dragStyles} cursor-grab active:cursor-grabbing`}
    >
      <button
        type="button"
        onClick={onClick}
        className="w-full text-left focus:outline-none focus:ring-2 focus:ring-blue-500 rounded"
        aria-label={`View work item: ${workItem.title}`}
      >
        {cardContent}
      </button>
    </div>
  );
}
