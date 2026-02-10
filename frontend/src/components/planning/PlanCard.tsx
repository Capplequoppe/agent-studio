import { formatDistanceToNow } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import type { Plan } from '../../api/types';

export interface PlanCardProps {
  plan: Plan;
}

/**
 * Plan Card Component
 *
 * Displays a plan overview card with:
 * - Title and description (truncated)
 * - Created/updated timestamps
 * - Epic and work item counts
 * - Progress bar
 * - Status indicator
 *
 * Clickable card navigates to plan detail page.
 * Keyboard accessible (Tab, Enter).
 */
export function PlanCard({ plan }: PlanCardProps) {
  const navigate = useNavigate();

  // Calculate progress percentage
  const totalWorkItems = plan.workItemCount ?? 0;
  const completedWorkItems = plan.completedWorkItemCount ?? 0;
  const progressPercentage =
    totalWorkItems > 0 ? (completedWorkItems / totalWorkItems) * 100 : 0;

  // Determine status based on progress
  const getStatus = () => {
    if (progressPercentage === 0) return 'draft';
    if (progressPercentage === 100) return 'completed';
    return 'active';
  };

  const status = getStatus();

  // Status badge colors
  const statusColors = {
    draft: 'bg-gray-100 text-gray-700',
    active: 'bg-blue-100 text-blue-700',
    completed: 'bg-green-100 text-green-700',
  };

  const handleClick = () => {
    navigate(`/plans/${plan.id}`);
  };

  return (
    <button
      type="button"
      className="bg-white border border-gray-200 rounded-lg p-6 hover:shadow-lg transition-shadow cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500 text-left w-full"
      aria-label={`Plan: ${plan.title}`}
      onClick={handleClick}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <h2 className="text-xl font-semibold text-gray-900 mb-2 truncate">
            {plan.title}
          </h2>
          <span
            className={`inline-block px-2 py-1 text-xs font-medium rounded ${statusColors[status]}`}
          >
            {status.charAt(0).toUpperCase() + status.slice(1)}
          </span>
        </div>
      </div>

      {/* Description */}
      <p className="text-gray-600 text-sm mb-4 line-clamp-2">
        {plan.description}
      </p>

      {/* Stats */}
      <div className="flex items-center gap-4 mb-4 text-sm text-gray-600">
        <div className="flex items-center gap-1">
          <svg
            className="w-4 h-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <title>Epics icon</title>
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
            />
          </svg>
          <span>{plan.epicCount ?? 0} epics</span>
        </div>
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
          <span>{totalWorkItems} work items</span>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="mb-4">
        <div className="flex items-center justify-between text-xs text-gray-600 mb-1">
          <span>Progress</span>
          <span>{Math.round(progressPercentage)}%</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className="bg-blue-600 h-2 rounded-full transition-all"
            style={{ width: `${progressPercentage}%` }}
            role="progressbar"
            tabIndex={-1}
            aria-valuenow={progressPercentage}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`${Math.round(progressPercentage)}% complete`}
          />
        </div>
      </div>

      {/* Timestamps */}
      <div className="flex items-center justify-between text-xs text-gray-500">
        <span>
          Created{' '}
          {formatDistanceToNow(new Date(plan.createdAt), { addSuffix: true })}
        </span>
        <span>
          Updated{' '}
          {formatDistanceToNow(new Date(plan.updatedAt), { addSuffix: true })}
        </span>
      </div>
    </button>
  );
}
