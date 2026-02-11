import { Target } from 'lucide-react';
import { EmptyState } from '../ui/EmptyState';

export interface EmptyEpicsStateProps {
  /**
   * Handler for create epic action
   */
  onCreateEpic: () => void;
  /**
   * Whether filtering is active (shows different message)
   */
  isFiltered?: boolean;
  /**
   * Active filter name (e.g., "Draft", "Active")
   */
  filterName?: string;
  /**
   * Handler to clear filters
   */
  onClearFilters?: () => void;
}

/**
 * EmptyEpicsState Component
 *
 * Empty state for epics list when no epics exist or match filters.
 * Provides contextual messaging based on whether filters are active.
 *
 * Features:
 * - Different messages for no epics vs. no filtered results
 * - Contextual CTA (Create Epic or Clear Filters)
 * - Friendly, helpful messaging
 */
export function EmptyEpicsState({
  onCreateEpic,
  isFiltered = false,
  filterName,
  onClearFilters,
}: EmptyEpicsStateProps) {
  if (isFiltered && onClearFilters) {
    // Filtered results empty state
    return (
      <EmptyState
        icon={Target}
        iconSize={48}
        iconColor="text-gray-400"
        title={`No ${filterName} epics found`}
        message="Try changing the filter to see more epics."
        action={{
          label: 'Clear Filters',
          onClick: onClearFilters,
        }}
        secondary={{
          label: 'Create Epic',
          onClick: onCreateEpic,
        }}
      />
    );
  }

  // No epics at all
  return (
    <EmptyState
      icon={Target}
      iconSize={64}
      iconColor="text-purple-400"
      title="No epics yet"
      message="Epics help you organize related work items into larger initiatives. Create your first epic to get started."
      action={{
        label: 'Create Epic',
        onClick: onCreateEpic,
      }}
    />
  );
}
