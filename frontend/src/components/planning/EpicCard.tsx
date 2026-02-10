import type { DraggableProvidedDragHandleProps } from '@hello-pangea/dnd';
import { forwardRef, useState } from 'react';
import type { Epic } from '../../api/types';

export interface EpicCardProps {
  epic: Epic;
  workItemCount: number;
  completedWorkItemCount: number;
  progress: number;
  onEdit?: () => void;
  onDelete?: () => void;
  onClick?: () => void;
  dragHandleProps?: DraggableProvidedDragHandleProps | null;
  isDragging?: boolean;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  isFirst?: boolean;
  isLast?: boolean;
  isDisabled?: boolean;
}

/**
 * Epic Card Component
 *
 * Displays an individual epic card with:
 * - Title and description (truncated to 2 lines)
 * - Order number
 * - Work item counts (completed/total)
 * - Progress bar with percentage
 * - Parent epic indicator (if nested)
 * - Action menu (Edit, Delete)
 * - Drag handle for reordering
 * - Move Up/Down buttons (keyboard alternative)
 *
 * Keyboard accessible (Tab, Enter).
 * Supports drag-and-drop reordering.
 */
export const EpicCard = forwardRef<HTMLElement, EpicCardProps>(
  function EpicCard(
    {
      epic,
      workItemCount,
      completedWorkItemCount,
      progress,
      onEdit,
      onDelete,
      onClick,
      dragHandleProps,
      isDragging = false,
      onMoveUp,
      onMoveDown,
      isFirst = false,
      isLast = false,
      isDisabled = false,
    },
    ref,
  ) {
    const [showActionMenu, setShowActionMenu] = useState(false);

    const handleCardClick = () => {
      if (onClick) {
        onClick();
      }
    };

    const handleCardKeyDown = (event: React.KeyboardEvent) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        if (onClick) {
          onClick();
        }
      }
    };

    const handleActionMenuToggle = (event: React.MouseEvent) => {
      event.stopPropagation();
      setShowActionMenu((prev) => !prev);
    };

    const handleEdit = (event: React.MouseEvent) => {
      event.stopPropagation();
      setShowActionMenu(false);
      if (onEdit) {
        onEdit();
      }
    };

    const handleDelete = (event: React.MouseEvent) => {
      event.stopPropagation();
      setShowActionMenu(false);
      if (onDelete) {
        onDelete();
      }
    };

    const handleMoveUp = (event: React.MouseEvent) => {
      event.stopPropagation();
      if (onMoveUp) {
        onMoveUp();
      }
    };

    const handleMoveDown = (event: React.MouseEvent) => {
      event.stopPropagation();
      if (onMoveDown) {
        onMoveDown();
      }
    };

    return (
      <article
        ref={ref}
        className={`bg-white border border-gray-200 rounded-lg p-6 transition-shadow ${
          isDragging ? 'shadow-2xl opacity-90 rotate-1' : 'hover:shadow-lg'
        } ${isDisabled ? 'opacity-50 cursor-not-allowed' : ''}`}
      >
        {/* Header with Drag Handle and Move Buttons */}
        <div className="flex items-start justify-between mb-4 gap-2">
          {/* Drag Handle */}
          {dragHandleProps && !isDisabled && (
            <button
              type="button"
              {...dragHandleProps}
              className="p-2 cursor-grab active:cursor-grabbing hover:bg-gray-100 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              aria-label="Drag to reorder epic"
            >
              <svg
                className="w-5 h-5 text-gray-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <title>Drag handle</title>
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 8h16M4 16h16"
                />
              </svg>
            </button>
          )}

          {/* Move Up/Down Buttons (keyboard alternative) */}
          {(onMoveUp || onMoveDown) && !isDisabled && (
            <div className="flex flex-col gap-1">
              <button
                type="button"
                className="p-1 hover:bg-gray-100 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-30 disabled:cursor-not-allowed"
                aria-label={`Move ${epic.title} up`}
                onClick={handleMoveUp}
                disabled={isFirst || isDisabled}
              >
                <svg
                  className="w-4 h-4 text-gray-600"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 15l7-7 7 7"
                  />
                </svg>
              </button>
              <button
                type="button"
                className="p-1 hover:bg-gray-100 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-30 disabled:cursor-not-allowed"
                aria-label={`Move ${epic.title} down`}
                onClick={handleMoveDown}
                disabled={isLast || isDisabled}
              >
                <svg
                  className="w-4 h-4 text-gray-600"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </button>
            </div>
          )}

          <button
            type="button"
            className="flex-1 text-left focus:outline-none focus:ring-2 focus:ring-blue-500 rounded cursor-pointer disabled:cursor-not-allowed"
            aria-label={`Epic: ${epic.title}, order ${epic.order}, ${progress}% complete`}
            onClick={handleCardClick}
            onKeyDown={handleCardKeyDown}
            disabled={isDisabled}
          >
            <div className="flex items-center gap-2 mb-2">
              <span className="text-sm font-medium text-gray-500">
                #{epic.order}
              </span>
              <h3 className="text-lg font-semibold text-gray-900 truncate flex-1">
                {epic.title}
              </h3>
            </div>
            {epic.parentEpicId && (
              <span className="text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded">
                Nested Epic
              </span>
            )}
          </button>

          {/* Action Menu */}
          <div className="relative">
            <button
              type="button"
              className="p-2 hover:bg-gray-100 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500"
              aria-label="Epic actions"
              aria-haspopup="true"
              aria-expanded={showActionMenu}
              onClick={handleActionMenuToggle}
            >
              <svg
                className="w-5 h-5 text-gray-600"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <title>Actions menu icon</title>
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z"
                />
              </svg>
            </button>

            {showActionMenu && (
              <div className="absolute right-0 mt-2 w-48 bg-white border border-gray-200 rounded-lg shadow-lg z-50">
                <button
                  type="button"
                  className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-t-lg"
                  onClick={handleEdit}
                >
                  Edit
                </button>
                <button
                  type="button"
                  className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-gray-100 rounded-b-lg"
                  onClick={handleDelete}
                >
                  Delete
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Description */}
        {epic.description && (
          <p className="text-gray-600 text-sm mb-4 line-clamp-2">
            {epic.description}
          </p>
        )}

        {/* Stats */}
        <div className="flex items-center gap-4 mb-4 text-sm text-gray-600">
          <div className="flex items-center gap-1">
            <svg
              className="w-4 h-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <title>Work items icon</title>
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"
              />
            </svg>
            <span>
              {completedWorkItemCount}/{workItemCount} tasks
            </span>
          </div>
        </div>

        {/* Progress Bar */}
        <div>
          <div className="flex items-center justify-between text-xs text-gray-600 mb-1">
            <span>Progress</span>
            <span>{Math.round(progress)}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all"
              style={{ width: `${progress}%` }}
              role="progressbar"
              tabIndex={-1}
              aria-valuenow={progress}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`${Math.round(progress)}% complete`}
            />
          </div>
        </div>
      </article>
    );
  },
);
