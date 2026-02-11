import { formatDistanceToNow } from 'date-fns';
import { useState } from 'react';
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useParams,
} from 'react-router-dom';
import { usePlan } from '../../api/hooks/usePlans';
import { DeletePlanModal } from '../../components/planning/DeletePlanModal';
import { ExportPlanModal } from '../../components/planning/ExportPlanModal';
import { ErrorState } from '../../components/ui/ErrorState';
import { SkeletonCard } from '../../components/ui/SkeletonCard';
import { SkeletonText } from '../../components/ui/SkeletonText';
import { validateUUIDParam } from '../../utils/validation';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';

/**
 * Plan Detail Page
 *
 * Displays comprehensive information about a single plan with:
 * - Plan header (title, description, status, timestamps)
 * - Action buttons (Edit, Delete, Export, Sync)
 * - Tab navigation for sub-sections
 * - Summary statistics bar
 * - Breadcrumbs navigation
 * - ARIA tablist pattern for accessibility
 */
export function PlanDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);

  // Validate UUID parameter (throws error if invalid, caught by error boundary)
  const planId = validateUUIDParam(id, 'Plan ID');

  // Fetch plan data
  const {
    data: plan,
    isLoading,
    isError,
    refetch,
    isRefetching,
  } = usePlan(planId);

  // Determine active tab from URL
  const activeTab = location.pathname.split('/').pop() || 'epics';

  // Update document title when plan loads
  useDocumentTitle(plan ? plan.title : 'Plan Details');

  const tabs = [
    {
      path: 'epics',
      label: 'Epics',
      icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2',
    },
    {
      path: 'work-items',
      label: 'Work Items',
      icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4',
    },
    {
      path: 'kanban',
      label: 'Kanban',
      icon: 'M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 10V7m0 10a2 2 0 002 2h2a2 2 0 002-2V7a2 2 0 00-2-2h-2a2 2 0 00-2 2',
    },
    {
      path: 'dependencies',
      label: 'Dependencies',
      icon: 'M13 10V3L4 14h7v7l9-11h-7z',
    },
    {
      path: 'sync',
      label: 'Sync',
      icon: 'M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15',
    },
  ];

  // Handle keyboard navigation for tabs
  const handleTabKeyDown = (e: React.KeyboardEvent, index: number) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      const prevIndex = index > 0 ? index - 1 : tabs.length - 1;
      const prevTab = tabs[prevIndex];
      if (prevTab) {
        document.getElementById(`tab-${prevTab.path}`)?.focus();
      }
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      const nextIndex = index < tabs.length - 1 ? index + 1 : 0;
      const nextTab = tabs[nextIndex];
      if (nextTab) {
        document.getElementById(`tab-${nextTab.path}`)?.focus();
      }
    } else if (e.key === 'Home') {
      e.preventDefault();
      const firstTab = tabs[0];
      if (firstTab) {
        document.getElementById(`tab-${firstTab.path}`)?.focus();
      }
    } else if (e.key === 'End') {
      e.preventDefault();
      const lastTab = tabs[tabs.length - 1];
      if (lastTab) {
        document.getElementById(`tab-${lastTab.path}`)?.focus();
      }
    }
  };

  // Error state - show retry UI
  if (isError) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <Link
            to="/plans"
            className="text-blue-600 hover:text-blue-700 font-medium"
          >
            ← Back to Plans
          </Link>
        </div>

        <ErrorState
          type="network"
          title="Unable to load plan"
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
        {/* Breadcrumbs skeleton */}
        <div className="mb-6">
          <SkeletonText lines={1} className="w-48" />
        </div>

        {/* Header skeleton */}
        <div className="bg-white border border-gray-200 rounded-lg p-6 mb-6">
          <SkeletonText lines={1} className="w-64 mb-4" />
          <SkeletonText lines={2} className="mb-4" />
          <SkeletonText lines={1} className="w-96" />
        </div>

        {/* Stats skeleton */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          {[...Array(4)].map((_, i) => (
            <SkeletonCard key={`stat-${i}`} />
          ))}
        </div>

        {/* Tabs skeleton */}
        <div className="border-b border-gray-200 mb-6">
          <SkeletonText lines={1} className="w-full h-12" />
        </div>
      </div>
    );
  }

  // Plan not found (shouldn't happen due to validation, but handle gracefully)
  if (!plan) {
    throw new Error('Plan not found');
  }

  // Calculate statistics
  const stats = {
    totalEpics: plan.epicCount ?? 0,
    totalWorkItems: plan.workItemCount ?? 0,
    completedWorkItems: plan.completedWorkItemCount ?? 0,
    progress: plan.workItemCount
      ? Math.round(
          ((plan.completedWorkItemCount ?? 0) / plan.workItemCount) * 100,
        )
      : 0,
    // Note: blockedItems would require additional API call or backend enhancement
    blockedItems: 0,
    unblockedItems: 0,
  };

  // Determine status based on progress
  const getStatusDisplay = () => {
    if (stats.progress === 0)
      return { label: 'Draft', color: 'bg-gray-100 text-gray-700' };
    if (stats.progress === 100)
      return { label: 'Completed', color: 'bg-green-100 text-green-700' };
    return { label: 'Active', color: 'bg-blue-100 text-blue-700' };
  };

  const status = getStatusDisplay();

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Breadcrumbs */}
      <nav className="mb-6" aria-label="Breadcrumb">
        <ol className="flex items-center gap-2 text-sm text-gray-600">
          <li>
            <Link to="/plans" className="hover:text-gray-900 hover:underline">
              Plans
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li className="text-gray-900 font-medium truncate max-w-md">
            {plan.title}
          </li>
        </ol>
      </nav>

      {/* Plan Header */}
      <div className="bg-white border border-gray-200 rounded-lg p-4 md:p-6 mb-6">
        <div className="flex flex-col gap-4 mb-4">
          <div className="flex-1">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 mb-2">
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
                {plan.title}
              </h1>
              <span
                className={`px-3 py-1 text-sm font-medium rounded self-start ${status.color}`}
              >
                {status.label}
              </span>
            </div>
            {plan.description && (
              <p className="text-gray-600 mb-4">{plan.description}</p>
            )}
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6 text-sm text-gray-500">
              <span>
                Created{' '}
                {formatDistanceToNow(plan.createdAt, { addSuffix: true })}
              </span>
              <span>
                Updated{' '}
                {formatDistanceToNow(plan.updatedAt, { addSuffix: true })}
              </span>
            </div>
          </div>

          {/* Action Buttons - Stack on mobile, horizontal on tablet+ */}
          <div className="grid grid-cols-2 sm:flex sm:items-center gap-2">
            <Link
              to={`/plans/${plan.id}/edit`}
              className="min-h-[44px] px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 flex items-center justify-center"
              aria-label="Edit plan"
            >
              Edit
            </Link>
            <button
              type="button"
              onClick={() => setIsExportModalOpen(true)}
              className="min-h-[44px] px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
              aria-label="Export plan to markdown"
            >
              Export
            </button>
            <button
              type="button"
              className="min-h-[44px] px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
              aria-label="Sync plan"
            >
              Sync
            </button>
            <button
              type="button"
              onClick={() => setIsDeleteModalOpen(true)}
              className="min-h-[44px] px-4 py-2 text-sm font-medium text-red-600 bg-white border border-red-300 rounded-md hover:bg-red-50"
              aria-label="Delete plan"
            >
              Delete
            </button>
          </div>
        </div>
      </div>

      {/* Statistics Bar - 2 cols mobile, 3 cols tablet, 6 cols desktop */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4 mb-6">
        <div className="bg-white border border-gray-200 rounded-lg p-3 sm:p-4">
          <div className="text-xl sm:text-2xl font-bold text-gray-900">
            {stats.totalEpics}
          </div>
          <div className="text-xs sm:text-sm text-gray-600">Epics</div>
        </div>
        <div className="bg-white border border-gray-200 rounded-lg p-3 sm:p-4">
          <div className="text-xl sm:text-2xl font-bold text-gray-900">
            {stats.totalWorkItems}
          </div>
          <div className="text-xs sm:text-sm text-gray-600">Work Items</div>
        </div>
        <div className="bg-white border border-gray-200 rounded-lg p-3 sm:p-4">
          <div className="text-xl sm:text-2xl font-bold text-green-600">
            {stats.completedWorkItems}
          </div>
          <div className="text-xs sm:text-sm text-gray-600">Completed</div>
        </div>
        <div className="bg-white border border-gray-200 rounded-lg p-3 sm:p-4">
          <div className="text-xl sm:text-2xl font-bold text-blue-600">
            {stats.progress}%
          </div>
          <div className="text-xs sm:text-sm text-gray-600">Progress</div>
        </div>
        <div className="bg-white border border-gray-200 rounded-lg p-3 sm:p-4">
          <div className="text-xl sm:text-2xl font-bold text-red-600">
            {stats.blockedItems}
          </div>
          <div className="text-xs sm:text-sm text-gray-600">Blocked</div>
        </div>
        <div className="bg-white border border-gray-200 rounded-lg p-3 sm:p-4">
          <div className="text-xl sm:text-2xl font-bold text-green-600">
            {stats.unblockedItems}
          </div>
          <div className="text-xs sm:text-sm text-gray-600">Unblocked</div>
        </div>
      </div>

      {/* Tab Navigation with ARIA tablist pattern - Horizontal scroll on mobile */}
      <div className="border-b border-gray-200 mb-6 -mx-4 px-4 md:mx-0 md:px-0">
        <nav
          role="tablist"
          aria-label="Plan sections"
          className="flex gap-4 md:gap-8 overflow-x-auto scrollbar-hide"
        >
          {tabs.map((tab, index) => {
            const isActive = activeTab === tab.path;
            return (
              <NavLink
                key={tab.path}
                to={tab.path}
                id={`tab-${tab.path}`}
                role="tab"
                aria-selected={isActive}
                aria-controls={`panel-${tab.path}`}
                tabIndex={isActive ? 0 : -1}
                onKeyDown={(e) => handleTabKeyDown(e, index)}
                className={({ isActive }) =>
                  `flex items-center gap-2 py-3 md:py-4 px-1 border-b-2 font-medium text-sm transition-colors whitespace-nowrap min-h-[44px] ${
                    isActive
                      ? 'border-blue-600 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`
                }
              >
                <svg
                  className="w-5 h-5 flex-shrink-0"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <title>{tab.label} icon</title>
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d={tab.icon}
                  />
                </svg>
                <span className="hidden sm:inline">{tab.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Tab Content (nested routes) */}
      <div
        role="tabpanel"
        id={`panel-${activeTab}`}
        aria-labelledby={`tab-${activeTab}`}
      >
        <Outlet />
      </div>

      {/* Delete Confirmation Modal */}
      <DeletePlanModal
        plan={plan}
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
      />

      {/* Export Plan Modal */}
      <ExportPlanModal
        plan={plan}
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
      />
    </div>
  );
}
