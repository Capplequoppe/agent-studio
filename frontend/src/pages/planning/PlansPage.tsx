import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { usePlans } from '../../api/hooks/usePlans';
import type { Plan } from '../../api/types';
import { ImportPlanModal } from '../../components/planning/ImportPlanModal';
import { PlanCard } from '../../components/planning/PlanCard';
import { ErrorState } from '../../components/ui/ErrorState';
import { SkeletonCard } from '../../components/ui/SkeletonCard';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';

type SortOption = 'recent-updated' | 'recent-created' | 'alphabetical';

/**
 * Plans List Page
 *
 * Displays all execution plans in a responsive grid layout.
 * Features:
 * - Sorting by update date, creation date, or alphabetically
 * - Loading state with skeleton cards
 * - Empty state with call-to-action
 * - Error handling via route error boundary
 * - Mobile responsive (3 columns → 2 → 1)
 */
export function PlansPage() {
  useDocumentTitle('Execution Plans');
  const { data: plans, isLoading, isError, refetch, isRefetching } = usePlans();
  const [sortBy, setSortBy] = useState<SortOption>('recent-updated');
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);

  // Sort plans based on selected option
  const sortedPlans = useMemo(() => {
    if (!plans) return [];

    const plansCopy = [...plans];

    switch (sortBy) {
      case 'recent-updated':
        return plansCopy.sort(
          (a, b) =>
            new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
        );
      case 'recent-created':
        return plansCopy.sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        );
      case 'alphabetical':
        return plansCopy.sort((a, b) => a.title.localeCompare(b.title));
      default:
        return plansCopy;
    }
  }, [plans, sortBy]);

  // Error state - show retry UI
  if (isError) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Execution Plans</h1>
        </div>

        <ErrorState
          type="network"
          title="Unable to load plans"
          message="Check your connection and try again. If the problem persists, contact support."
          onRetry={() => refetch()}
          isRetrying={isRefetching}
        />
      </div>
    );
  }

  // Loading state
  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Execution Plans</h1>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }, (_, i) => (
            <SkeletonCard key={`skeleton-${i}`} />
          ))}
        </div>
      </div>
    );
  }

  // Empty state
  if (!sortedPlans || sortedPlans.length === 0) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
            Execution Plans
          </h1>
          <Link
            to="/plans/new"
            className="min-h-[44px] px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 font-medium flex items-center"
            aria-label="Create new execution plan"
          >
            + Create Plan
          </Link>
        </div>

        <div className="flex flex-col items-center justify-center py-16 px-4 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
          <svg
            className="w-16 h-16 text-gray-400 mb-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <title>Empty plans icon</title>
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
            />
          </svg>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            No plans yet
          </h2>
          <p className="text-gray-600 mb-6 text-center max-w-md">
            Get started by creating your first execution plan. Plans help you
            organize epics, work items, and dependencies.
          </p>
          <Link
            to="/plans/new"
            className="min-h-[44px] px-6 py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 font-medium flex items-center justify-center"
          >
            Create Your First Plan
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header - Responsive layout with proper spacing */}
      <div className="flex flex-col gap-4 mb-6 sm:mb-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
              Execution Plans
            </h1>
            <output
              aria-live="polite"
              className="text-sm text-gray-600 mt-1 block"
            >
              Showing {sortedPlans.length} plan
              {sortedPlans.length !== 1 ? 's' : ''}
            </output>
          </div>

          {/* Action buttons - Stack on mobile */}
          <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
            {/* Import from Markdown Button */}
            <button
              type="button"
              onClick={() => setIsImportModalOpen(true)}
              className="min-h-[44px] px-4 py-2 bg-white text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50 font-medium whitespace-nowrap focus:outline-none focus:ring-2 focus:ring-blue-500"
              aria-label="Import plan from markdown"
            >
              Import from Markdown
            </button>

            {/* Create Plan Button */}
            <Link
              to="/plans/new"
              className="min-h-[44px] px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 font-medium whitespace-nowrap flex items-center justify-center"
              aria-label="Create new execution plan"
            >
              + Create Plan
            </Link>
          </div>
        </div>

        {/* Sort Dropdown - Full width on mobile */}
        <div className="flex items-center gap-2">
          <label
            htmlFor="sort-by"
            className="text-sm text-gray-700 whitespace-nowrap"
          >
            Sort by:
          </label>
          <select
            id="sort-by"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="min-h-[44px] flex-1 sm:flex-none px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            aria-label="Sort plans"
          >
            <option value="recent-updated">Recently Updated</option>
            <option value="recent-created">Recently Created</option>
            <option value="alphabetical">Alphabetical</option>
          </select>
        </div>
      </div>

      {/* Plans Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {sortedPlans.map((plan: Plan) => (
          <PlanCard key={plan.id} plan={plan} />
        ))}
      </div>

      {/* Import Plan Modal */}
      <ImportPlanModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
      />
    </div>
  );
}
