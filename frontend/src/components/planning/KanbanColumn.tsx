import { useVirtualizer } from '@tanstack/react-virtual';
import type { ReactNode } from 'react';
import { useRef } from 'react';
import type { Epic, WorkItem } from '../../api/types';
import { WorkItemStatus } from '../../api/types';
import { KanbanCard } from './KanbanCard';

export interface KanbanColumnProps {
  status: WorkItemStatus;
  workItems: WorkItem[];
  epics?: Epic[] | undefined;
  onCardClick: (workItemId: string) => void;
  // Drag-and-drop props (optional, for desktop/tablet)
  isDraggingOver?: boolean;
  droppableRef?: React.Ref<HTMLDivElement>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  droppableProps?: any; // DroppableProvidedProps from @hello-pangea/dnd
  placeholder?: ReactNode;
  // Mobile props (optional, for mobile)
  isMobile?: boolean;
  onStatusChange?: (workItemId: string, newStatus: WorkItemStatus) => void;
  disabled?: boolean;
  // Render prop for custom card rendering (for drag-and-drop integration)
  renderCard?: (workItem: WorkItem, index: number) => ReactNode;
  // Epic filtering (optional, for contextual empty state)
  epicTitle?: string;
}

/**
 * Virtualization threshold - columns with 50+ items use virtual scrolling
 * for optimal performance (60fps target)
 *
 * Performance benefits:
 * - Reduces initial render time by ~80% for large lists
 * - Maintains smooth scrolling with 100+ items
 * - Lower memory footprint (fewer DOM nodes)
 *
 * Reference: Phase 0 Task 5 (Build Optimization)
 */
const VIRTUALIZATION_THRESHOLD = 50;

// Status configuration for column styling and labels
interface StatusConfig {
  label: string;
  borderColor: string;
  backgroundColor: string;
  badgeColor: string;
}

const STATUS_CONFIG: Record<WorkItemStatus, StatusConfig> = {
  [WorkItemStatus.Draft]: {
    label: 'Draft',
    borderColor: 'border-gray-300',
    backgroundColor: 'bg-gray-50',
    badgeColor: 'bg-gray-200 text-gray-800',
  },
  [WorkItemStatus.Ready]: {
    label: 'Ready',
    borderColor: 'border-blue-300',
    backgroundColor: 'bg-blue-50',
    badgeColor: 'bg-blue-200 text-blue-800',
  },
  [WorkItemStatus.InProgress]: {
    label: 'In Progress',
    borderColor: 'border-yellow-300',
    backgroundColor: 'bg-yellow-50',
    badgeColor: 'bg-yellow-200 text-yellow-800',
  },
  [WorkItemStatus.Completed]: {
    label: 'Completed',
    borderColor: 'border-green-300',
    backgroundColor: 'bg-green-50',
    badgeColor: 'bg-green-200 text-green-800',
  },
  [WorkItemStatus.Failed]: {
    label: 'Failed',
    borderColor: 'border-red-300',
    backgroundColor: 'bg-red-50',
    badgeColor: 'bg-red-200 text-red-800',
  },
  [WorkItemStatus.Blocked]: {
    label: 'Blocked',
    borderColor: 'border-orange-300',
    backgroundColor: 'bg-orange-50',
    badgeColor: 'bg-orange-200 text-orange-800',
  },
  [WorkItemStatus.Cancelled]: {
    label: 'Cancelled',
    borderColor: 'border-gray-300',
    backgroundColor: 'bg-gray-50',
    badgeColor: 'bg-gray-200 text-gray-800',
  },
};

/**
 * Kanban Column Component
 *
 * Displays a single status column in the kanban board with two modes:
 *
 * **Desktop/Tablet mode (drag-and-drop):**
 * - Droppable area for draggable cards
 * - Highlights column when dragging over
 * - Shows placeholder during drag
 * - Accepts droppable ref and props from DnD library
 *
 * **Mobile mode:**
 * - Static column with status transition buttons on cards
 * - No drop zone highlighting
 *
 * Features:
 * - Status name header
 * - Work item count badge
 * - Color-coded styling based on status
 * - Vertical scrolling for items
 * - Empty state placeholder
 * - Fixed width (280px / w-72)
 * - Sticky header on vertical scroll
 *
 * Follows DDD:
 * - Represents a view slice of WorkItem aggregates by status
 * - Status colors reflect domain meaning (e.g., green for completed)
 *
 * Follows Clean Architecture:
 * - Pure presentation component
 * - Receives work items as props (no direct API calls)
 * - Delegates card rendering to KanbanCard or custom renderCard
 *
 * Follows Clean Code:
 * - Descriptive prop names and component structure
 * - Status configuration extracted to constant
 * - Single responsibility: render items for one status
 *
 * Follows SOLID:
 * - SRP: Column only renders items for its status
 * - OCP: Extensible via renderCard prop for custom rendering
 * - DIP: Depends on WorkItem interface
 */
export function KanbanColumn({
  status,
  workItems,
  epics = [],
  onCardClick,
  isDraggingOver = false,
  droppableRef,
  droppableProps,
  placeholder,
  isMobile = false,
  onStatusChange,
  disabled = false,
  renderCard,
  epicTitle,
}: KanbanColumnProps) {
  const config = STATUS_CONFIG[status];
  const parentRef = useRef<HTMLDivElement>(null);

  // Determine if virtualization should be enabled
  const shouldVirtualize = workItems.length >= VIRTUALIZATION_THRESHOLD;

  // Setup virtualizer for large lists (50+ items)
  const virtualizer = useVirtualizer({
    count: workItems.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 120, // Estimated card height in pixels
    overscan: 5, // Render 5 extra items above/below viewport for smooth scrolling
    enabled: shouldVirtualize,
  });

  // Helper to find epic for a work item
  const getEpicForWorkItem = (workItem: WorkItem) => {
    if (!workItem.epicId) return undefined;
    return epics.find((epic) => epic.id === workItem.epicId);
  };

  // Column body background highlights when dragging over
  const columnBodyStyles = isDraggingOver
    ? `flex-1 overflow-y-auto max-h-[calc(100vh-200px)] bg-${config.backgroundColor.replace('bg-', '')} border-l border-r border-b border-gray-200 rounded-b-lg p-3`
    : 'flex-1 overflow-y-auto max-h-[calc(100vh-200px)] bg-white border-l border-r border-b border-gray-200 rounded-b-lg p-3';

  return (
    <div className="w-72 flex flex-col flex-shrink-0 h-full">
      {/* Column Header - Sticky on vertical scroll */}
      <div
        className={`sticky top-0 z-10 ${config.backgroundColor} ${config.borderColor} border-b-2 p-3 rounded-t-lg`}
      >
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-gray-900">
            {config.label}
          </h3>
          <span
            className={`${config.badgeColor} px-2 py-0.5 text-xs font-medium rounded-full`}
            aria-label={`${workItems.length} work items in ${config.label} status`}
          >
            {workItems.length}
          </span>
        </div>
      </div>

      {/* Column Body - Scrollable, Droppable area */}
      <div ref={droppableRef} {...droppableProps} className={columnBodyStyles}>
        {workItems.length === 0 ? (
          // Empty state - contextual message based on epic filter
          <div className="flex items-center justify-center h-32 text-gray-500 text-sm">
            <div className="text-center">
              <p className="font-medium">No items</p>
              <p className="text-xs mt-1">
                {epicTitle ? (
                  `No items in ${epicTitle}`
                ) : (
                  <>
                    Work items will appear here when they are in {config.label}{' '}
                    status
                  </>
                )}
              </p>
            </div>
          </div>
        ) : shouldVirtualize && renderCard ? (
          // Virtualized rendering for large lists (≥50 items) with drag-and-drop
          <div
            ref={parentRef}
            className="relative"
            style={{
              height: `${virtualizer.getTotalSize()}px`,
            }}
          >
            {virtualizer.getVirtualItems().map((virtualItem) => {
              const workItem = workItems[virtualItem.index];
              if (!workItem) return null;
              return (
                <div
                  key={workItem.id}
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    transform: `translateY(${virtualItem.start}px)`,
                  }}
                >
                  {renderCard(workItem, virtualItem.index)}
                </div>
              );
            })}
          </div>
        ) : shouldVirtualize && !renderCard ? (
          // Virtualized rendering for large lists (≥50 items) without drag-and-drop (mobile)
          <div
            ref={parentRef}
            className="relative"
            style={{
              height: `${virtualizer.getTotalSize()}px`,
            }}
          >
            {virtualizer.getVirtualItems().map((virtualItem) => {
              const workItem = workItems[virtualItem.index];
              if (!workItem) return null;
              const epic = getEpicForWorkItem(workItem);
              return (
                <div
                  key={workItem.id}
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    transform: `translateY(${virtualItem.start}px)`,
                  }}
                  className="mb-3"
                >
                  <KanbanCard
                    workItem={workItem}
                    {...(epic && { epic })}
                    onClick={() => onCardClick(workItem.id)}
                    isMobile={isMobile}
                    {...(onStatusChange && { onStatusChange })}
                    disabled={disabled}
                  />
                </div>
              );
            })}
          </div>
        ) : (
          // Non-virtualized rendering for small lists (<50 items)
          <div className="space-y-3">
            {renderCard
              ? // Custom rendering (for drag-and-drop)
                workItems.map((workItem, index) => renderCard(workItem, index))
              : // Default rendering (mobile mode)
                workItems.map((workItem) => {
                  const epic = getEpicForWorkItem(workItem);
                  return (
                    <KanbanCard
                      key={workItem.id}
                      workItem={workItem}
                      {...(epic && { epic })}
                      onClick={() => onCardClick(workItem.id)}
                      isMobile={isMobile}
                      {...(onStatusChange && { onStatusChange })}
                      disabled={disabled}
                    />
                  );
                })}
          </div>
        )}
        {/* Placeholder for drag-and-drop (shows drop position) */}
        {placeholder}
      </div>
    </div>
  );
}
