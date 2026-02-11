import { Package } from 'lucide-react';
import type { WorkItemStatus } from '../../api/types';
import { EmptyState } from '../ui/EmptyState';

export interface EmptyKanbanStateProps {
  /**
   * Status of this column
   */
  status: WorkItemStatus;
  /**
   * Epic title if filtering by epic
   */
  epicTitle?: string;
}

/**
 * Status-specific empty state messages
 */
const STATUS_MESSAGES: Record<WorkItemStatus, string> = {
  draft: 'Items will appear here when they are in draft status.',
  ready: 'Items will appear here when they are ready to be worked on.',
  in_progress: 'Items will appear here when work begins on them.',
  completed: 'Items will appear here when they are finished.',
  failed: 'Items will appear here when they fail and need attention.',
  blocked: 'Items will appear here when dependencies are incomplete.',
  cancelled: 'Items will appear here when they are cancelled.',
};

/**
 * EmptyKanbanState Component
 *
 * Empty state for kanban columns when no work items are in a particular status.
 * Uses compact mode for better fit in narrow columns.
 *
 * Features:
 * - Compact design for constrained space
 * - Status-specific messaging
 * - Contextual message when filtering by epic
 * - Subtle, non-intrusive styling
 */
export function EmptyKanbanState({ status, epicTitle }: EmptyKanbanStateProps) {
  const message = epicTitle
    ? `No items in ${epicTitle}`
    : STATUS_MESSAGES[status];

  return (
    <EmptyState
      icon={Package}
      iconColor="text-gray-300"
      title="No items"
      message={message}
      compact
    />
  );
}
