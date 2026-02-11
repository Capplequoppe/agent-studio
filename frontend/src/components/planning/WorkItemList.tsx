import { useEffect, useMemo, useState } from 'react';
import { useDependencyGraph } from '../../api/hooks/useDependencies';
import { useEpics } from '../../api/hooks/useEpics';
import { useWorkItems } from '../../api/hooks/useWorkItems';
import type { WorkItemPriority, WorkItemStatus } from '../../api/types';
import { useFilterParams } from '../../hooks/useFilterParams';
import { Button } from '../ui/Button';
import { SkeletonList } from '../ui/SkeletonList';
import { WorkItemCard } from './WorkItemCard';
import { WorkItemDetail } from './WorkItemDetail';
import { WorkItemFilters } from './WorkItemFilters';
import { WorkItemRow } from './WorkItemRow';

export interface WorkItemListProps {
  planId: string;
  onCreateWorkItem?: () => void;
}

type ViewMode = 'table' | 'card';
type SortColumn =
  | 'title'
  | 'status'
  | 'priority'
  | 'epic'
  | 'criteria'
  | 'created';
type SortDirection = 'asc' | 'desc';

const ITEMS_PER_PAGE = 50;

/**
 * WorkItemList Component
 *
 * Displays work items with filtering, sorting, and pagination:
 * - Table view (desktop) with sortable columns
 * - Card view (mobile responsive)
 * - Filters by epic, status, and priority
 * - Pagination for 50+ items
 * - Loading skeleton during fetch
 * - Empty state when no items match filters
 *
 * Follows DDD and Clean Architecture:
 * - Uses domain types (WorkItem, Epic)
 * - Delegates data fetching to React Query hooks
 * - Pure presentation logic
 * - Single Responsibility: Display and filter work items
 *
 * Follows SOLID principles:
 * - SRP: Only handles list display and filtering
 * - OCP: Easy to add new filter types
 * - DIP: Depends on WorkItem interface, not concrete implementations
 */
export function WorkItemList({ planId, onCreateWorkItem }: WorkItemListProps) {
  const { data: workItems, isLoading: isLoadingWorkItems } =
    useWorkItems(planId);
  const { data: epics, isLoading: isLoadingEpics } = useEpics(planId);
  const { data: dependencyGraph, isLoading: isLoadingGraph } =
    useDependencyGraph(planId);

  // Use URL-based filters for persistence and shareable links
  const { filters, updateFilters, clearFilters } = useFilterParams();

  const [viewMode, setViewMode] = useState<ViewMode>('table');
  const [sortColumn, setSortColumn] = useState<SortColumn>('created');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedWorkItemId, setSelectedWorkItemId] = useState<string | null>(
    null,
  );

  // Extract filter values for easier access
  const selectedEpicId = filters.epicId ?? 'all';
  const selectedStatuses = filters.statuses;
  const selectedPriorities = filters.priorities;
  const showOnlyBlocked = filters.showOnlyBlocked;

  const isLoading = isLoadingWorkItems || isLoadingEpics || isLoadingGraph;

  // Filter work items
  const filteredWorkItems = useMemo(() => {
    if (!workItems) return [];

    let filtered = [...workItems];

    // Filter by epic
    if (selectedEpicId !== 'all') {
      filtered = filtered.filter((wi) => wi.epicId === selectedEpicId);
    }

    // Filter by status
    if (selectedStatuses.length > 0) {
      filtered = filtered.filter((wi) => selectedStatuses.includes(wi.status));
    }

    // Filter by priority
    if (selectedPriorities.length > 0) {
      filtered = filtered.filter((wi) =>
        selectedPriorities.includes(wi.priority),
      );
    }

    // Filter by blocked status
    if (showOnlyBlocked && dependencyGraph) {
      const blockedWorkItemIds = new Set(
        dependencyGraph.nodes
          .filter((node) => node.isBlocked)
          .map((node) => node.id),
      );
      filtered = filtered.filter((wi) => blockedWorkItemIds.has(wi.id));
    }

    return filtered;
  }, [
    workItems,
    selectedEpicId,
    selectedStatuses,
    selectedPriorities,
    showOnlyBlocked,
    dependencyGraph,
  ]);

  // Sort work items
  const sortedWorkItems = useMemo(() => {
    const sorted = [...filteredWorkItems];

    sorted.sort((a, b) => {
      let comparison = 0;

      switch (sortColumn) {
        case 'title':
          comparison = a.title.localeCompare(b.title);
          break;
        case 'status':
          comparison = a.status.localeCompare(b.status);
          break;
        case 'priority':
          comparison = a.priority.localeCompare(b.priority);
          break;
        case 'epic': {
          const epicA = epics?.find((e) => e.id === a.epicId);
          const epicB = epics?.find((e) => e.id === b.epicId);
          comparison = (epicA?.title ?? '').localeCompare(epicB?.title ?? '');
          break;
        }
        case 'criteria':
          comparison =
            a.acceptanceCriteria.length - b.acceptanceCriteria.length;
          break;
        case 'created':
          comparison = a.createdAt.getTime() - b.createdAt.getTime();
          break;
      }

      return sortDirection === 'asc' ? comparison : -comparison;
    });

    return sorted;
  }, [filteredWorkItems, sortColumn, sortDirection, epics]);

  // Paginate work items
  const totalPages = Math.ceil(sortedWorkItems.length / ITEMS_PER_PAGE);
  const paginatedWorkItems = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    const end = start + ITEMS_PER_PAGE;
    return sortedWorkItems.slice(start, end);
  }, [sortedWorkItems, currentPage]);

  // Handle sort column click
  const handleSort = (column: SortColumn) => {
    if (sortColumn === column) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortColumn(column);
      setSortDirection('asc');
    }
  };

  // Handle work item click
  const handleWorkItemClick = (workItemId: string) => {
    setSelectedWorkItemId(workItemId);
  };

  // Close modal
  const handleCloseModal = () => {
    setSelectedWorkItemId(null);
  };

  // Handle create work item
  const handleCreateWorkItem = () => {
    if (onCreateWorkItem) {
      onCreateWorkItem();
    }
  };

  // Get selected work item for modal
  const selectedWorkItem = useMemo(() => {
    if (!selectedWorkItemId) return null;
    return workItems?.find((wi) => wi.id === selectedWorkItemId) ?? null;
  }, [selectedWorkItemId, workItems]);

  // Get epic for selected work item
  const selectedWorkItemEpic = useMemo(() => {
    if (!selectedWorkItem?.epicId) return undefined;
    return epics?.find((e) => e.id === selectedWorkItem.epicId);
  }, [selectedWorkItem, epics]);

  // Reset to page 1 when filters change
  // biome-ignore lint/correctness/useExhaustiveDependencies: setCurrentPage is stable
  useEffect(() => {
    setCurrentPage(1);
  }, [filters]);

  // Loading state
  if (isLoading) {
    return (
      <div>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-2xl font-bold text-gray-900">Work Items</h2>
        </div>
        <SkeletonList count={5} />
      </div>
    );
  }

  const hasFilters =
    selectedEpicId !== 'all' ||
    selectedStatuses.length > 0 ||
    selectedPriorities.length > 0 ||
    showOnlyBlocked;

  // Empty state when no work items exist
  if (!workItems || workItems.length === 0) {
    return (
      <div>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-2xl font-bold text-gray-900">Work Items</h2>
          <Button onClick={handleCreateWorkItem}>Create Work Item</Button>
        </div>
        <div className="bg-white border border-gray-200 rounded-lg p-8 text-center">
          <svg
            className="mx-auto h-12 w-12 text-gray-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
            />
          </svg>
          <h3 className="mt-2 text-sm font-medium text-gray-900">
            No work items yet
          </h3>
          <p className="mt-1 text-sm text-gray-500">
            Get started by creating your first work item.
          </p>
          <div className="mt-6">
            <Button onClick={handleCreateWorkItem}>Create Work Item</Button>
          </div>
        </div>
      </div>
    );
  }

  // Empty state when filters return no results
  if (filteredWorkItems.length === 0 && hasFilters) {
    return (
      <div>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-2xl font-bold text-gray-900">Work Items</h2>
          <div className="flex gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setViewMode('table')}
            >
              <svg
                className="w-5 h-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <title>Table view</title>
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
                />
              </svg>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setViewMode('card')}
            >
              <svg
                className="w-5 h-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <title>Card view</title>
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"
                />
              </svg>
            </Button>
            <Button onClick={handleCreateWorkItem}>Create Work Item</Button>
          </div>
        </div>

        <WorkItemFilters
          epics={epics ?? []}
          selectedEpicId={selectedEpicId}
          selectedStatuses={selectedStatuses}
          selectedPriorities={selectedPriorities}
          showOnlyBlocked={showOnlyBlocked}
          onEpicChange={(epicId) =>
            updateFilters({
              ...filters,
              epicId: epicId === 'all' ? null : epicId,
            })
          }
          onStatusChange={(statuses) => updateFilters({ ...filters, statuses })}
          onPriorityChange={(priorities) =>
            updateFilters({ ...filters, priorities })
          }
          onShowOnlyBlockedChange={(showOnlyBlocked) =>
            updateFilters({ ...filters, showOnlyBlocked })
          }
        />

        <div className="bg-white border border-gray-200 rounded-lg p-8 text-center">
          <p className="text-sm text-gray-500">
            No work items match the selected filters.
          </p>
          <Button
            variant="ghost"
            size="sm"
            className="mt-4"
            onClick={clearFilters}
          >
            Clear Filters
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Work Items</h2>
          <p className="text-sm text-gray-600 mt-1">
            {filteredWorkItems.length} work item
            {filteredWorkItems.length !== 1 ? 's' : ''}
          </p>
        </div>
        <div className="flex gap-2">
          {/* View Toggle */}
          <div className="hidden md:flex gap-1 border border-gray-200 rounded-md p-1">
            <Button
              variant={viewMode === 'table' ? 'secondary' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('table')}
            >
              <svg
                className="w-5 h-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <title>Table view</title>
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
                />
              </svg>
            </Button>
            <Button
              variant={viewMode === 'card' ? 'secondary' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('card')}
            >
              <svg
                className="w-5 h-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <title>Card view</title>
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"
                />
              </svg>
            </Button>
          </div>
          <Button onClick={handleCreateWorkItem}>Create Work Item</Button>
        </div>
      </div>

      {/* Filters */}
      <WorkItemFilters
        epics={epics ?? []}
        selectedEpicId={selectedEpicId}
        selectedStatuses={selectedStatuses}
        selectedPriorities={selectedPriorities}
        showOnlyBlocked={showOnlyBlocked}
        onEpicChange={(epicId) =>
          updateFilters({
            ...filters,
            epicId: epicId === 'all' ? null : epicId,
          })
        }
        onStatusChange={(statuses) => updateFilters({ ...filters, statuses })}
        onPriorityChange={(priorities) =>
          updateFilters({ ...filters, priorities })
        }
        onShowOnlyBlockedChange={(showOnlyBlocked) =>
          updateFilters({ ...filters, showOnlyBlocked })
        }
      />

      {/* Desktop: Table/Card toggle based on view mode */}
      <div className="hidden md:block">
        {viewMode === 'table' ? (
          <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th
                    scope="col"
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                    onClick={() => handleSort('title')}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleSort('title');
                      }
                    }}
                  >
                    <div className="flex items-center gap-1">
                      Title
                      {sortColumn === 'title' && (
                        <span>{sortDirection === 'asc' ? '↑' : '↓'}</span>
                      )}
                    </div>
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                    onClick={() => handleSort('status')}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleSort('status');
                      }
                    }}
                  >
                    <div className="flex items-center gap-1">
                      Status
                      {sortColumn === 'status' && (
                        <span>{sortDirection === 'asc' ? '↑' : '↓'}</span>
                      )}
                    </div>
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                    onClick={() => handleSort('priority')}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleSort('priority');
                      }
                    }}
                  >
                    <div className="flex items-center gap-1">
                      Priority
                      {sortColumn === 'priority' && (
                        <span>{sortDirection === 'asc' ? '↑' : '↓'}</span>
                      )}
                    </div>
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                    onClick={() => handleSort('epic')}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleSort('epic');
                      }
                    }}
                  >
                    <div className="flex items-center gap-1">
                      Epic
                      {sortColumn === 'epic' && (
                        <span>{sortDirection === 'asc' ? '↑' : '↓'}</span>
                      )}
                    </div>
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                    onClick={() => handleSort('criteria')}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleSort('criteria');
                      }
                    }}
                  >
                    <div className="flex items-center gap-1">
                      Criteria
                      {sortColumn === 'criteria' && (
                        <span>{sortDirection === 'asc' ? '↑' : '↓'}</span>
                      )}
                    </div>
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                    onClick={() => handleSort('created')}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleSort('created');
                      }
                    }}
                  >
                    <div className="flex items-center gap-1">
                      Created
                      {sortColumn === 'created' && (
                        <span>{sortDirection === 'asc' ? '↑' : '↓'}</span>
                      )}
                    </div>
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {paginatedWorkItems.map((workItem) => {
                  const epic = epics?.find((e) => e.id === workItem.epicId);
                  return (
                    <WorkItemRow
                      key={workItem.id}
                      workItem={workItem}
                      {...(epic ? { epic } : {})}
                      onClick={() => handleWorkItemClick(workItem.id)}
                    />
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {paginatedWorkItems.map((workItem) => {
              const epic = epics?.find((e) => e.id === workItem.epicId);
              return (
                <WorkItemCard
                  key={workItem.id}
                  workItem={workItem}
                  {...(epic ? { epic } : {})}
                  onClick={() => handleWorkItemClick(workItem.id)}
                  planId={planId}
                />
              );
            })}
          </div>
        )}
      </div>

      {/* Mobile: Always show card view */}
      <div className="md:hidden grid grid-cols-1 gap-4">
        {paginatedWorkItems.map((workItem) => {
          const epic = epics?.find((e) => e.id === workItem.epicId);
          return (
            <WorkItemCard
              key={workItem.id}
              workItem={workItem}
              {...(epic ? { epic } : {})}
              onClick={() => handleWorkItemClick(workItem.id)}
              planId={planId}
            />
          );
        })}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-6 flex items-center justify-between">
          <div className="text-sm text-gray-600">
            Page {currentPage} of {totalPages}
          </div>
          <div className="flex gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
            >
              Previous
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={currentPage === totalPages}
              onClick={() =>
                setCurrentPage((prev) => Math.min(totalPages, prev + 1))
              }
            >
              Next
            </Button>
          </div>
        </div>
      )}

      {/* Work Item Detail Modal */}
      <WorkItemDetail
        workItem={selectedWorkItem}
        {...(selectedWorkItemEpic ? { epic: selectedWorkItemEpic } : {})}
        isOpen={!!selectedWorkItemId}
        onClose={handleCloseModal}
        planId={planId}
        availableEpics={epics ?? []}
        onNavigateToWorkItem={handleWorkItemClick}
      />
    </div>
  );
}
