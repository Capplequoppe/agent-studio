import { ChevronDown, ChevronRight, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { Epic, WorkItem } from '../../api/types';
import { WorkItemPriority, WorkItemStatus } from '../../api/types';
import type { TableColumn } from '../../hooks/useSortableTable';
import { useSortableTable } from '../../hooks/useSortableTable';
import { PriorityBadge } from './PriorityBadge';
import { StatusBadge } from './StatusBadge';

export interface DependencyGraphNode {
  workItem: WorkItem;
  dependencies: WorkItem[]; // Work items this depends on
  blockers: WorkItem[]; // Incomplete dependencies blocking this work item
}

export interface DependencyTableViewProps {
  nodes: DependencyGraphNode[];
  epics: Epic[];
  onWorkItemClick: (workItemId: string) => void;
  onAddDependency: () => void;
  onRemoveDependency: (fromId: string, toId: string) => void;
  isLoading?: boolean;
}

/**
 * Status sort order
 */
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
 * Priority sort order (critical first)
 */
const PRIORITY_ORDER: WorkItemPriority[] = [
  WorkItemPriority.Critical,
  WorkItemPriority.High,
  WorkItemPriority.Medium,
  WorkItemPriority.Low,
];

/**
 * DependencyTableView Component
 *
 * Displays work items with their dependency information in a sortable table.
 *
 * Features:
 * - Sortable by all columns
 * - Expandable dependencies list
 * - Highlighted blocked items
 * - Clickable rows to open work item detail
 * - Empty state
 * - Loading skeleton
 * - Mobile horizontal scrolling
 * - Sticky header
 *
 * Follows DDD:
 * - Displays domain entities (WorkItem, Epic)
 * - Uses domain value objects (Status, Priority)
 *
 * Follows Clean Architecture:
 * - Pure presentation component
 * - No business logic
 * - Delegates actions via callbacks
 *
 * Follows SOLID:
 * - SRP: Only renders dependency table
 * - OCP: Easy to add columns via column config
 * - DIP: Depends on domain models interface
 */
export function DependencyTableView({
  nodes,
  epics,
  onWorkItemClick,
  onAddDependency,
  onRemoveDependency,
  isLoading = false,
}: DependencyTableViewProps) {
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());

  /**
   * Toggle expanded state for a row
   */
  const toggleRow = (workItemId: string) => {
    setExpandedRows((prev) => {
      const next = new Set(prev);
      if (next.has(workItemId)) {
        next.delete(workItemId);
      } else {
        next.add(workItemId);
      }
      return next;
    });
  };

  /**
   * Get epic title by ID
   */
  const getEpicTitle = (epicId: string | undefined): string => {
    if (!epicId) return '—';
    const epic = epics.find((e) => e.id === epicId);
    return epic?.title ?? '—';
  };

  /**
   * Table column definitions
   */
  const columns: TableColumn<DependencyGraphNode>[] = [
    {
      key: 'title',
      header: 'Work Item',
      sortable: true,
      render: (node) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onWorkItemClick(node.workItem.id);
          }}
          className="text-blue-600 hover:text-blue-800 hover:underline text-left font-medium"
        >
          {node.workItem.title}
        </button>
      ),
      sortFn: (a, b) =>
        a.workItem.title.localeCompare(b.workItem.title, 'en', {
          sensitivity: 'base',
        }),
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      render: (node) => <StatusBadge status={node.workItem.status} />,
      sortFn: (a, b) =>
        STATUS_ORDER.indexOf(a.workItem.status) -
        STATUS_ORDER.indexOf(b.workItem.status),
    },
    {
      key: 'priority',
      header: 'Priority',
      sortable: true,
      render: (node) => <PriorityBadge priority={node.workItem.priority} />,
      sortFn: (a, b) =>
        PRIORITY_ORDER.indexOf(a.workItem.priority) -
        PRIORITY_ORDER.indexOf(b.workItem.priority),
    },
    {
      key: 'epic',
      header: 'Epic',
      sortable: true,
      render: (node) => (
        <span className="text-gray-900">
          {getEpicTitle(node.workItem.epicId)}
        </span>
      ),
      sortFn: (a, b) => {
        const aTitle = getEpicTitle(a.workItem.epicId);
        const bTitle = getEpicTitle(b.workItem.epicId);
        return aTitle.localeCompare(bTitle, 'en', { sensitivity: 'base' });
      },
    },
    {
      key: 'dependsOn',
      header: 'Depends On',
      sortable: true,
      render: (node) => {
        const count = node.dependencies.length;
        const isExpanded = expandedRows.has(node.workItem.id);

        if (count === 0) {
          return <span className="text-gray-500">—</span>;
        }

        return (
          <div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                toggleRow(node.workItem.id);
              }}
              className="flex items-center gap-1 text-blue-600 hover:text-blue-800 hover:underline"
            >
              {isExpanded ? (
                <ChevronDown className="w-4 h-4" />
              ) : (
                <ChevronRight className="w-4 h-4" />
              )}
              {count} {count === 1 ? 'dependency' : 'dependencies'}
            </button>
            {isExpanded && (
              <ul className="mt-2 ml-5 space-y-1">
                {node.dependencies.map((dep) => (
                  <li key={dep.id} className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onWorkItemClick(dep.id);
                      }}
                      className="text-blue-600 hover:text-blue-800 hover:underline text-sm"
                    >
                      {dep.title}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemoveDependency(node.workItem.id, dep.id);
                      }}
                      className="text-red-600 hover:text-red-800 p-1 rounded hover:bg-red-50 transition-colors"
                      aria-label={`Remove dependency on ${dep.title}`}
                      title="Remove dependency"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      },
      sortFn: (a, b) => a.dependencies.length - b.dependencies.length,
    },
    {
      key: 'blockedBy',
      header: 'Blocked By',
      sortable: true,
      render: (node) => {
        const blockerCount = node.blockers.length;

        if (blockerCount === 0) {
          return <span className="text-gray-500">—</span>;
        }

        return (
          <span className="text-red-600 font-semibold">
            {blockerCount} {blockerCount === 1 ? 'blocker' : 'blockers'}
          </span>
        );
      },
      sortFn: (a, b) => b.blockers.length - a.blockers.length, // Blocked items first
    },
  ];

  const { sortedData, sortConfig, handleSort } = useSortableTable(
    nodes,
    columns,
  );

  // Empty state
  if (!isLoading && nodes.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600 mb-4">
          No work items yet. Create your first task!
        </p>
        <button
          type="button"
          onClick={onAddDependency}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
        >
          Add Dependency
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold text-gray-900">
          Dependencies ({nodes.length} work items)
        </h3>
        <button
          type="button"
          onClick={onAddDependency}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
        >
          Add Dependency
        </button>
      </div>

      {/* Table container with horizontal scroll on mobile */}
      <div className="overflow-x-auto -mx-4 sm:mx-0">
        <div className="inline-block min-w-full align-middle">
          <div className="overflow-hidden shadow ring-1 ring-black ring-opacity-5 sm:rounded-lg">
            <table className="min-w-full divide-y divide-gray-300">
              {/* Sticky header */}
              <thead className="bg-gray-50 sticky top-0 z-10">
                <tr>
                  {columns.map((col) => (
                    <th
                      key={col.key}
                      scope="col"
                      className={`px-3 py-3.5 text-left text-sm font-semibold text-gray-900 ${
                        col.sortable
                          ? 'cursor-pointer select-none hover:bg-gray-100'
                          : ''
                      }`}
                      onClick={() => col.sortable && handleSort(col.key)}
                      onKeyDown={(e) => {
                        if (
                          col.sortable &&
                          (e.key === 'Enter' || e.key === ' ')
                        ) {
                          e.preventDefault();
                          handleSort(col.key);
                        }
                      }}
                      {...(col.sortable && { tabIndex: 0, role: 'button' })}
                    >
                      <div className="flex items-center gap-2">
                        {col.header}
                        {col.sortable && sortConfig.key === col.key && (
                          <span
                            className="text-blue-600"
                            aria-label={`Sorted ${sortConfig.direction === 'asc' ? 'ascending' : 'descending'}`}
                          >
                            {sortConfig.direction === 'asc' ? '↑' : '↓'}
                          </span>
                        )}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>

              {/* Table body */}
              <tbody className="divide-y divide-gray-200 bg-white">
                {isLoading ? (
                  // Loading skeleton
                  <>
                    {Array.from({ length: 5 }).map((_, i) => (
                      <tr key={i}>
                        {columns.map((col) => (
                          <td key={col.key} className="px-3 py-4">
                            <div className="h-5 bg-gray-200 rounded animate-pulse" />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </>
                ) : (
                  sortedData.map((node) => (
                    <tr
                      key={node.workItem.id}
                      onClick={() => onWorkItemClick(node.workItem.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onWorkItemClick(node.workItem.id);
                        }
                      }}
                      tabIndex={0}
                      className="hover:bg-gray-50 cursor-pointer transition-colors"
                    >
                      {columns.map((col) => (
                        <td
                          key={col.key}
                          className="whitespace-nowrap px-3 py-4 text-sm text-gray-500"
                        >
                          {col.render(node)}
                        </td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
