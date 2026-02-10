import { useRemoveDependency } from '../../api/hooks/useDependencies';
import type { WorkItem } from '../../api/types';
import { Modal } from '../ui/Modal';

export interface RemoveDependencyModalProps {
  planId: string;
  fromWorkItem: WorkItem;
  toWorkItem: WorkItem;
  isOpen: boolean;
  onClose: () => void;
}

/**
 * RemoveDependencyModal - Confirmation dialog for removing dependencies
 *
 * Features:
 * - Shows dependency details (from → to)
 * - Warning message about unblocking
 * - Optimistic update (handled by useRemoveDependency hook)
 * - Success/error notifications (handled by hook)
 *
 * Follows DDD:
 * - Works with domain models (WorkItem, Dependency)
 * - Displays business consequences (unblocking)
 *
 * Follows Clean Architecture:
 * - Uses API hooks (infrastructure)
 * - Delegates to Modal (presentation)
 * - No direct API calls
 *
 * Follows SOLID:
 * - SRP: Only handles dependency removal confirmation
 * - DIP: Depends on hook interface
 */
export function RemoveDependencyModal({
  planId,
  fromWorkItem,
  toWorkItem,
  isOpen,
  onClose,
}: RemoveDependencyModalProps): JSX.Element {
  const removeDependency = useRemoveDependency(planId);

  /**
   * Handle remove confirmation
   */
  const handleRemove = () => {
    removeDependency.mutate(
      { fromId: fromWorkItem.id, toId: toWorkItem.id },
      {
        onSuccess: () => {
          onClose();
        },
        // Error handling is done in the hook
      },
    );
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Remove Dependency"
      size="md"
    >
      <div className="space-y-4">
        {/* Confirmation message */}
        <p className="text-gray-700">
          Are you sure you want to remove this dependency?
        </p>

        {/* Dependency details */}
        <div className="p-4 bg-gray-50 rounded-md border border-gray-200">
          <div className="flex items-center justify-center gap-3 mb-3">
            <span className="text-sm font-semibold text-gray-900">
              {toWorkItem.title}
            </span>
            <span className="text-gray-400 text-lg">→</span>
            <span className="text-sm font-semibold text-gray-900">
              {fromWorkItem.title}
            </span>
          </div>
          <p className="text-sm text-gray-600 text-center">
            "{fromWorkItem.title}" depends on "{toWorkItem.title}"
          </p>
        </div>

        {/* Warning message */}
        <div className="p-3 bg-yellow-50 rounded-md border border-yellow-200">
          <p className="text-sm text-yellow-800">
            <strong>Note:</strong> "{fromWorkItem.title}" will be unblocked if
            this was the last dependency blocking it.
          </p>
        </div>

        {/* Actions */}
        <div className="flex gap-2 justify-end pt-4 border-t">
          <button
            type="button"
            onClick={onClose}
            disabled={removeDependency.isPending}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleRemove}
            disabled={removeDependency.isPending}
            className="px-4 py-2 text-sm font-medium text-white bg-red-600 border border-transparent rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {removeDependency.isPending ? 'Removing...' : 'Remove Dependency'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
