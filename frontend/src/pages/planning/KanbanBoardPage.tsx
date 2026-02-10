import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useEpics } from '../../api/hooks/useEpics';
import { useWorkItems } from '../../api/hooks/useWorkItems';
import type { WorkItem } from '../../api/types';
import { WorkItemStatus } from '../../api/types';
import { KanbanColumn } from '../../components/planning/KanbanColumn';
import { WorkItemDetail } from '../../components/planning/WorkItemDetail';
import { SkeletonCard } from '../../components/ui/SkeletonCard';
import { validateUUIDParam } from '../../utils/validation';

// Define status order for kanban board columns
const STATUS_ORDER: WorkItemStatus[] = [
  WorkItemStatus.Draft,
  WorkItemStatus.Ready,
  WorkItemStatus.InProgress,
  WorkItemStatus.Completed,
  WorkItemStatus.Failed,
  WorkItemStatus.Blocked,
  WorkItemStatus.Cancelled,
];

/**
 * Kanban Board Page
 *
 * Displays work items organized by status in a horizontal kanban board layout.
 * Features:
 * - 7 status columns (Draft, Ready, In Progress, Completed, Failed, Blocked, Cancelled)
 * - Horizontal scrolling on overflow
 * - Sticky column headers on vertical scroll
 * - Full-height layout with viewport-based sizing
 * - Work item detail modal on card click
 * - Responsive mobile support
 *
 * Follows DDD:
 * - Visualizes WorkItem aggregates organized by status
 * - Respects WorkItemStatus value object
 *
 * Follows Clean Architecture:
 * - Presentation layer (page component)
 * - Receives work items from use case layer (hooks)
 * - Delegates rendering to KanbanColumn components
 *
 * Follows SOLID:
 * - SRP: Page orchestrates board layout, column handles status-specific rendering
 * - OCP: New statuses can be added to STATUS_ORDER without modifying components
 * - DIP: Depends on WorkItem interface, not concrete implementations
 */
export function KanbanBoardPage() {
  const { id } = useParams();
  const [selectedWorkItemId, setSelectedWorkItemId] = useState<string | null>(
    null,
  );

  // Validate UUID parameter
  const planId = validateUUIDParam(id, 'Plan ID');

  // Fetch work items and epics for this plan
  const { data: workItems, isLoading, isError, error } = useWorkItems(planId);
  const { data: epics } = useEpics(planId);

  // Find selected work item
  const selectedWorkItem = useMemo(() => {
    if (!selectedWorkItemId || !workItems) return null;
    return workItems.find((wi) => wi.id === selectedWorkItemId) ?? null;
  }, [selectedWorkItemId, workItems]);

  // Find epic for selected work item
  const selectedEpic = useMemo(() => {
    if (!selectedWorkItem?.epicId || !epics) return undefined;
    return epics.find((e) => e.id === selectedWorkItem.epicId);
  }, [selectedWorkItem, epics]);

  // Group work items by status
  const workItemsByStatus = STATUS_ORDER.reduce(
    (acc, status) => {
      acc[status] = workItems?.filter((item) => item.status === status) ?? [];
      return acc;
    },
    {} as Record<WorkItemStatus, WorkItem[]>,
  );

  // Handle card click to open detail modal
  const handleCardClick = (workItemId: string) => {
    setSelectedWorkItemId(workItemId);
  };

  const handleCloseModal = () => {
    setSelectedWorkItemId(null);
  };

  // Error state - let error boundary handle it
  if (isError) {
    throw error;
  }

  // Loading state
  if (isLoading) {
    return (
      <div className="flex flex-col h-full">
        <div className="mb-4">
          <h2 className="text-2xl font-bold text-gray-900">Kanban Board</h2>
          <p className="text-sm text-gray-600 mt-1">
            Visual workflow view of work items
          </p>
        </div>

        {/* Loading skeleton for columns */}
        <div className="overflow-x-auto flex-1">
          <div className="flex gap-4 min-w-max h-full p-4">
            {STATUS_ORDER.map((status) => (
              <div key={status} className="w-72 flex flex-col">
                <div className="bg-white border-b-2 border-gray-200 p-3 mb-4">
                  <div className="h-6 bg-gray-200 rounded animate-pulse w-32" />
                </div>
                <div className="space-y-3">
                  <SkeletonCard />
                  <SkeletonCard />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Page Header */}
      <div className="mb-4">
        <h2 className="text-2xl font-bold text-gray-900">Kanban Board</h2>
        <p className="text-sm text-gray-600 mt-1">
          Visual workflow view of work items organized by status
        </p>
      </div>

      {/* Kanban Board with horizontal scroll */}
      <div className="overflow-x-auto overflow-y-auto flex-1 border border-gray-200 rounded-lg bg-gray-50">
        <div className="flex gap-4 min-w-max h-full p-4">
          {STATUS_ORDER.map((status) => (
            <KanbanColumn
              key={status}
              status={status}
              workItems={workItemsByStatus[status] ?? []}
              onCardClick={handleCardClick}
            />
          ))}
        </div>
      </div>

      {/* Work Item Detail Modal */}
      {selectedWorkItem && (
        <WorkItemDetail
          {...(selectedEpic
            ? {
                workItem: selectedWorkItem,
                epic: selectedEpic,
                planId,
                availableEpics: epics ?? [],
                isOpen: true,
                onClose: handleCloseModal,
              }
            : {
                workItem: selectedWorkItem,
                planId,
                availableEpics: epics ?? [],
                isOpen: true,
                onClose: handleCloseModal,
              })}
        />
      )}
    </div>
  );
}
