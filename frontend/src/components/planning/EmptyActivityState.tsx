import { Activity } from 'lucide-react';
import { EmptyState } from '../ui/EmptyState';

export interface EmptyActivityStateProps {
  /**
   * Optional action to navigate to work items
   */
  onViewWorkItems?: () => void;
}

/**
 * EmptyActivityState Component
 *
 * Empty state for activity feed when no recent activity exists.
 * Explains what will appear in the feed and optionally provides
 * navigation to work items.
 *
 * Features:
 * - Educational messaging
 * - Optional navigation to work items
 * - Compact mode for dashboard widgets
 */
export function EmptyActivityState({
  onViewWorkItems,
}: EmptyActivityStateProps) {
  return (
    <EmptyState
      icon={Activity}
      iconSize={48}
      iconColor="text-gray-400"
      title="No recent activity"
      message="Work item status changes, completions, and updates will appear here."
      {...(onViewWorkItems && {
        action: {
          label: 'View Work Items',
          onClick: onViewWorkItems,
        },
      })}
      compact
    />
  );
}
