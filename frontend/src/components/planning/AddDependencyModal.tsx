import { useState } from 'react';
import { useAddDependency } from '../../api/hooks/useDependencies';
import { useWorkItems } from '../../api/hooks/useWorkItems';
import type { WorkItem } from '../../api/types';
import { Modal } from '../ui/Modal';
import type { SelectOption } from '../ui/Select';
import { Select } from '../ui/Select';
import { StatusBadge } from './StatusBadge';

export interface AddDependencyModalProps {
  planId: string;
  isOpen: boolean;
  onClose: () => void;
}

/**
 * AddDependencyModal - Modal for adding dependency relationships
 *
 * Features:
 * - Two searchable dropdowns for selecting work items
 * - Preview showing dependency direction
 * - Client-side validation (no self-dependencies)
 * - Optimistic update (handled by useAddDependency hook)
 * - Success/error notifications (handled by hook)
 *
 * Follows DDD:
 * - Works with domain models (WorkItem, Dependency)
 * - Validates business rules (no self-dependencies)
 *
 * Follows Clean Architecture:
 * - Uses API hooks (infrastructure)
 * - Delegates to Modal and Select (presentation)
 * - No direct API calls
 *
 * Follows SOLID:
 * - SRP: Only handles dependency addition form
 * - DIP: Depends on hook interface
 */
export function AddDependencyModal({
  planId,
  isOpen,
  onClose,
}: AddDependencyModalProps): JSX.Element {
  const [fromId, setFromId] = useState<string>('');
  const [toId, setToId] = useState<string>('');
  const [validationError, setValidationError] = useState<string>('');

  const { data: workItems = [], isLoading: isWorkItemsLoading } =
    useWorkItems(planId);
  const addDependency = useAddDependency(planId);

  /**
   * Reset form state
   */
  const resetForm = () => {
    setFromId('');
    setToId('');
    setValidationError('');
  };

  /**
   * Handle modal close
   */
  const handleClose = () => {
    resetForm();
    onClose();
  };

  /**
   * Convert work items to select options
   */
  const workItemOptions: readonly SelectOption[] = workItems.map((wi) => ({
    value: wi.id,
    label: wi.title,
  }));

  /**
   * Get work item by ID
   */
  const getWorkItem = (id: string): WorkItem | undefined =>
    workItems.find((wi) => wi.id === id);

  const fromItem = fromId ? getWorkItem(fromId) : undefined;
  const toItem = toId ? getWorkItem(toId) : undefined;

  /**
   * Validate form inputs
   */
  const validateForm = (): boolean => {
    if (!fromId) {
      setValidationError('Please select a "From" work item');
      return false;
    }

    if (!toId) {
      setValidationError('Please select a "To" work item');
      return false;
    }

    if (fromId === toId) {
      setValidationError('A work item cannot depend on itself');
      return false;
    }

    setValidationError('');
    return true;
  };

  /**
   * Handle form submission
   */
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    addDependency.mutate(
      { fromId, toId },
      {
        onSuccess: () => {
          handleClose();
        },
        // Error handling is done in the hook
      },
    );
  };

  /**
   * Handle from selection change
   */
  const handleFromChange = (value: string) => {
    setFromId(value);
    setValidationError('');
  };

  /**
   * Handle to selection change
   */
  const handleToChange = (value: string) => {
    setToId(value);
    setValidationError('');
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Add Dependency"
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* From Work Item */}
        <Select
          label="From Work Item"
          value={fromId}
          onChange={handleFromChange}
          options={workItemOptions}
          placeholder="Select work item..."
          disabled={isWorkItemsLoading}
        />

        {/* Show status badge for selected "from" item */}
        {fromItem && (
          <div className="ml-1 flex items-center gap-2">
            <span className="text-sm text-gray-600">Status:</span>
            <StatusBadge status={fromItem.status} />
          </div>
        )}

        {/* To Work Item (Dependency) */}
        <Select
          label="Depends On (To Work Item)"
          value={toId}
          onChange={handleToChange}
          options={workItemOptions}
          placeholder="Select dependency..."
          disabled={isWorkItemsLoading}
        />

        {/* Show status badge for selected "to" item */}
        {toItem && (
          <div className="ml-1 flex items-center gap-2">
            <span className="text-sm text-gray-600">Status:</span>
            <StatusBadge status={toItem.status} />
          </div>
        )}

        {/* Preview section */}
        {fromItem && toItem && (
          <div className="p-3 bg-blue-50 rounded-md border border-blue-200">
            <p className="text-sm font-medium text-gray-900 mb-2">
              Preview Dependency:
            </p>
            <p className="text-sm text-gray-700">
              <strong>{fromItem.title}</strong> depends on{' '}
              <strong>{toItem.title}</strong>
            </p>
            <div className="mt-2 flex items-center gap-2 text-sm text-gray-600">
              <span className="font-mono">{toItem.title}</span>
              <span className="text-blue-600 font-bold">→</span>
              <span className="font-mono">{fromItem.title}</span>
            </div>
            <p className="mt-2 text-xs text-gray-500">
              "{fromItem.title}" will be blocked until "{toItem.title}" is
              completed
            </p>
          </div>
        )}

        {/* Validation error */}
        {validationError && (
          <div className="p-3 bg-red-50 rounded-md border border-red-200">
            <p className="text-sm text-red-700">{validationError}</p>
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-2 justify-end pt-4 border-t">
          <button
            type="button"
            onClick={handleClose}
            disabled={addDependency.isPending}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={
              !fromId || !toId || addDependency.isPending || isWorkItemsLoading
            }
            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {addDependency.isPending ? 'Adding...' : 'Add Dependency'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
