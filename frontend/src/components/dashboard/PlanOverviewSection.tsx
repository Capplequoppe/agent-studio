import { Link } from 'react-router-dom';
import { useDashboardPlans } from '../../api/hooks/useDashboardPlans';
import { EmptyPlansState } from './EmptyPlansState';
import { PlanOverviewCard } from './PlanOverviewCard';
import { PlanOverviewSkeleton } from './PlanOverviewSkeleton';

/**
 * PlanOverviewSection - Dashboard section showing top 5 most recently updated plans
 *
 * Displays plan overview cards with progress indicators, epic/work item counts,
 * and navigation to plan details. Shows loading skeleton, empty state, or error state as needed.
 */
export function PlanOverviewSection() {
  const { data: plansWithStats, isLoading, isError } = useDashboardPlans();

  if (isLoading) {
    return <PlanOverviewSkeleton />;
  }

  if (isError) {
    return (
      <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
        <p className="text-red-800">Failed to load plans. Please try again.</p>
      </div>
    );
  }

  if (!plansWithStats || plansWithStats.length === 0) {
    return <EmptyPlansState />;
  }

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">
          Plans
          <span className="ml-2 text-sm font-normal text-gray-600">
            ({plansWithStats.length})
          </span>
        </h2>
        <Link
          to="/plans"
          className="text-blue-600 hover:underline text-sm font-medium"
        >
          View All Plans →
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {plansWithStats.map(
          ({ plan, epicCount, workItemCount, completedWorkItemCount }) => (
            <PlanOverviewCard
              key={plan.id}
              plan={plan}
              epicCount={epicCount}
              workItemCount={workItemCount}
              completedWorkItemCount={completedWorkItemCount}
            />
          ),
        )}
      </div>
    </section>
  );
}
