import { useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useCreatePlan, useUpdatePlan } from '../../api/hooks/usePlans';
import type { Plan } from '../../api/types';

/**
 * Zod schema for plan form validation
 */
const planFormSchema = z.object({
  title: z
    .string()
    .min(1, 'Title is required')
    .max(200, 'Title must be 200 characters or less')
    .trim(),
  description: z
    .string()
    .min(1, 'Description is required')
    .max(2000, 'Description must be 2000 characters or less')
    .trim(),
});

type PlanFormData = z.infer<typeof planFormSchema>;

export interface PlanFormProps {
  mode: 'create' | 'edit';
  initialData?: Plan;
  onSuccess?: () => void;
  onCancel?: () => void;
}

/**
 * Plan Form Component
 *
 * Reusable form for creating and editing plans.
 * Features:
 * - Client-side validation with Zod schema
 * - React Hook Form for form state management
 * - Accessibility (ARIA attributes, focus management)
 * - Keyboard shortcuts (Enter to submit, Esc to cancel)
 * - Character count display
 * - Loading states
 * - Error handling
 * - Pre-fill for edit mode
 */
export function PlanForm({
  mode,
  initialData,
  onSuccess,
  onCancel,
}: PlanFormProps) {
  const createMutation = useCreatePlan();
  const updateMutation = useUpdatePlan(initialData?.id ?? '');

  const titleInputRef = useRef<HTMLInputElement>(null);

  // Initialize form without resolver (manual validation)
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting, isDirty },
    setError,
  } = useForm<PlanFormData>({
    mode: 'onSubmit',
    defaultValues: {
      title: initialData?.title ?? '',
      description: initialData?.description ?? '',
    },
  });

  // Watch field values for character count
  const titleValue = watch('title');
  const descriptionValue = watch('description');

  // Focus first error field on validation failure
  useEffect(() => {
    if (errors.title) {
      titleInputRef.current?.focus();
    }
  }, [errors.title]);

  // Handle Esc key to cancel
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && onCancel) {
        e.preventDefault();
        // Warn if form has unsaved changes
        if (isDirty) {
          const confirmClose = window.confirm(
            'You have unsaved changes. Are you sure you want to close?',
          );
          if (confirmClose) {
            onCancel();
          }
        } else {
          onCancel();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onCancel, isDirty]);

  // Submit handler with manual Zod validation
  const onSubmit = async (data: PlanFormData) => {
    // Validate with Zod schema
    const result = planFormSchema.safeParse(data);

    if (!result.success) {
      // Set field errors from Zod validation
      const fieldErrors = result.error.flatten().fieldErrors;

      if (fieldErrors.title?.[0]) {
        setError('title', { message: fieldErrors.title[0] });
      }

      if (fieldErrors.description?.[0]) {
        setError('description', { message: fieldErrors.description[0] });
      }

      return;
    }

    // Data is valid, submit to API
    try {
      if (mode === 'create') {
        await createMutation.mutateAsync(result.data);
      } else if (initialData) {
        await updateMutation.mutateAsync(result.data);
      }

      // Call success callback (close modal, navigate, etc.)
      onSuccess?.();
    } catch (error) {
      // Handle API errors
      if (error instanceof Error) {
        // Map specific error codes to field errors
        if (
          error.message.includes('duplicate') ||
          error.message.includes('exists')
        ) {
          setError('title', {
            message: 'A plan with this title already exists',
          });
        } else {
          // Generic error - mutation hook already shows toast
          console.error('Failed to save plan:', error);
        }
      }
    }
  };

  const isLoading =
    isSubmitting || createMutation.isPending || updateMutation.isPending;

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="space-y-6"
      noValidate
      aria-label={mode === 'create' ? 'Create plan form' : 'Edit plan form'}
    >
      {/* Title Field */}
      <div>
        <label
          htmlFor="plan-title"
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          Title{' '}
          <span className="text-red-600" aria-label="required">
            *
          </span>
        </label>
        <input
          id="plan-title"
          type="text"
          {...register('title')}
          ref={titleInputRef}
          aria-required="true"
          aria-invalid={!!errors.title}
          aria-describedby={
            errors.title ? 'title-error title-count' : 'title-count'
          }
          disabled={isLoading}
          className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 ${
            errors.title
              ? 'border-red-500 focus:ring-red-500'
              : 'border-gray-300 focus:ring-blue-500'
          } disabled:bg-gray-100 disabled:cursor-not-allowed`}
          placeholder="Enter plan title"
        />

        {/* Character Count */}
        <div
          id="title-count"
          className="flex items-center justify-between mt-1"
          aria-live="polite"
          aria-atomic="true"
        >
          <span className="text-xs text-gray-500">
            {titleValue?.length ?? 0} / 200 characters
          </span>
        </div>

        {/* Error Message */}
        {errors.title && (
          <div
            id="title-error"
            role="alert"
            className="mt-1 text-sm text-red-600"
          >
            {errors.title.message}
          </div>
        )}
      </div>

      {/* Description Field */}
      <div>
        <label
          htmlFor="plan-description"
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          Description{' '}
          <span className="text-red-600" aria-label="required">
            *
          </span>
        </label>
        <textarea
          id="plan-description"
          {...register('description')}
          rows={6}
          aria-required="true"
          aria-invalid={!!errors.description}
          aria-describedby={
            errors.description
              ? 'description-error description-count'
              : 'description-count'
          }
          disabled={isLoading}
          className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 resize-y ${
            errors.description
              ? 'border-red-500 focus:ring-red-500'
              : 'border-gray-300 focus:ring-blue-500'
          } disabled:bg-gray-100 disabled:cursor-not-allowed`}
          placeholder="Enter plan description"
        />

        {/* Character Count */}
        <div
          id="description-count"
          className="flex items-center justify-between mt-1"
          aria-live="polite"
          aria-atomic="true"
        >
          <span className="text-xs text-gray-500">
            {descriptionValue?.length ?? 0} / 2000 characters
          </span>
        </div>

        {/* Error Message */}
        {errors.description && (
          <div
            id="description-error"
            role="alert"
            className="mt-1 text-sm text-red-600"
          >
            {errors.description.message}
          </div>
        )}
      </div>

      {/* Form Actions */}
      <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-200">
        {onCancel && (
          <button
            type="button"
            onClick={() => {
              // Warn if form has unsaved changes
              if (isDirty) {
                const confirmClose = window.confirm(
                  'You have unsaved changes. Are you sure you want to cancel?',
                );
                if (confirmClose) {
                  onCancel();
                }
              } else {
                onCancel();
              }
            }}
            disabled={isLoading}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            aria-label="Cancel"
          >
            Cancel
          </button>
        )}

        <button
          type="submit"
          disabled={isLoading}
          className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          aria-label={mode === 'create' ? 'Create plan' : 'Update plan'}
        >
          {isLoading && (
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
          {isLoading
            ? mode === 'create'
              ? 'Creating...'
              : 'Updating...'
            : mode === 'create'
              ? 'Create Plan'
              : 'Update Plan'}
        </button>
      </div>
    </form>
  );
}
