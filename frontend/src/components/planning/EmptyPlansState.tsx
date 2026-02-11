import { ClipboardList } from 'lucide-react';
import { EmptyState } from '../ui/EmptyState';

export interface EmptyPlansStateProps {
  /**
   * Handler for create plan action
   */
  onCreatePlan: () => void;
  /**
   * Handler for import plan action
   */
  onImportPlan?: () => void;
}

/**
 * EmptyPlansState Component
 *
 * Empty state for the plans list when no plans exist.
 * Provides clear guidance for users to create their first plan
 * or import from markdown.
 *
 * Features:
 * - Friendly, encouraging messaging
 * - Primary action: Create Plan
 * - Secondary action: Import from Markdown
 * - Consistent with overall empty state design
 *
 * Follows Clean Code:
 * - Single purpose: guide users to create first plan
 * - Clear call-to-action
 */
export function EmptyPlansState({
  onCreatePlan,
  onImportPlan,
}: EmptyPlansStateProps) {
  return (
    <EmptyState
      icon={ClipboardList}
      iconSize={64}
      iconColor="text-blue-400"
      title="No plans yet"
      message="Get started by creating your first execution plan. Plans help you organize epics, work items, and dependencies to track your project's progress."
      action={{
        label: 'Create Your First Plan',
        onClick: onCreatePlan,
      }}
      {...(onImportPlan && {
        secondary: {
          label: 'Import from Markdown',
          onClick: onImportPlan,
        },
      })}
    />
  );
}
