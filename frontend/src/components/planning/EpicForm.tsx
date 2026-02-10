import { useEffect, useMemo, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useCreateEpic, useUpdateEpic } from '../../api/hooks/useEpics';
import type { Epic } from '../../api/types';

/**
 * Epic status enum
 * Note: Currently not in Epic model, but specified in task requirements
 * for future enhancement when backend adds status field
 */
export enum EpicStatus {
  Draft = 'draft',
  Active = 'active',
  Completed = 'completed',
  Cancelled = 'cancelled',
}

/**
 * Zod schema for epic form validation
 */
const epicFormSchema = z.object({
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
  order: z
    .number({ message: 'Order must be a number' })
    .int('Order must be an integer')
    .positive('Order must be positive'),
  parentEpicId: z.string().optional(),
  status: z.enum(['draft', 'active', 'completed', 'cancelled']).optional(),
});

type EpicFormData = z.infer<typeof epicFormSchema>;

export interface EpicFormProps {
  mode: 'create' | 'edit';
  planId: string;
  initialData?: Epic;
  availableEpics: Epic[];
  onSuccess?: () => void;
  onCancel?: () => void;
}

/**
 * Get all descendant epic IDs for circular reference prevention
 */
function getDescendantIds(epicId: string, allEpics: Epic[]): string[] {
  const children = allEpics.filter((e) => e.parentEpicId === epicId);
  const descendants = children.map((c) => c.id);
  for (const child of children) {
    descendants.push(...getDescendantIds(child.id, allEpics));
  }
  return descendants;
}

/**
 * Epic Form Component
 *
 * Reusable form for creating and editing epics.
 * Features:
 * - Client-side validation with Zod schema
 * - React Hook Form for form state management
 * - Circular reference prevention (can't select self or descendants as parent)
 * - Order auto-suggestion (max(epics.order) + 1)
 * - Accessibility (ARIA attributes, focus management)
 * - Keyboard shortcuts (Enter to submit, Esc to cancel)
 * - Character count display
 * - Loading states
 * - Error handling
 * - Pre-fill for edit mode
 * - Status field (edit mode only, future enhancement)
 */
export function EpicForm({
  mode,
  planId,
  initialData,
  availableEpics,
  onSuccess,
  onCancel,
}: EpicFormProps) {
  const createMutation = useCreateEpic(planId);
  const updateMutation = useUpdateEpic(planId);

  const titleInputRef = useRef<HTMLInputElement>(null);

  // Calculate suggested order number
  const suggestedOrder = useMemo(() => {
    if (mode === 'edit' && initialData) return initialData.order;
    const maxOrder = Math.max(0, ...availableEpics.map((e) => e.order));
    return maxOrder + 1;
  }, [mode, initialData, availableEpics]);

  // Filter selectable parent epics (prevent circular references)
  const selectableEpics = useMemo(() => {
    if (mode === 'edit' && initialData) {
      // Can't select self or descendants
      const descendantIds = getDescendantIds(initialData.id, availableEpics);
      return availableEpics.filter(
        (epic) =>
          epic.id !== initialData.id && !descendantIds.includes(epic.id),
      );
    }
    return availableEpics;
  }, [mode, initialData, availableEpics]);

  // Initialize form without resolver (manual validation)
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting, isDirty },
    setError,
  } = useForm<EpicFormData>({
    mode: 'onSubmit',
    defaultValues: {
      title: initialData?.title ?? '',
      description: initialData?.description ?? '',
      order: suggestedOrder,
      parentEpicId: initialData?.parentEpicId ?? '',
      // Status field commented out until backend supports it
      // status: initialData?.status ?? 'draft',
    },
  });

  // Watch field values for character count
  const titleValue = watch('title');
  const descriptionValue = watch('description');
  const orderValue = watch('order');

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
  const onSubmit = async (data: EpicFormData) => {
    // Validate with Zod schema
    const result = epicFormSchema.safeParse(data);

    if (!result.success) {
      // Set field errors from Zod validation
      const fieldErrors = result.error.flatten().fieldErrors;

      if (fieldErrors.title?.[0]) {
        setError('title', { message: fieldErrors.title[0] });
      }

      if (fieldErrors.description?.[0]) {
        setError('description', { message: fieldErrors.description[0] });
      }

      if (fieldErrors.order?.[0]) {
        setError('order', { message: fieldErrors.order[0] });
      }

      return;
    }

    // Build input object conditionally (exactOptionalPropertyTypes compliance)
    const validData = result.data;
    const input = {
      title: validData.title,
      description: validData.description,
      order: validData.order,
      ...(validData.parentEpicId && { parentEpicId: validData.parentEpicId }),
      // Status field will be added when backend supports it
      // ...(validData.status && { status: validData.status }),
    };

    // Data is valid, submit to API
    try {
      if (mode === 'create') {
        await createMutation.mutateAsync(input);
      } else if (initialData) {
        await updateMutation.mutateAsync({
          epicId: initialData.id,
          data: input,
        });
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
            message: 'An epic with this title already exists',
          });
        } else if (error.message.includes('circular')) {
          setError('parentEpicId', {
            message: 'Cannot create circular parent reference',
          });
        } else {
          // Generic error - mutation hook already shows toast
          console.error('Failed to save epic:', error);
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
      aria-label={mode === 'create' ? 'Create epic form' : 'Edit epic form'}
    >
      {/* Title Field */}
      <div>
        <label
          htmlFor="epic-title"
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          Title{' '}
          <span className="text-red-600" aria-label="required">
            *
          </span>
        </label>
        <input
          id="epic-title"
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
          placeholder="Enter epic title"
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
          htmlFor="epic-description"
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          Description{' '}
          <span className="text-red-600" aria-label="required">
            *
          </span>
        </label>
        <textarea
          id="epic-description"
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
          placeholder="Enter epic description"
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

      {/* Order Field */}
      <div>
        <label
          htmlFor="epic-order"
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          Order{' '}
          <span className="text-red-600" aria-label="required">
            *
          </span>
        </label>
        <input
          id="epic-order"
          type="number"
          {...register('order', { valueAsNumber: true })}
          aria-required="true"
          aria-invalid={!!errors.order}
          aria-describedby={
            errors.order ? 'order-error order-help' : 'order-help'
          }
          disabled={isLoading}
          className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 ${
            errors.order
              ? 'border-red-500 focus:ring-red-500'
              : 'border-gray-300 focus:ring-blue-500'
          } disabled:bg-gray-100 disabled:cursor-not-allowed`}
          min="1"
          step="1"
        />

        {/* Help Text */}
        <p id="order-help" className="mt-1 text-xs text-gray-500">
          Suggested order: {suggestedOrder}
          {orderValue !== suggestedOrder &&
            orderValue &&
            ` (currently: ${orderValue})`}
        </p>

        {/* Error Message */}
        {errors.order && (
          <div
            id="order-error"
            role="alert"
            className="mt-1 text-sm text-red-600"
          >
            {errors.order.message}
          </div>
        )}
      </div>

      {/* Parent Epic Field */}
      <div>
        <label
          htmlFor="epic-parent"
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          Parent Epic <span className="text-xs text-gray-500">(optional)</span>
        </label>
        <select
          id="epic-parent"
          {...register('parentEpicId')}
          aria-describedby="parent-help"
          disabled={isLoading}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
        >
          <option value="">None (Top-level epic)</option>
          {selectableEpics.map((epic) => (
            <option key={epic.id} value={epic.id}>
              {epic.title}
            </option>
          ))}
        </select>

        <p id="parent-help" className="mt-1 text-xs text-gray-500">
          Select a parent epic to create a nested hierarchy
        </p>

        {/* Error Message */}
        {errors.parentEpicId && (
          <div
            id="parent-error"
            role="alert"
            className="mt-1 text-sm text-red-600"
          >
            {errors.parentEpicId.message}
          </div>
        )}
      </div>

      {/* Status Field (Edit mode only, future enhancement) */}
      {/* Note: Commented out until Epic model includes status field */}
      {/* {mode === 'edit' && (
        <div>
          <label
            htmlFor="epic-status"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            Status
          </label>
          <select
            id="epic-status"
            {...register('status')}
            disabled={isLoading}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
          >
            <option value="draft">Draft</option>
            <option value="active">Active</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      )} */}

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
          aria-label={mode === 'create' ? 'Create epic' : 'Update epic'}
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
              ? 'Create Epic'
              : 'Update Epic'}
        </button>
      </div>
    </form>
  );
}
