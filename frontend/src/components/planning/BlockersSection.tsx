import { useMemo, useState } from 'react';
import {
  useDependencyGraph,
  useWorkItemBlockers,
} from '../../api/hooks/useDependencies';
import type { WorkItem } from '../../api/types';
import { StatusBadge } from './StatusBadge';

export interface BlockersSectionProps {
  planId: string;
  workItemId: string;
  onNavigateToWorkItem?: (workItemId: string) => void;
}

/**
 * BlockersSection Component
 *
 * Displays blocking work items for a given work item, with:
 * - Blocked/Unblocked status with emoji indicators
 * - List of direct blockers with status badges
 * - Expandable transitive blockers section with depth visualization
 * - Clickable blocker items for navigation
 * - Loading and empty states
 *
 * Follows DDD:
 * - Displays domain concept of incomplete dependencies (blockers)
 * - Uses dependency graph to determine blocker depth
 *
 * Follows Clean Architecture:
 * - Presentation component (UI layer)
 * - Delegates data fetching to React Query hooks
 * - Business logic (transitive blocker calculation) in utility function
 *
 * Follows Clean Code:
 * - Clear visual distinction between blocked/unblocked states
 * - Descriptive component names
 * - Single level of abstraction
 *
 * Follows SOLID:
 * - SRP: Component displays blockers, hooks fetch data
 * - OCP: Easy to add blocker visualizations without changing fetch logic
 * - DIP: Component depends on blocker data interface
 */
export function BlockersSection({
  planId,
  workItemId,
  onNavigateToWorkItem,
}: BlockersSectionProps) {
  const [showTransitive, setShowTransitive] = useState(false);

  // Fetch blockers and dependency graph
  const { data: blockers, isLoading: isLoadingBlockers } = useWorkItemBlockers(
    planId,
    workItemId,
  );
  const { data: dependencyGraph, isLoading: isLoadingGraph } =
    useDependencyGraph(planId);

  const isLoading = isLoadingBlockers || isLoadingGraph;

  // Calculate blocker depth using dependency graph
  const blockersWithDepth = useMemo(() => {
    if (!blockers || !dependencyGraph) return [];

    return blockers.map((blocker) => {
      const depth = calculateBlockerDepth(
        blocker.id,
        workItemId,
        dependencyGraph.edges,
      );
      return { ...blocker, depth };
    });
  }, [blockers, dependencyGraph, workItemId]);

  // Separate direct blockers (depth 0) from transitive blockers (depth > 0)
  const directBlockers = blockersWithDepth.filter((b) => b.depth === 0);
  const transitiveBlockers = blockersWithDepth.filter((b) => b.depth > 0);

  const isBlocked = directBlockers.length > 0;

  // Loading state
  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 bg-gray-200 rounded animate-pulse" />
          <div className="h-6 w-48 bg-gray-200 rounded animate-pulse" />
        </div>
        <div className="h-16 bg-gray-100 rounded animate-pulse" />
      </div>
    );
  }

  // Handle navigation
  const handleNavigateToWorkItem = (blockerWorkItemId: string) => {
    if (onNavigateToWorkItem) {
      onNavigateToWorkItem(blockerWorkItemId);
    }
  };

  return (
    <div className="space-y-4">
      {/* Section Title */}
      <div className="flex items-center gap-2">
        {isBlocked ? (
          <>
            <span className="text-2xl" aria-hidden="true">
              🚫
            </span>
            <h3 className="text-lg font-semibold text-red-600">
              Blocked by {directBlockers.length} item
              {directBlockers.length !== 1 ? 's' : ''}
            </h3>
          </>
        ) : (
          <>
            <span className="text-2xl" aria-hidden="true">
              ✅
            </span>
            <h3 className="text-lg font-semibold text-green-600">
              No blockers
            </h3>
          </>
        )}
      </div>

      {/* Blocked State */}
      {isBlocked ? (
        <div className="space-y-2">
          <p className="text-sm text-gray-600">
            Complete these work items to unblock this task:
          </p>

          {/* Direct Blockers */}
          {directBlockers.map((blocker) => (
            <BlockerItem
              key={blocker.id}
              blocker={blocker}
              depth={0}
              onClick={() => handleNavigateToWorkItem(blocker.id)}
            />
          ))}

          {/* Transitive Blockers Toggle */}
          {transitiveBlockers.length > 0 && (
            <button
              type="button"
              onClick={() => setShowTransitive(!showTransitive)}
              className="text-sm text-blue-600 hover:underline focus:outline-none focus:ring-2 focus:ring-blue-500 rounded px-1 py-0.5"
            >
              {showTransitive ? 'Hide' : 'View all blockers in chain'} (
              {transitiveBlockers.length} transitive)
            </button>
          )}

          {/* Transitive Blockers List */}
          {showTransitive &&
            transitiveBlockers.map((blocker) => (
              <BlockerItem
                key={blocker.id}
                blocker={blocker}
                depth={blocker.depth}
                onClick={() => handleNavigateToWorkItem(blocker.id)}
              />
            ))}
        </div>
      ) : (
        <p className="text-sm text-gray-600">
          This work item is ready to start.
        </p>
      )}
    </div>
  );
}

/**
 * BlockerItem Component
 *
 * Displays a single blocker work item with:
 * - Title (clickable)
 * - Status badge
 * - Depth indicator for transitive blockers
 * - Visual indentation based on depth
 */
interface BlockerItemProps {
  blocker: WorkItem & { depth: number };
  depth: number;
  onClick: () => void;
}

function BlockerItem({ blocker, depth, onClick }: BlockerItemProps) {
  return (
    <div
      className="flex items-center gap-3 p-3 bg-gray-50 rounded hover:bg-gray-100 transition-colors"
      style={{ marginLeft: `${depth * 20}px` }}
    >
      <button
        type="button"
        onClick={onClick}
        className="flex-1 text-left font-medium text-gray-900 hover:text-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500 rounded px-1 py-0.5"
      >
        {blocker.title}
      </button>
      <StatusBadge status={blocker.status} size="small" />
      {depth > 0 && (
        <span className="text-xs text-gray-500">(level {depth} blocker)</span>
      )}
    </div>
  );
}

/**
 * Calculate blocker depth using dependency graph
 *
 * Uses breadth-first search to find shortest path from workItem to blocker.
 * Depth 0 = direct blocker (workItem directly depends on blocker)
 * Depth 1+ = transitive blocker (workItem depends on blocker through intermediate work items)
 *
 * @param blockerId - ID of the blocker work item
 * @param workItemId - ID of the work item being blocked
 * @param edges - Dependency graph edges (fromId → toId)
 * @returns Depth of the blocker (0 for direct, 1+ for transitive)
 */
function calculateBlockerDepth(
  blockerId: string,
  workItemId: string,
  edges: Array<{ fromId: string; toId: string }>,
): number {
  // Build adjacency list (workItem -> dependencies)
  const dependencies = new Map<string, string[]>();
  for (const edge of edges) {
    if (!dependencies.has(edge.fromId)) {
      dependencies.set(edge.fromId, []);
    }
    dependencies.get(edge.fromId)?.push(edge.toId);
  }

  // BFS to find shortest path
  const queue: Array<{ id: string; depth: number }> = [
    { id: workItemId, depth: 0 },
  ];
  const visited = new Set<string>([workItemId]);

  while (queue.length > 0) {
    const current = queue.shift();
    if (!current) break;

    const deps = dependencies.get(current.id) ?? [];

    for (const depId of deps) {
      if (depId === blockerId) {
        return current.depth;
      }

      if (!visited.has(depId)) {
        visited.add(depId);
        queue.push({ id: depId, depth: current.depth + 1 });
      }
    }
  }

  // Should not happen (blocker should be in the dependency graph)
  return 0;
}
