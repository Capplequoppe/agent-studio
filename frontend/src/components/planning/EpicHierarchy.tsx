/**
 * Epic Hierarchy Component
 *
 * Displays epics as hierarchical tree structure with:
 * - Expand/collapse controls
 * - Keyboard navigation (WAI-ARIA tree pattern)
 * - Drag-and-drop to change parent
 * - Visual connection lines
 * - Max depth limit (3 levels)
 * - Screen reader announcements
 *
 * WAI-ARIA Tree Pattern:
 * - role="tree" on container
 * - role="treeitem" on each node
 * - aria-expanded for parent nodes
 * - aria-level for depth
 * - aria-setsize and aria-posinset for context
 * - Keyboard: Arrow keys, Home, End, Enter/Space
 */

import {
  DragDropContext,
  Draggable,
  type DropResult,
  Droppable,
} from '@hello-pangea/dnd';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useEpics, useUpdateEpic } from '../../api/hooks/useEpics';
import { useWorkItems } from '../../api/hooks/useWorkItems';
import { type UpdateEpicInput, WorkItemStatus } from '../../api/types';
import {
  type EpicNode,
  buildEpicTree,
  hasCircularReference,
} from '../../utils/tree';
import { SkeletonCard } from '../ui/SkeletonCard';

const MAX_DEPTH = 3;
const STORAGE_KEY = 'epic-tree-expanded';

export interface EpicHierarchyProps {
  planId: string;
  onEditEpic?: (epicId: string) => void;
  onDeleteEpic?: (epicId: string) => void;
}

interface EpicTreeNodeProps {
  node: EpicNode;
  expanded: Set<string>;
  onToggle: (epicId: string) => void;
  onEdit?: (epicId: string) => void;
  onDelete?: (epicId: string) => void;
  workItemCounts: Map<string, { total: number; completed: number }>;
  focusedId: string | null;
  onFocus: (epicId: string) => void;
  onKeyDown: (e: React.KeyboardEvent, node: EpicNode) => void;
  isDisabled: boolean;
}

/**
 * Epic Tree Node (recursive sub-component)
 */
function EpicTreeNode({
  node,
  expanded,
  onToggle,
  onEdit,
  onDelete,
  workItemCounts,
  focusedId,
  onFocus,
  onKeyDown,
  isDisabled,
}: EpicTreeNodeProps) {
  const hasChildren = node.children.length > 0;
  const isExpanded = expanded.has(node.epic.id);
  const isFocused = focusedId === node.epic.id;
  const counts = workItemCounts.get(node.epic.id) || {
    total: 0,
    completed: 0,
  };
  const progress =
    counts.total > 0 ? Math.round((counts.completed / counts.total) * 100) : 0;

  const handleToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (hasChildren) {
      onToggle(node.epic.id);
    }
  };

  const handleFocus = () => {
    onFocus(node.epic.id);
  };

  return (
    <Droppable droppableId={`drop-zone-${node.epic.id}`} type="EPIC">
      {(droppableProvided, droppableSnapshot) => (
        <li
          ref={droppableProvided.innerRef}
          {...droppableProvided.droppableProps}
          role="treeitem"
          aria-expanded={hasChildren ? isExpanded : undefined}
          aria-level={node.depth + 1}
          aria-setsize={node.parent ? node.parent.children.length : undefined}
          aria-posinset={node.indexInParent + 1}
          tabIndex={isFocused ? 0 : -1}
          className="focus:outline-none"
          onFocus={handleFocus}
          onKeyDown={(e) => onKeyDown(e, node)}
          data-epic-id={node.epic.id}
        >
          <Draggable
            draggableId={node.epic.id}
            index={node.indexInParent}
            isDragDisabled={isDisabled}
          >
            {(provided, snapshot) => (
              <div
                ref={provided.innerRef}
                {...provided.draggableProps}
                className={`flex items-start gap-2 py-2 px-3 rounded-lg transition-colors ${
                  snapshot.isDragging
                    ? 'bg-blue-50 shadow-lg'
                    : droppableSnapshot.isDraggingOver
                      ? 'bg-green-50'
                      : 'hover:bg-gray-50'
                } ${isFocused ? 'ring-2 ring-blue-500' : ''}`}
                style={{
                  marginLeft: `${node.depth * 24}px`,
                  ...provided.draggableProps.style,
                }}
              >
                {/* Expand/Collapse Button */}
                {hasChildren ? (
                  <button
                    type="button"
                    aria-label={isExpanded ? 'Collapse' : 'Expand'}
                    onClick={handleToggle}
                    className="p-1 hover:bg-gray-200 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                    tabIndex={-1}
                  >
                    {isExpanded ? (
                      <ChevronDown
                        className="w-4 h-4 text-gray-600"
                        aria-hidden="true"
                      />
                    ) : (
                      <ChevronRight
                        className="w-4 h-4 text-gray-600"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                ) : (
                  <div className="w-6" aria-hidden="true" />
                )}

                {/* Drag Handle */}
                {!isDisabled && (
                  <button
                    type="button"
                    {...provided.dragHandleProps}
                    className="p-1 cursor-grab active:cursor-grabbing hover:bg-gray-200 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                    aria-label="Drag to change parent"
                    tabIndex={-1}
                  >
                    <svg
                      className="w-4 h-4 text-gray-400"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <title>Drag handle</title>
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M4 8h16M4 16h16"
                      />
                    </svg>
                  </button>
                )}

                {/* Epic Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-lg font-semibold text-gray-900 truncate">
                      {node.epic.title}
                    </span>
                    {node.depth >= MAX_DEPTH && (
                      <span
                        className="text-xs bg-yellow-100 text-yellow-800 px-2 py-1 rounded"
                        role="alert"
                      >
                        Max depth
                      </span>
                    )}
                  </div>
                  {node.epic.description && (
                    <p className="text-sm text-gray-600 truncate">
                      {node.epic.description}
                    </p>
                  )}
                  <div className="flex items-center gap-4 mt-1 text-xs text-gray-500">
                    <span>Depth: {node.depth + 1}</span>
                    <span>
                      {counts.completed}/{counts.total} tasks
                    </span>
                    <span>{progress}% complete</span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1">
                  {onEdit && (
                    <button
                      type="button"
                      className="p-2 hover:bg-gray-200 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                      onClick={(e) => {
                        e.stopPropagation();
                        onEdit(node.epic.id);
                      }}
                      aria-label={`Edit ${node.epic.title}`}
                      tabIndex={-1}
                    >
                      <svg
                        className="w-4 h-4 text-gray-600"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <title>Edit</title>
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                        />
                      </svg>
                    </button>
                  )}
                  {onDelete && (
                    <button
                      type="button"
                      className="p-2 hover:bg-red-100 rounded focus:outline-none focus:ring-2 focus:ring-red-500"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDelete(node.epic.id);
                      }}
                      aria-label={`Delete ${node.epic.title}`}
                      tabIndex={-1}
                    >
                      <svg
                        className="w-4 h-4 text-red-600"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <title>Delete</title>
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                        />
                      </svg>
                    </button>
                  )}
                </div>
              </div>
            )}
          </Draggable>
          {droppableProvided.placeholder}

          {/* Children */}
          {hasChildren && isExpanded && (
            // biome-ignore lint/a11y/useSemanticElements: role="group" is required for WAI-ARIA tree pattern
            <ul role="group" className="border-l-2 border-gray-200 ml-3 mt-1">
              {node.children.map((child) => {
                const childProps = {
                  node: child,
                  expanded,
                  onToggle,
                  workItemCounts,
                  focusedId,
                  onFocus,
                  onKeyDown,
                  isDisabled,
                  ...(onEdit && { onEdit }),
                  ...(onDelete && { onDelete }),
                };
                return <EpicTreeNode key={child.epic.id} {...childProps} />;
              })}
            </ul>
          )}
        </li>
      )}
    </Droppable>
  );
}

/**
 * Epic Hierarchy Component
 */
export function EpicHierarchy({
  planId,
  onEditEpic,
  onDeleteEpic,
}: EpicHierarchyProps) {
  const [announcement, setAnnouncement] = useState('');
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const treeRef = useRef<HTMLUListElement>(null);

  // Load expansion state from localStorage
  const [expanded, setExpanded] = useState<Set<string>>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return new Set(Array.isArray(parsed) ? parsed : []);
      }
    } catch {
      // Ignore parsing errors
    }
    return new Set();
  });

  // Persist expansion state to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...expanded]));
    } catch {
      // Ignore storage errors
    }
  }, [expanded]);

  // Fetch data
  const { data: epics = [], isLoading: epicsLoading } = useEpics(planId);
  const { data: workItems = [], isLoading: workItemsLoading } =
    useWorkItems(planId);

  const isLoading = epicsLoading || workItemsLoading;

  // Build tree
  const tree = useMemo(() => buildEpicTree(epics), [epics]);

  // Calculate work item counts
  const workItemCounts = useMemo(() => {
    const counts = new Map<string, { total: number; completed: number }>();
    for (const epic of epics) {
      const epicWorkItems = workItems.filter((wi) => wi.epicId === epic.id);
      const completed = epicWorkItems.filter(
        (wi) => wi.status === WorkItemStatus.Completed,
      ).length;
      counts.set(epic.id, { total: epicWorkItems.length, completed });
    }
    return counts;
  }, [epics, workItems]);

  // Update epic parent mutation
  const updateMutation = useUpdateEpic(planId);

  const isDisabled = isLoading || updateMutation.isPending;

  // Toggle expand/collapse
  const handleToggle = (epicId: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(epicId)) {
        next.delete(epicId);
        setAnnouncement(
          `Collapsed ${epics.find((e) => e.id === epicId)?.title}`,
        );
      } else {
        next.add(epicId);
        setAnnouncement(
          `Expanded ${epics.find((e) => e.id === epicId)?.title}`,
        );
      }
      return next;
    });
  };

  // Expand all
  const handleExpandAll = () => {
    const allParentIds = epics
      .filter((epic) => epics.some((e) => e.parentEpicId === epic.id))
      .map((epic) => epic.id);
    setExpanded(new Set(allParentIds));
    setAnnouncement(`Expanded all ${allParentIds.length} parent epics`);
  };

  // Collapse all
  const handleCollapseAll = () => {
    setExpanded(new Set());
    setAnnouncement('Collapsed all epics');
  };

  // Drag-and-drop handler
  const handleDragEnd = (result: DropResult) => {
    if (!result.destination) {
      return;
    }

    const draggedId = result.draggableId;
    const destinationId = result.destination.droppableId;

    // Find dragged epic
    const draggedEpic = epics.find((e) => e.id === draggedId);
    if (!draggedEpic) {
      return;
    }

    // Extract epic ID from drop-zone ID (format: "drop-zone-{epicId}" or "epic-tree")
    let targetParentId: string | null = null;
    if (destinationId === 'epic-tree') {
      targetParentId = null; // Dropped on root
    } else if (destinationId.startsWith('drop-zone-')) {
      targetParentId = destinationId.replace('drop-zone-', '');
    } else {
      return; // Unknown droppable
    }

    // Check if dropped on self
    if (targetParentId === draggedId) {
      return; // Can't be own parent
    }

    // Check if parent changed
    const currentParentId = draggedEpic.parentEpicId || null;
    if (currentParentId === targetParentId) {
      return; // No change
    }

    // Validate: prevent circular reference
    if (
      targetParentId &&
      hasCircularReference(draggedId, targetParentId, epics)
    ) {
      setAnnouncement('Cannot move epic: would create circular reference');
      return;
    }

    // Validate: prevent exceeding max depth
    if (targetParentId) {
      const targetNode = findNode(tree, targetParentId);
      if (targetNode && targetNode.depth >= MAX_DEPTH - 1) {
        setAnnouncement(`Cannot move epic: max depth is ${MAX_DEPTH} levels`);
        return;
      }
    }

    // Update parent
    // Build update object conditionally to satisfy exactOptionalPropertyTypes
    const updateData: UpdateEpicInput = targetParentId
      ? { parentEpicId: targetParentId }
      : ({ parentEpicId: undefined } as unknown as UpdateEpicInput);

    updateMutation.mutate(
      { epicId: draggedId, data: updateData },
      {
        onSuccess: () => {
          const parentName = targetParentId
            ? epics.find((e) => e.id === targetParentId)?.title
            : 'root';
          setAnnouncement(`Moved ${draggedEpic.title} to ${parentName}`);
        },
        onError: () => {
          setAnnouncement('Failed to move epic');
        },
      },
    );
  };

  // Keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent, node: EpicNode) => {
    const hasChildren = node.children.length > 0;
    const isExpanded = expanded.has(node.epic.id);

    switch (e.key) {
      case 'ArrowRight':
        e.preventDefault();
        if (hasChildren && !isExpanded) {
          handleToggle(node.epic.id);
        } else if (hasChildren && isExpanded && node.children[0]) {
          setFocusedId(node.children[0].epic.id);
        }
        break;

      case 'ArrowLeft':
        e.preventDefault();
        if (hasChildren && isExpanded) {
          handleToggle(node.epic.id);
        } else if (node.parent) {
          setFocusedId(node.parent.epic.id);
        }
        break;

      case 'ArrowDown':
        e.preventDefault();
        focusNextNode(node);
        break;

      case 'ArrowUp':
        e.preventDefault();
        focusPreviousNode(node);
        break;

      case 'Home':
        e.preventDefault();
        if (tree[0]) {
          setFocusedId(tree[0].epic.id);
        }
        break;

      case 'End':
        e.preventDefault();
        focusLastNode();
        break;

      case 'Enter':
      case ' ':
        e.preventDefault();
        if (hasChildren) {
          handleToggle(node.epic.id);
        }
        break;

      default:
        break;
    }
  };

  // Focus management helpers
  const focusNextNode = (current: EpicNode) => {
    const allNodes = flattenTreeNodes(tree);
    const currentIndex = allNodes.findIndex(
      (n) => n.epic.id === current.epic.id,
    );
    if (currentIndex >= 0 && currentIndex < allNodes.length - 1) {
      const next = allNodes[currentIndex + 1];
      if (next) {
        setFocusedId(next.epic.id);
      }
    }
  };

  const focusPreviousNode = (current: EpicNode) => {
    const allNodes = flattenTreeNodes(tree);
    const currentIndex = allNodes.findIndex(
      (n) => n.epic.id === current.epic.id,
    );
    if (currentIndex > 0) {
      const prev = allNodes[currentIndex - 1];
      if (prev) {
        setFocusedId(prev.epic.id);
      }
    }
  };

  const focusLastNode = () => {
    const allNodes = flattenTreeNodes(tree);
    const last = allNodes[allNodes.length - 1];
    if (last) {
      setFocusedId(last.epic.id);
    }
  };

  // Initialize focus on first node
  useEffect(() => {
    if (!focusedId && tree[0]) {
      setFocusedId(tree[0].epic.id);
    }
  }, [focusedId, tree]);

  // Focus element when focusedId changes
  useEffect(() => {
    if (focusedId && treeRef.current) {
      const element = treeRef.current.querySelector<HTMLElement>(
        `[data-epic-id="${focusedId}"]`,
      );
      if (element) {
        element.focus();
      }
    }
  }, [focusedId]);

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
        <p className="mt-2 text-sm text-gray-500">
          Create epics to see them organized in a hierarchy.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Screen reader announcements */}
      <output aria-live="polite" aria-atomic="true" className="sr-only">
        {announcement}
      </output>

      {/* Controls */}
      <div className="flex items-center justify-between">
        <div className="text-sm text-gray-600">
          {epics.length} epic{epics.length !== 1 ? 's' : ''} ({tree.length}{' '}
          root)
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            className="px-3 py-1 text-sm border border-gray-300 rounded hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
            onClick={handleExpandAll}
            disabled={isDisabled}
          >
            Expand All
          </button>
          <button
            type="button"
            className="px-3 py-1 text-sm border border-gray-300 rounded hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
            onClick={handleCollapseAll}
            disabled={isDisabled}
          >
            Collapse All
          </button>
        </div>
      </div>

      {/* Tree with DragDropContext */}
      <DragDropContext onDragEnd={handleDragEnd}>
        <Droppable droppableId="epic-tree" type="EPIC">
          {(provided) => {
            // Compose refs: set both the DnD ref and our focus management ref
            const composedRef = (el: HTMLUListElement | null) => {
              // Set DnD ref
              provided.innerRef(el);
              // Set our tree ref for focus management (use type assertion for mutable ref)
              (
                treeRef as React.MutableRefObject<HTMLUListElement | null>
              ).current = el;
            };

            return (
              <ul
                {...provided.droppableProps}
                ref={composedRef}
                role="tree"
                aria-label="Epic hierarchy"
                className="space-y-1"
              >
                {tree.map((node) => {
                  const nodeProps = {
                    node,
                    expanded,
                    onToggle: handleToggle,
                    workItemCounts,
                    focusedId,
                    onFocus: setFocusedId,
                    onKeyDown: handleKeyDown,
                    isDisabled,
                    ...(onEditEpic && { onEdit: onEditEpic }),
                    ...(onDeleteEpic && { onDelete: onDeleteEpic }),
                  };
                  return <EpicTreeNode key={node.epic.id} {...nodeProps} />;
                })}
                {provided.placeholder}
              </ul>
            );
          }}
        </Droppable>
      </DragDropContext>
    </div>
  );
}

// Helper functions

function findNode(nodes: EpicNode[], epicId: string): EpicNode | null {
  for (const node of nodes) {
    if (node.epic.id === epicId) {
      return node;
    }
    const found = findNode(node.children, epicId);
    if (found) {
      return found;
    }
  }
  return null;
}

function flattenTreeNodes(nodes: EpicNode[]): EpicNode[] {
  const result: EpicNode[] = [];
  for (const node of nodes) {
    result.push(node);
    result.push(...flattenTreeNodes(node.children));
  }
  return result;
}
