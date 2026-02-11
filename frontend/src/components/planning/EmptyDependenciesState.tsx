import { Link2 } from 'lucide-react';
import { EmptyState } from '../ui/EmptyState';

export interface EmptyDependenciesStateProps {
  /**
   * Handler for add dependency action
   */
  onAddDependency: () => void;
  /**
   * Whether there are work items in the plan (affects messaging)
   */
  hasWorkItems?: boolean;
  /**
   * Handler to create work items (if no work items exist)
   */
  onCreateWorkItem?: () => void;
}

/**
 * EmptyDependenciesState Component
 *
 * Empty state for dependencies view when no dependencies exist.
 * Shows different messaging based on whether work items exist.
 *
 * Features:
 * - Contextual messaging (with/without work items)
 * - Guides users to create work items first if needed
 * - Clear explanation of dependencies
 */
export function EmptyDependenciesState({
  onAddDependency,
  hasWorkItems = true,
  onCreateWorkItem,
}: EmptyDependenciesStateProps) {
  if (!hasWorkItems && onCreateWorkItem) {
    // No work items exist yet
    return (
      <EmptyState
        icon={Link2}
        iconSize={64}
        iconColor="text-gray-400"
        title="No work items yet"
        message="Create work items first before adding dependencies between them."
        action={{
          label: 'Create Work Item',
          onClick: onCreateWorkItem,
        }}
      />
    );
  }

  // Work items exist but no dependencies
  return (
    <EmptyState
      icon={Link2}
      iconSize={64}
      iconColor="text-blue-400"
      title="No dependencies yet"
      message="Dependencies help you track which work items must be completed before others can start. Add dependencies to visualize blockers and identify ready-to-work tasks."
      action={{
        label: 'Add Dependency',
        onClick: onAddDependency,
      }}
    />
  );
}
