import {
  Dialog,
  DialogPanel,
  DialogTitle,
  Transition,
  TransitionChild,
} from '@headlessui/react';
import { Fragment, useRef, useState } from 'react';
import {
  useDeleteWorkItem,
  useStartWorkItem,
  useUpdateWorkItem,
} from '../../api/hooks/useWorkItems';
import type { Epic, WorkItem } from '../../api/types';
import { WorkItemStatus } from '../../api/types';
import { formatDate } from '../../utils/formatters';
import { MarkdownRenderer } from '../MarkdownRenderer';
import { Button } from '../ui/Button';
import { BlockersSection } from './BlockersSection';
import { PriorityBadge } from './PriorityBadge';
import { StatusBadge } from './StatusBadge';
import { WorkItemForm } from './WorkItemForm';

export interface WorkItemDetailProps {
  workItem: WorkItem | null;
  epic?: Epic;
  isOpen: boolean;
  onClose: () => void;
  planId: string;
  availableEpics: Epic[];
  onNavigateToWorkItem?: (workItemId: string) => void;
}

/**
 * Work Item Detail Modal
 *
 * Features:
 * - Full work item information display (title, status, priority, epic, description, body, acceptance criteria, metadata, timestamps)
 * - Markdown rendering with XSS protection using rehype-sanitize
 * - Action buttons (Edit, Mark Ready, Start (disabled), Cancel, Delete)
 * - Modal accessibility (close on Esc, backdrop click)
 * - Mobile responsive (full screen on mobile)
 * - Memoized markdown rendering to prevent memory leaks
 * - Security: All dangerous HTML tags stripped from markdown
 *
 * Addresses Critical Finding C-9 (XSS Vulnerability):
 * - Uses centralized MarkdownRenderer component
 * - rehype-sanitize blocks <script>, <iframe>, <object>, <embed>
 * - Memoized rendering prevents re-render performance issues
 *
 * Follows DDD and Clean Architecture:
 * - Modal is presentation component
 * - Markdown rendering delegated to MarkdownRenderer component
 * - Actions delegate to mutation hooks
 *
 * Follows SOLID principles:
 * - SRP: Modal renders details, action buttons handle mutations
 * - OCP: Easy to add new sections without changing modal structure
 * - DIP: Modal depends on WorkItem interface and hooks
 */
export function WorkItemDetail({
  workItem,
  epic,
  isOpen,
  onClose,
  planId,
  availableEpics,
  onNavigateToWorkItem,
}: WorkItemDetailProps) {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  // Mutations
  const updateMutation = useUpdateWorkItem(
    workItem?.planId ?? '',
    workItem?.id ?? '',
  );
  const startMutation = useStartWorkItem(
    workItem?.planId ?? '',
    workItem?.id ?? '',
  );
  const deleteMutation = useDeleteWorkItem(workItem?.planId ?? '');

  // Early return if no work item
  if (!workItem) return null;

  const handleMarkReady = async () => {
    try {
      await updateMutation.mutateAsync({ status: WorkItemStatus.Ready });
    } catch (error) {
      // Error handled by mutation hook
      console.error('Failed to mark work item as ready:', error);
    }
  };

  const handleStart = async () => {
    // Currently disabled - Task integration coming soon
    // Will be enabled in Phase 4 Task 6
    try {
      await startMutation.mutateAsync();
    } catch (error) {
      console.error('Failed to start work item:', error);
    }
  };

  const handleCancel = async () => {
    const confirmed = window.confirm(
      'Are you sure you want to cancel this work item? This will stop all progress.',
    );
    if (!confirmed) return;

    try {
      await updateMutation.mutateAsync({ status: WorkItemStatus.Cancelled });
    } catch (error) {
      console.error('Failed to cancel work item:', error);
    }
  };

  const handleDelete = async () => {
    try {
      await deleteMutation.mutateAsync(workItem.id);
      setShowDeleteConfirm(false);
      onClose();
    } catch (error) {
      // Error handled by mutation hook
      console.error('Failed to delete work item:', error);
    }
  };

  const handleEdit = () => {
    setIsEditing(true);
  };

  const handleEditSuccess = () => {
    setIsEditing(false);
  };

  const handleEditCancel = () => {
    setIsEditing(false);
  };

  const isDeleting = deleteMutation.isPending;
  const isUpdating = updateMutation.isPending || startMutation.isPending;

  // Determine which action buttons to show based on status
  const showMarkReady = workItem.status !== WorkItemStatus.Ready;
  const showStart = workItem.status === WorkItemStatus.Ready;
  const showCancel =
    workItem.status === WorkItemStatus.InProgress ||
    workItem.status === WorkItemStatus.Blocked;

  return (
    <>
      {/* Edit Mode: Show Form */}
      {isEditing && workItem && (
        <Transition appear show={isOpen} as={Fragment}>
          <Dialog
            as="div"
            className="relative z-50"
            onClose={handleEditCancel}
            initialFocus={closeButtonRef}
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
              <div className="flex min-h-full items-center justify-center p-4">
                <TransitionChild
                  as={Fragment}
                  enter="ease-out duration-300"
                  enterFrom="opacity-0 scale-95"
                  enterTo="opacity-100 scale-100"
                  leave="ease-in duration-200"
                  leaveFrom="opacity-100 scale-100"
                  leaveTo="opacity-0 scale-95"
                >
                  <DialogPanel className="w-full max-w-4xl transform overflow-hidden rounded-lg bg-white text-left align-middle shadow-xl transition-all max-h-[90vh] flex flex-col">
                    {/* Header */}
                    <div className="flex items-start justify-between border-b border-gray-200 px-6 py-4 sticky top-0 bg-white z-10">
                      <DialogTitle
                        as="h2"
                        className="text-2xl font-bold text-gray-900"
                      >
                        Edit Work Item
                      </DialogTitle>
                      <button
                        type="button"
                        ref={closeButtonRef}
                        onClick={handleEditCancel}
                        className="rounded-md text-gray-400 hover:text-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        aria-label="Close modal"
                      >
                        <svg
                          className="h-6 w-6"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <title>Close</title>
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M6 18L18 6M6 6l12 12"
                          />
                        </svg>
                      </button>
                    </div>

                    {/* Body (scrollable) */}
                    <div className="px-6 py-4 overflow-y-auto flex-1">
                      <WorkItemForm
                        mode="edit"
                        planId={planId}
                        initialData={workItem}
                        availableEpics={availableEpics}
                        onSuccess={handleEditSuccess}
                        onCancel={handleEditCancel}
                      />
                    </div>
                  </DialogPanel>
                </TransitionChild>
              </div>
            </div>
          </Dialog>
        </Transition>
      )}

      {/* Detail Mode: Show Work Item Details */}
      <Transition
        appear
        show={isOpen && !showDeleteConfirm && !isEditing}
        as={Fragment}
      >
        <Dialog
          as="div"
          className="relative z-50"
          onClose={onClose}
          initialFocus={closeButtonRef}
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
            <div className="flex min-h-full items-center justify-center p-4">
              <TransitionChild
                as={Fragment}
                enter="ease-out duration-300"
                enterFrom="opacity-0 scale-95"
                enterTo="opacity-100 scale-100"
                leave="ease-in duration-200"
                leaveFrom="opacity-100 scale-100"
                leaveTo="opacity-0 scale-95"
              >
                <DialogPanel className="w-full max-w-4xl transform overflow-hidden rounded-lg bg-white text-left align-middle shadow-xl transition-all md:max-h-[90vh] flex flex-col">
                  {/* Header */}
                  <div className="flex items-start justify-between border-b border-gray-200 px-6 py-4 sticky top-0 bg-white z-10">
                    <div className="flex-1 pr-4">
                      <DialogTitle
                        as="h2"
                        className="text-2xl font-bold text-gray-900 mb-2"
                      >
                        {workItem.title}
                      </DialogTitle>
                      <div className="flex flex-wrap items-center gap-2">
                        {/* Status Badge */}
                        <StatusBadge status={workItem.status} size="medium" />
                        {/* Priority Badge */}
                        <PriorityBadge
                          priority={workItem.priority}
                          size="medium"
                        />
                        {/* Epic Badge */}
                        {epic && (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                            {epic.title}
                          </span>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      ref={closeButtonRef}
                      onClick={onClose}
                      className="rounded-md text-gray-400 hover:text-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      aria-label="Close modal"
                    >
                      <svg
                        className="h-6 w-6"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <title>Close</title>
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M6 18L18 6M6 6l12 12"
                        />
                      </svg>
                    </button>
                  </div>

                  {/* Body (scrollable) */}
                  <div className="px-6 py-4 overflow-y-auto flex-1">
                    {/* Markdown Body */}
                    <section className="mb-6">
                      <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wider mb-2">
                        Description
                      </h3>
                      <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                        <MarkdownRenderer
                          content={workItem.body}
                          className="prose prose-sm max-w-none"
                        />
                      </div>
                    </section>

                    {/* Blockers Section */}
                    <section className="mb-6">
                      <BlockersSection
                        planId={planId}
                        workItemId={workItem.id}
                        {...(onNavigateToWorkItem
                          ? { onNavigateToWorkItem }
                          : {})}
                      />
                    </section>

                    {/* Acceptance Criteria */}
                    {workItem.acceptanceCriteria.length > 0 && (
                      <section className="mb-6">
                        <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wider mb-2">
                          Acceptance Criteria
                        </h3>
                        <ul className="space-y-2">
                          {workItem.acceptanceCriteria.map(
                            (criterion, index) => (
                              <li
                                key={criterion}
                                className="flex items-start gap-2"
                              >
                                <input
                                  type="checkbox"
                                  className="mt-1 h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                                  disabled
                                  readOnly
                                  aria-label={`Acceptance criterion ${index + 1}`}
                                />
                                <span className="text-sm text-gray-700 flex-1">
                                  {criterion}
                                </span>
                              </li>
                            ),
                          )}
                        </ul>
                      </section>
                    )}

                    {/* Metadata (if present) */}
                    {workItem.metadata &&
                      Object.keys(workItem.metadata).length > 0 && (
                        <section className="mb-6">
                          <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wider mb-2">
                            Metadata
                          </h3>
                          <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                            <dl className="grid grid-cols-1 gap-2 text-sm">
                              {Object.entries(workItem.metadata).map(
                                ([key, value]) => (
                                  <div key={key} className="flex flex-col">
                                    <dt className="font-medium text-gray-700">
                                      {key}
                                    </dt>
                                    <dd className="text-gray-600 mt-1">
                                      {typeof value === 'string'
                                        ? value
                                        : JSON.stringify(value, null, 2)}
                                    </dd>
                                  </div>
                                ),
                              )}
                            </dl>
                          </div>
                        </section>
                      )}

                    {/* Timestamps */}
                    <section className="mb-6">
                      <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wider mb-2">
                        Details
                      </h3>
                      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                        <div>
                          <dt className="font-medium text-gray-700">Created</dt>
                          <dd className="text-gray-600 mt-1">
                            {formatDate(workItem.createdAt)}
                          </dd>
                        </div>
                        <div>
                          <dt className="font-medium text-gray-700">
                            Last Updated
                          </dt>
                          <dd className="text-gray-600 mt-1">
                            {formatDate(workItem.updatedAt)}
                          </dd>
                        </div>
                      </dl>
                    </section>
                  </div>

                  {/* Footer (action buttons) */}
                  <div className="border-t border-gray-200 px-6 py-4 bg-gray-50 sticky bottom-0">
                    <div className="flex flex-wrap gap-2 justify-end">
                      {/* Edit Button */}
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={handleEdit}
                        disabled={isUpdating}
                      >
                        Edit
                      </Button>

                      {/* Mark Ready Button */}
                      {showMarkReady && (
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={handleMarkReady}
                          disabled={isUpdating}
                          loading={
                            updateMutation.isPending &&
                            updateMutation.variables?.status ===
                              WorkItemStatus.Ready
                          }
                        >
                          Mark Ready
                        </Button>
                      )}

                      {/* Start Button (Disabled with Tooltip) */}
                      {showStart && (
                        <div className="relative group">
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={handleStart}
                            disabled={true}
                            className="opacity-50 cursor-not-allowed"
                          >
                            Start Work
                          </Button>
                          <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 hidden group-hover:block w-64 bg-gray-900 text-white text-xs rounded py-2 px-3 z-10">
                            Task integration coming soon. For now, use Edit to
                            change status to "In Progress" manually.
                            <div className="absolute top-full left-1/2 transform -translate-x-1/2 -mt-1 border-4 border-transparent border-t-gray-900" />
                          </div>
                        </div>
                      )}

                      {/* Cancel Button */}
                      {showCancel && (
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={handleCancel}
                          disabled={isUpdating}
                          loading={
                            updateMutation.isPending &&
                            updateMutation.variables?.status ===
                              WorkItemStatus.Failed
                          }
                        >
                          Cancel
                        </Button>
                      )}

                      {/* Delete Button */}
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => setShowDeleteConfirm(true)}
                        disabled={isUpdating}
                      >
                        Delete
                      </Button>
                    </div>
                  </div>
                </DialogPanel>
              </TransitionChild>
            </div>
          </div>
        </Dialog>
      </Transition>

      {/* Delete Confirmation Modal */}
      <Transition appear show={showDeleteConfirm} as={Fragment}>
        <Dialog
          as="div"
          className="relative z-50"
          onClose={() => setShowDeleteConfirm(false)}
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
                    Delete Work Item
                  </DialogTitle>

                  <div className="mt-2">
                    <p className="text-sm text-gray-600 text-center mb-4">
                      Are you sure you want to delete{' '}
                      <strong className="text-gray-900">
                        {workItem.title}
                      </strong>
                      ?
                    </p>
                    <p className="text-sm text-gray-500 text-center">
                      This action cannot be undone.
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="mt-6 flex gap-3 justify-end">
                    <button
                      type="button"
                      onClick={() => setShowDeleteConfirm(false)}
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
    </>
  );
}
