import { useNavigate } from 'react-router-dom';
import { formatRelativeTime } from '../../utils/formatters';
import {
  calculatePlanProgress,
  getProgressColor,
} from '../../utils/plan-progress';

interface PlanOverviewCardProps {
  plan: {
    id: string;
    title: string;
    description?: string;
    updatedAt: Date;
  };
  epicCount: number;
  workItemCount: number;
  completedWorkItemCount: number;
}

/**
 * PlanOverviewCard - Displays summary of a single plan
 *
 * Shows plan title, description, progress bar, epic/work item counts, and last updated time.
 * Clickable to navigate to plan detail page.
 */
export function PlanOverviewCard({
  plan,
  epicCount,
  workItemCount,
  completedWorkItemCount,
}: PlanOverviewCardProps) {
  const navigate = useNavigate();
  const progress = calculatePlanProgress(completedWorkItemCount, workItemCount);
  const progressColor = getProgressColor(progress);

  // Truncate title to 60 chars
  const truncatedTitle =
    plan.title.length > 60 ? `${plan.title.slice(0, 60)}...` : plan.title;

  // Truncate description to 120 chars
  const truncatedDescription = plan.description
    ? plan.description.length > 120
      ? `${plan.description.slice(0, 120)}...`
      : plan.description
    : 'No description';

  return (
    <button
      type="button"
      onClick={() => navigate(`/plans/${plan.id}`)}
      className="w-full text-left p-4 bg-white rounded-lg border border-gray-200 shadow-sm hover:shadow-md transition-shadow cursor-pointer"
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          navigate(`/plans/${plan.id}`);
        }
      }}
    >
      <h3 className="text-lg font-semibold truncate" title={plan.title}>
        {truncatedTitle}
      </h3>

      <p className="text-sm text-gray-600 mt-2 line-clamp-2">
        {truncatedDescription}
      </p>

      <div className="mt-4 space-y-2">
        <div className="flex items-center justify-between text-xs text-gray-500">
          <span>Progress</span>
          <span>{progress}%</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className={`h-2 rounded-full transition-all ${progressColor}`}
            style={{ width: `${progress}%` }}
            role="progressbar"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Plan completion progress"
            tabIndex={-1}
          />
        </div>
      </div>

      <div className="mt-4 flex items-center gap-2 flex-wrap">
        <span className="inline-flex items-center px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded">
          {epicCount} {epicCount === 1 ? 'Epic' : 'Epics'}
        </span>
        <span className="inline-flex items-center px-2 py-1 text-xs font-medium bg-purple-100 text-purple-800 rounded">
          {workItemCount} Work {workItemCount === 1 ? 'Item' : 'Items'}
        </span>
      </div>

      <p className="text-xs text-gray-500 mt-3">
        Updated {formatRelativeTime(plan.updatedAt)}
      </p>
    </button>
  );
}
