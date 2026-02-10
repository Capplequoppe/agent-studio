import {
  Dialog,
  DialogPanel,
  DialogTitle,
  Transition,
  TransitionChild,
} from '@headlessui/react';
import { Fragment, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDeletePlan } from '../../api/hooks/usePlans';
import type { Plan } from '../../api/types';

export interface DeletePlanModalProps {
  plan: Plan | null;
  isOpen: boolean;
  onClose: () => void;
}

/**
 * Delete Plan Confirmation Modal
 *
 * Features:
 * - Confirmation dialog for plan deletion
 * - Warning if plan contains epics/work items
 * - Focus trap and keyboard navigation (Esc to cancel)
 * - Loading state during deletion
 * - Success notification via mutation hook
 * - Navigation to /plans after successful deletion
 * - Error handling with retry option
 * - Accessibility (ARIA labels, focus management)
 */
export function DeletePlanModal({
  plan,
  isOpen,
  onClose,
}: DeletePlanModalProps) {
  const navigate = useNavigate();
  const deleteMutation = useDeletePlan();
  const cancelButtonRef = useRef<HTMLButtonElement>(null);

  // Early return if no plan
  if (!plan) return null;

  const hasData = (plan.epicCount ?? 0) > 0 || (plan.workItemCount ?? 0) > 0;

  const handleDelete = async () => {
    try {
      await deleteMutation.mutateAsync(plan.id);

      // Close modal and navigate
      onClose();
      navigate('/plans');
    } catch (error) {
      // Error is handled by mutation hook (shows toast)
      // Keep modal open for retry
      console.error('Failed to delete plan:', error);
    }
  };

  const isDeleting = deleteMutation.isPending;

  return (
    <Transition appear show={isOpen} as={Fragment}>
      <Dialog
        as="div"
        className="relative z-50"
        onClose={onClose}
        initialFocus={cancelButtonRef}
      >
        {/* Backdrop */}
        <TransitionChild
          as={Fragment}
          enter="ease-out duration-300"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-200"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div
            className="fixed inset-0 bg-black bg-opacity-25"
            aria-hidden="true"
          />
        </TransitionChild>

        {/* Modal content */}
        <div className="fixed inset-0 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center p-4 text-center">
            <TransitionChild
              as={Fragment}
              enter="ease-out duration-300"
              enterFrom="opacity-0 scale-95"
              enterTo="opacity-100 scale-100"
              leave="ease-in duration-200"
              leaveFrom="opacity-100 scale-100"
              leaveTo="opacity-0 scale-95"
            >
              <DialogPanel className="w-full max-w-md transform overflow-hidden rounded-lg bg-white p-6 text-left align-middle shadow-xl transition-all">
                {/* Icon */}
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-100 mb-4">
                  <svg
                    className="h-6 w-6 text-red-600"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <title>Warning icon</title>
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                    />
                  </svg>
                </div>

                <DialogTitle
                  as="h3"
                  className="text-lg font-medium leading-6 text-gray-900 text-center mb-2"
                >
                  Delete Plan
                </DialogTitle>

                <div className="mt-2">
                  <p className="text-sm text-gray-600 text-center mb-4">
                    Are you sure you want to delete{' '}
                    <strong className="text-gray-900">{plan.title}</strong>?
                  </p>

                  {hasData && (
                    <div
                      className="bg-red-50 border border-red-200 rounded-md p-4 mb-4"
                      role="alert"
                      aria-live="polite"
                    >
                      <p className="text-sm text-red-800">
                        <strong>Warning:</strong> This plan contains{' '}
                        {plan.epicCount ?? 0} epic
                        {(plan.epicCount ?? 0) !== 1 ? 's' : ''} and{' '}
                        {plan.workItemCount ?? 0} work item
                        {(plan.workItemCount ?? 0) !== 1 ? 's' : ''}. All data
                        will be permanently deleted.
                      </p>
                    </div>
                  )}

                  <p className="text-sm text-gray-500 text-center">
                    This action cannot be undone.
                  </p>
                </div>

                {/* Actions */}
                <div className="mt-6 flex gap-3 justify-end">
                  <button
                    type="button"
                    ref={cancelButtonRef}
                    onClick={onClose}
                    disabled={isDeleting}
                    className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-blue-500"
                    aria-label="Cancel deletion"
                  >
                    Cancel
                  </button>

                  <button
                    type="button"
                    onClick={handleDelete}
                    disabled={isDeleting}
                    className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-red-500 flex items-center gap-2"
                    aria-label="Confirm deletion"
                  >
                    {isDeleting && (
                      <svg
                        className="animate-spin h-4 w-4"
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                      >
                        <title>Loading</title>
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        />
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        />
                      </svg>
                    )}
                    {isDeleting ? 'Deleting...' : 'Delete'}
                  </button>
                </div>
              </DialogPanel>
            </TransitionChild>
          </div>
        </div>
      </Dialog>
    </Transition>
  );
}
