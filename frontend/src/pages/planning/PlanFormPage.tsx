import { useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { usePlan } from '../../api/hooks/usePlans';
import { PlanForm } from '../../components/planning/PlanForm';
import { SkeletonCard } from '../../components/ui/SkeletonCard';
import { SkeletonText } from '../../components/ui/SkeletonText';
import { validateUUIDParam } from '../../utils/validation';

/**
 * Plan Form Page
 *
 * Handles both create and edit modes for plans.
 * - Create mode: /plans/new
 * - Edit mode: /plans/:id/edit
 *
 * Features:
 * - Breadcrumb navigation
 * - Loading state for edit mode
 * - Error handling via error boundary
 * - Success navigation back to plans list
 * - Cancel navigation back to previous page
 */
export function PlanFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  // Determine mode based on route
  const isEditMode = id !== 'new';
  const mode = isEditMode ? 'edit' : 'create';

  // Validate UUID for edit mode
  const planId = isEditMode ? validateUUIDParam(id, 'Plan ID') : null;

  // Fetch plan data for edit mode
  // Note: usePlan has built-in enabled logic (enabled: !!id)
  const { data: plan, isLoading, isError, error } = usePlan(planId ?? '');

  // Update document title
  useEffect(() => {
    if (mode === 'create') {
      document.title = 'Create Plan - Agent Manager';
    } else if (plan) {
      document.title = `Edit ${plan.title} - Agent Manager`;
    }
    return () => {
      document.title = 'Agent Manager';
    };
  }, [mode, plan]);

  // Handle success - navigate back to plans list or plan detail
  const handleSuccess = () => {
    if (mode === 'create') {
      // Navigate to plans list after creating
      navigate('/plans');
    } else if (planId) {
      // Navigate to plan detail after editing
      navigate(`/plans/${planId}`);
    }
  };

  // Handle cancel - navigate back
  const handleCancel = () => {
    if (mode === 'create') {
      navigate('/plans');
    } else if (planId) {
      navigate(`/plans/${planId}`);
    }
  };

  // Error state - let error boundary handle it
  if (isError) {
    throw error;
  }

  // Loading state for edit mode
  if (isEditMode && isLoading) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-3xl">
        {/* Breadcrumbs skeleton */}
        <div className="mb-6">
          <SkeletonText lines={1} className="w-48" />
        </div>

        {/* Header skeleton */}
        <div className="mb-6">
          <SkeletonText lines={1} className="w-64 mb-2" />
          <SkeletonText lines={1} className="w-96" />
        </div>

        {/* Form skeleton */}
        <div className="h-96">
          <SkeletonCard />
        </div>
      </div>
    );
  }

  // Plan not found in edit mode
  if (isEditMode && !plan) {
    throw new Error('Plan not found');
  }

  const pageTitle = mode === 'create' ? 'Create Plan' : 'Edit Plan';
  const breadcrumbText = mode === 'create' ? 'New Plan' : (plan?.title ?? '');

  return (
    <div className="container mx-auto px-4 py-8 max-w-3xl">
      {/* Breadcrumbs */}
      <nav className="mb-6" aria-label="Breadcrumb">
        <ol className="flex items-center gap-2 text-sm text-gray-600">
          <li>
            <Link to="/plans" className="hover:text-gray-900 hover:underline">
              Plans
            </Link>
          </li>
          {isEditMode && plan && (
            <>
              <li aria-hidden="true">/</li>
              <li>
                <Link
                  to={`/plans/${plan.id}`}
                  className="hover:text-gray-900 hover:underline truncate max-w-xs"
                >
                  {plan.title}
                </Link>
              </li>
            </>
          )}
          <li aria-hidden="true">/</li>
          <li className="text-gray-900 font-medium truncate max-w-md">
            {breadcrumbText}
          </li>
        </ol>
      </nav>

      {/* Page Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">{pageTitle}</h1>
        <p className="text-gray-600">
          {mode === 'create'
            ? 'Create a new execution plan with epics and work items.'
            : 'Update the plan title and description.'}
        </p>
      </div>

      {/* Form */}
      <div className="bg-white border border-gray-200 rounded-lg p-6">
        <PlanForm
          {...(isEditMode && plan
            ? {
                mode,
                initialData: plan,
                onSuccess: handleSuccess,
                onCancel: handleCancel,
              }
            : { mode, onSuccess: handleSuccess, onCancel: handleCancel })}
        />
      </div>
    </div>
  );
}
