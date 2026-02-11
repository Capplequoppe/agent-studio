import { CheckCircle } from 'lucide-react';
import { EmptyState } from '../ui/EmptyState';

export interface EmptyWorkItemsStateProps {
  /**
   * Handler for create work item action
   */
  onCreateWorkItem: () => void;
  /**
   * Whether filtering is active
   */
  isFiltered?: boolean;
  /**
   * Handler to clear filters
   */
  onClearFilters?: () => void;
  /**
   * Filter summary text (e.g., "Status: Completed, Priority: High")
   */
  filterSummary?: string;
}

/**
 * EmptyWorkItemsState Component
 *
 * Empty state for work items list when no work items exist or match filters.
 * Provides contextual messaging based on filtering state.
 *
 * Features:
 * - Different messages for no items vs. no filtered results
 * - Filter summary display when filtered
 * - Contextual CTA
 */
export function EmptyWorkItemsState({
  onCreateWorkItem,
  isFiltered = false,
  onClearFilters,
  filterSummary,
}: EmptyWorkItemsStateProps) {
  if (isFiltered && onClearFilters) {
    // Filtered results empty state
    return (
      <EmptyState
        icon={CheckCircle}
        iconSize={48}
        iconColor="text-gray-400"
        title="No items match your filters"
        message={
          filterSummary ? (
            <div>
              <p className="mb-2">Active filters:</p>
              <p className="text-sm font-medium text-gray-900">
                {filterSummary}
              </p>
            </div>
          ) : (
            'Try adjusting your filters to see more work items.'
          )
        }
        action={{
          label: 'Clear Filters',
          onClick: onClearFilters,
        }}
        secondary={{
          label: 'Create Work Item',
          onClick: onCreateWorkItem,
        }}
      />
    );
  }

  // No work items at all
  return (
    <EmptyState
      icon={CheckCircle}
      iconSize={64}
      iconColor="text-green-400"
      title="No work items yet"
      message="Work items are the individual tasks that make up your plan. Create your first work item to start tracking progress."
      action={{
        label: 'Create Your First Task',
        onClick: onCreateWorkItem,
      }}
    />
  );
}
