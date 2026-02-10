import {
  DragDropContext,
  Draggable,
  type DropResult,
  Droppable,
} from '@hello-pangea/dnd';
import { useMemo, useState } from 'react';
import { useEpics, useReorderEpics } from '../../api/hooks/useEpics';
import { useWorkItems } from '../../api/hooks/useWorkItems';
import { WorkItemStatus } from '../../api/types';
import { SkeletonCard } from '../ui/SkeletonCard';
import { EpicCard } from './EpicCard';

export interface EpicListProps {
  planId: string;
  onCreateEpic?: () => void;
  onEditEpic?: (epicId: string) => void;
  onDeleteEpic?: (epicId: string) => void;
}

type StatusFilter = 'all' | 'draft' | 'active' | 'completed';

/**
 * Epic List Component
 *
 * Displays all epics for a plan with:
 * - Status filter dropdown (All, Draft, Active, Completed)
 * - Sort by order (ascending, default)
 * - Drag-and-drop reordering with optimistic updates
 * - Keyboard alternatives (Move Up/Down buttons)
 * - Screen reader announcements for reordering
 * - Loading skeleton during fetch
 * - Empty state when no epics
 * - Create Epic button
 *
 * Each epic card shows work item counts and progress calculated from work items.
 */
export function EpicList({
  planId,
  onCreateEpic,
  onEditEpic,
  onDeleteEpic,
}: EpicListProps) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [announcement, setAnnouncement] = useState('');

  // Fetch data
  const { data: epics = [], isLoading: epicsLoading } = useEpics(planId);
  const { data: workItems = [], isLoading: workItemsLoading } =
    useWorkItems(planId);

  // Reorder mutation
  const reorderMutation = useReorderEpics(planId);

  const isLoading = epicsLoading || workItemsLoading;
  const isDisabled = isLoading || reorderMutation.isPending;

  // Calculate work item counts and progress for each epic
  const epicsWithStats = useMemo(() => {
    return epics.map((epic) => {
      const epicWorkItems = workItems.filter((wi) => wi.epicId === epic.id);
      const completedCount = epicWorkItems.filter(
        (wi) => wi.status === WorkItemStatus.Completed,
      ).length;
      const progress =
        epicWorkItems.length > 0
          ? Math.round((completedCount / epicWorkItems.length) * 100)
          : 0;

      return {
        epic,
        workItemCount: epicWorkItems.length,
        completedWorkItemCount: completedCount,
        progress,
      };
    });
  }, [epics, workItems]);

  // Filter and sort epics
  const filteredEpics = useMemo(() => {
    // Determine status based on progress
    const getEpicStatus = (progress: number): StatusFilter => {
      if (progress === 0) return 'draft';
      if (progress === 100) return 'completed';
      return 'active';
    };

    const filtered =
      statusFilter === 'all'
        ? epicsWithStats
        : epicsWithStats.filter(
            ({ progress }) => getEpicStatus(progress) === statusFilter,
          );

    // Sort by order (ascending)
    return filtered.sort((a, b) => a.epic.order - b.epic.order);
  }, [epicsWithStats, statusFilter]);

  // Drag-and-drop handler
  const handleDragEnd = (result: DropResult) => {
    if (!result.destination) {
      return;
    }

    const sourceIndex = result.source.index;
    const destinationIndex = result.destination.index;

    if (sourceIndex === destinationIndex) {
      return;
    }

    // Reorder the filtered list
    const reordered = Array.from(filteredEpics);
    const [moved] = reordered.splice(sourceIndex, 1);

    if (!moved) {
      return;
    }

    reordered.splice(destinationIndex, 0, moved);

    // Extract epic IDs in new order
    const epicIds = reordered.map((item) => item.epic.id);

    // Call mutation
    reorderMutation.mutate(epicIds);

    // Screen reader announcement
    setAnnouncement(
      `${moved.epic.title} moved to position ${destinationIndex + 1} of ${filteredEpics.length}`,
    );
  };

  // Move up handler
  const handleMoveUp = (epicId: string) => {
    const currentIndex = filteredEpics.findIndex(
      (item) => item.epic.id === epicId,
    );
    if (currentIndex <= 0) {
      return;
    }

    // Swap with previous item
    const reordered = Array.from(filteredEpics);
    const [moved] = reordered.splice(currentIndex, 1);

    if (!moved) {
      return;
    }

    reordered.splice(currentIndex - 1, 0, moved);

    // Extract epic IDs in new order
    const epicIds = reordered.map((item) => item.epic.id);

    // Call mutation
    reorderMutation.mutate(epicIds);

    // Screen reader announcement
    setAnnouncement(
      `${moved.epic.title} moved up to position ${currentIndex} of ${filteredEpics.length}`,
    );
  };

  // Move down handler
  const handleMoveDown = (epicId: string) => {
    const currentIndex = filteredEpics.findIndex(
      (item) => item.epic.id === epicId,
    );
    if (currentIndex < 0 || currentIndex >= filteredEpics.length - 1) {
      return;
    }

    // Swap with next item
    const reordered = Array.from(filteredEpics);
    const [moved] = reordered.splice(currentIndex, 1);

    if (!moved) {
      return;
    }

    reordered.splice(currentIndex + 1, 0, moved);

    // Extract epic IDs in new order
    const epicIds = reordered.map((item) => item.epic.id);

    // Call mutation
    reorderMutation.mutate(epicIds);

    // Screen reader announcement
    setAnnouncement(
      `${moved.epic.title} moved down to position ${currentIndex + 2} of ${filteredEpics.length}`,
    );
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 3 }, (_, i) => (
          <SkeletonCard key={`skeleton-${i}`} />
        ))}
      </div>
    );
  }

  // Empty state
  if (epics.length === 0) {
    return (
      <div className="text-center py-12">
        <h3 className="text-lg font-medium text-gray-900">No epics yet</h3>
        <p className="mt-2 text-sm text-gray-500 mb-6">
          Get started by creating your first epic to organize work items.
        </p>
        {onCreateEpic && (
          <button
            type="button"
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
            onClick={onCreateEpic}
          >
            Create Epic
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Screen reader announcements */}
      <output aria-live="polite" aria-atomic="true" className="sr-only">
        {announcement}
      </output>

      {/* Header with filter and create button */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          {/* Status Filter */}
          <div className="flex items-center gap-2">
            <label
              htmlFor="status-filter"
              className="text-sm font-medium text-gray-700"
            >
              Filter:
            </label>
            <select
              id="status-filter"
              className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
              aria-label="Filter epics by status"
            >
              <option value="all">All</option>
              <option value="draft">Draft</option>
              <option value="active">Active</option>
              <option value="completed">Completed</option>
            </select>
          </div>

          {/* Epic count announcement (screen reader) */}
          <output aria-live="polite" className="sr-only">
            Showing {filteredEpics.length}{' '}
            {statusFilter === 'all' ? '' : statusFilter} epic
            {filteredEpics.length !== 1 ? 's' : ''}
          </output>

          {/* Visible count */}
          <span className="text-sm text-gray-600">
            {filteredEpics.length} epic{filteredEpics.length !== 1 ? 's' : ''}
          </span>
        </div>

        {/* Create Button */}
        {onCreateEpic && (
          <button
            type="button"
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
            onClick={onCreateEpic}
          >
            Create Epic
          </button>
        )}
      </div>

      {/* Epic List */}
      {filteredEpics.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-sm text-gray-500">
            No {statusFilter} epics found. Try changing the filter.
          </p>
        </div>
      ) : (
        <DragDropContext onDragEnd={handleDragEnd}>
          <Droppable droppableId="epics">
            {(provided) => (
              <ul
                ref={provided.innerRef}
                {...provided.droppableProps}
                aria-label="Epics"
                className="space-y-4"
              >
                {filteredEpics.map(
                  (
                    { epic, workItemCount, completedWorkItemCount, progress },
                    index,
                  ) => (
                    <Draggable
                      key={epic.id}
                      draggableId={epic.id}
                      index={index}
                      isDragDisabled={isDisabled}
                    >
                      {(provided, snapshot) => (
                        <li>
                          <EpicCard
                            ref={provided.innerRef}
                            {...provided.draggableProps}
                            epic={epic}
                            workItemCount={workItemCount}
                            completedWorkItemCount={completedWorkItemCount}
                            progress={progress}
                            dragHandleProps={provided.dragHandleProps}
                            isDragging={snapshot.isDragging}
                            onEdit={() => onEditEpic?.(epic.id)}
                            onDelete={() => onDeleteEpic?.(epic.id)}
                            onMoveUp={() => handleMoveUp(epic.id)}
                            onMoveDown={() => handleMoveDown(epic.id)}
                            isFirst={index === 0}
                            isLast={index === filteredEpics.length - 1}
                            isDisabled={isDisabled}
                          />
                        </li>
                      )}
                    </Draggable>
                  ),
                )}
                {provided.placeholder}
              </ul>
            )}
          </Droppable>
        </DragDropContext>
      )}
    </div>
  );
}
