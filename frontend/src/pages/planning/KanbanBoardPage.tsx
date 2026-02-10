import type { DropResult } from '@hello-pangea/dnd';
import { DragDropContext, Draggable, Droppable } from '@hello-pangea/dnd';
import { X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { useEpics } from '../../api/hooks/useEpics';
import { useWorkItems } from '../../api/hooks/useWorkItems';
import type { WorkItem } from '../../api/types';
import { WorkItemStatus } from '../../api/types';
import { KanbanCard } from '../../components/planning/KanbanCard';
import { KanbanColumn } from '../../components/planning/KanbanColumn';
import { WorkItemDetail } from '../../components/planning/WorkItemDetail';
import type { SelectOption } from '../../components/ui/Select';
import { Select } from '../../components/ui/Select';
import { SkeletonCard } from '../../components/ui/SkeletonCard';
import { useKanbanStatusUpdate } from '../../hooks/useKanbanStatusUpdate';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { toast } from '../../lib/toast';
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
 * Displays work items organized by status in a horizontal kanban board layout with two modes:
 *
 * **Desktop/Tablet mode (≥768px):**
 * - Full drag-and-drop functionality via @hello-pangea/dnd
 * - Draggable cards with visual feedback
 * - Droppable columns with highlighting
 * - Optimistic updates on status change
 *
 * **Mobile mode (<768px):**
 * - Status transition buttons on each card
 * - Next Status / Previous Status buttons
 * - No drag-and-drop (better UX on touch devices)
 * - Respects status flow rules
 *
 * Features:
 * - 7 status columns (Draft, Ready, In Progress, Completed, Failed, Blocked, Cancelled)
 * - Horizontal scrolling on overflow
 * - Sticky column headers on vertical scroll
 * - Full-height layout with viewport-based sizing
 * - Work item detail modal on card click
 * - Optimistic UI updates with rollback on error
 * - Prevents drops to In Progress status (no Task integration yet)
 * - Success/error toast notifications
 * - Drag disabled during API calls
 *
 * Follows DDD:
 * - Visualizes WorkItem aggregates organized by status
 * - Respects WorkItemStatus value object
 * - Status transitions follow domain rules
 *
 * Follows Clean Architecture:
 * - Presentation layer (page component)
 * - Receives work items from use case layer (hooks)
 * - Delegates rendering to KanbanColumn/KanbanCard components
 * - Status change delegated to mutation hook
 *
 * Follows SOLID:
 * - SRP: Page orchestrates board layout, column handles status-specific rendering
 * - OCP: New statuses can be added to STATUS_ORDER without modifying components
 * - DIP: Depends on WorkItem interface, not concrete implementations
 */
export function KanbanBoardPage() {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedWorkItemId, setSelectedWorkItemId] = useState<string | null>(
    null,
  );

  // Validate UUID parameter
  const planId = validateUUIDParam(id, 'Plan ID');

  // Detect mobile viewport
  const isMobile = useMediaQuery('(max-width: 767px)');

  // Get epic filter from URL params
  const epicFilter = searchParams.get('epic') ?? 'all';

  // Fetch work items and epics for this plan
  const { data: workItems, isLoading, isError, error } = useWorkItems(planId);
  const { data: epics } = useEpics(planId);

  // Mutation hook for updating work item status (works for any work item)
  const updateStatusMutation = useKanbanStatusUpdate(planId);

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

  // Filter work items by epic if filter is active
  const filteredWorkItems = useMemo(() => {
    if (epicFilter === 'all' || !workItems) return workItems ?? [];
    return workItems.filter((wi) => wi.epicId === epicFilter);
  }, [workItems, epicFilter]);

  // Find filtered epic title for empty state messages
  const filteredEpicTitle = useMemo(() => {
    if (epicFilter === 'all' || !epics) return undefined;
    return epics.find((e) => e.id === epicFilter)?.title;
  }, [epicFilter, epics]);

  // Build epic filter options with work item counts
  const epicFilterOptions: SelectOption[] = useMemo(() => {
    if (!epics || !workItems) {
      return [{ value: 'all', label: 'All Epics' }];
    }

    const allOption: SelectOption = {
      value: 'all',
      label: `All Epics (${workItems.length})`,
    };

    const epicOptions: SelectOption[] = epics.map((epic) => {
      const count = workItems.filter((wi) => wi.epicId === epic.id).length;
      return {
        value: epic.id,
        label: `${epic.title} (${count})`,
      };
    });

    return [allOption, ...epicOptions];
  }, [epics, workItems]);

  // Group filtered work items by status
  const workItemsByStatus = STATUS_ORDER.reduce(
    (acc, status) => {
      acc[status] =
        filteredWorkItems.filter((item) => item.status === status) ?? [];
      return acc;
    },
    {} as Record<WorkItemStatus, WorkItem[]>,
  );

  // Handle drag-and-drop (desktop/tablet only)
  const handleDragEnd = (result: DropResult) => {
    if (!result.destination) return;

    const { draggableId, source, destination } = result;

    // Same column - no-op
    if (source.droppableId === destination.droppableId) return;

    // In Progress blocked (no Task integration yet)
    if (destination.droppableId === WorkItemStatus.InProgress) {
      toast.error('Task integration required to start work items');
      return;
    }

    // Update status via mutation
    handleStatusChange(draggableId, destination.droppableId as WorkItemStatus);
  };

  // Handle status change (both drag-and-drop and mobile buttons)
  const handleStatusChange = (
    workItemId: string,
    newStatus: WorkItemStatus,
  ) => {
    // Prevent transition to In Progress
    if (newStatus === WorkItemStatus.InProgress) {
      toast.error('Task integration required to start work items');
      return;
    }

    // Update status via mutation
    updateStatusMutation.mutate({ workItemId, status: newStatus });
  };

  // Handle card click to open detail modal
  const handleCardClick = (workItemId: string) => {
    setSelectedWorkItemId(workItemId);
  };

  const handleCloseModal = () => {
    setSelectedWorkItemId(null);
  };

  // Handle epic filter change
  const handleEpicFilterChange = (newEpicId: string) => {
    if (newEpicId === 'all') {
      searchParams.delete('epic');
    } else {
      searchParams.set('epic', newEpicId);
    }
    setSearchParams(searchParams);
  };

  // Handle clear filter
  const handleClearFilter = () => {
    searchParams.delete('epic');
    setSearchParams(searchParams);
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

  // Mobile mode: Static columns with status transition buttons
  if (isMobile) {
    return (
      <div className="flex flex-col h-full">
        {/* Page Header */}
        <div className="mb-4">
          <h2 className="text-2xl font-bold text-gray-900">Kanban Board</h2>
          <p className="text-sm text-gray-600 mt-1">
            Visual workflow view of work items organized by status
          </p>
        </div>

        {/* Toolbar with Epic Filter */}
        <div className="mb-4 flex items-center gap-3">
          <Select
            value={epicFilter}
            onChange={handleEpicFilterChange}
            options={epicFilterOptions}
            aria-label="Filter by epic"
            className="flex-1"
          />
          {epicFilter !== 'all' && (
            <button
              type="button"
              onClick={handleClearFilter}
              className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-md transition-colors"
              aria-label="Clear epic filter"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Mobile Kanban Board */}
        <div className="overflow-x-auto overflow-y-auto flex-1 border border-gray-200 rounded-lg bg-gray-50">
          <div className="flex gap-4 min-w-max h-full p-4">
            {STATUS_ORDER.map((status) => (
              <KanbanColumn
                key={status}
                status={status}
                workItems={workItemsByStatus[status] ?? []}
                epics={epics}
                onCardClick={handleCardClick}
                isMobile={true}
                onStatusChange={handleStatusChange}
                disabled={updateStatusMutation.isPending}
                {...(filteredEpicTitle && { epicTitle: filteredEpicTitle })}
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

  // Desktop/Tablet mode: Drag-and-drop with DragDropContext
  return (
    <div className="flex flex-col h-full">
      {/* Page Header */}
      <div className="mb-4">
        <h2 className="text-2xl font-bold text-gray-900">Kanban Board</h2>
        <p className="text-sm text-gray-600 mt-1">
          Visual workflow view of work items organized by status
        </p>
      </div>

      {/* Toolbar with Epic Filter */}
      <div className="mb-4 flex items-center gap-3">
        <Select
          value={epicFilter}
          onChange={handleEpicFilterChange}
          options={epicFilterOptions}
          aria-label="Filter by epic"
          className="w-64"
        />
        {epicFilter !== 'all' && (
          <button
            type="button"
            onClick={handleClearFilter}
            className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-md transition-colors"
            aria-label="Clear epic filter"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Drag-and-Drop Kanban Board */}
      <DragDropContext onDragEnd={handleDragEnd}>
        <div className="overflow-x-auto overflow-y-auto flex-1 border border-gray-200 rounded-lg bg-gray-50">
          <div className="flex gap-4 min-w-max h-full p-4">
            {STATUS_ORDER.map((status) => (
              <Droppable key={status} droppableId={status}>
                {(provided, snapshot) => (
                  <KanbanColumn
                    status={status}
                    workItems={workItemsByStatus[status] ?? []}
                    epics={epics}
                    onCardClick={handleCardClick}
                    isDraggingOver={snapshot.isDraggingOver}
                    droppableRef={provided.innerRef}
                    droppableProps={provided.droppableProps}
                    placeholder={provided.placeholder}
                    {...(filteredEpicTitle && { epicTitle: filteredEpicTitle })}
                    renderCard={(workItem, index) => {
                      const workItemEpic = workItem.epicId
                        ? epics?.find((e) => e.id === workItem.epicId)
                        : undefined;
                      return (
                        <Draggable
                          key={workItem.id}
                          draggableId={workItem.id}
                          index={index}
                          isDragDisabled={updateStatusMutation.isPending}
                        >
                          {(dragProvided, dragSnapshot) => (
                            <div
                              ref={dragProvided.innerRef}
                              {...dragProvided.draggableProps}
                              {...dragProvided.dragHandleProps}
                            >
                              <KanbanCard
                                workItem={workItem}
                                epic={workItemEpic}
                                onClick={() => handleCardClick(workItem.id)}
                                isDragging={dragSnapshot.isDragging}
                              />
                            </div>
                          )}
                        </Draggable>
                      );
                    }}
                  />
                )}
              </Droppable>
            ))}
          </div>
        </div>
      </DragDropContext>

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
