import { CheckCircle2 } from 'lucide-react';
import { EmptyState } from '../ui/EmptyState';

export interface EmptyUnblockedItemsStateProps {
  /**
   * Handler to view all work items
   */
  onViewAllItems?: () => void;
  /**
   * Whether there are any work items at all
   */
  hasWorkItems?: boolean;
}

/**
 * EmptyUnblockedItemsState Component
 *
 * Empty state for unblocked items widget when:
 * - All items are blocked or complete
 * - No work items exist yet
 *
 * Features:
 * - Encouraging message when all items are blocked/complete
 * - Different message when no work items exist
 * - Positive, motivational tone
 */
export function EmptyUnblockedItemsState({
  onViewAllItems,
  hasWorkItems = true,
}: EmptyUnblockedItemsStateProps) {
  if (!hasWorkItems) {
    // No work items exist
    return (
      <EmptyState
        icon={CheckCircle2}
        iconSize={48}
        iconColor="text-gray-400"
        title="No work items yet"
        message="Create work items to see unblocked tasks here."
        {...(onViewAllItems && {
          action: {
            label: 'View All Items',
            onClick: onViewAllItems,
          },
        })}
        compact
      />
    );
  }

  // All items blocked or complete
  return (
    <EmptyState
      icon={CheckCircle2}
      iconSize={48}
      iconColor="text-green-400"
      title="All tasks handled!"
      message="Great job! All work items are either blocked or complete. Check dependencies to unblock items."
      {...(onViewAllItems && {
        action: {
          label: 'View All Items',
          onClick: onViewAllItems,
        },
      })}
      compact
    />
  );
}
