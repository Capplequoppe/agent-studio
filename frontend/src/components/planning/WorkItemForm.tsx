import { useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import {
  useCreateWorkItem,
  useUpdateWorkItem,
} from '../../api/hooks/useWorkItems';
import type { Epic, WorkItem } from '../../api/types';
import { WorkItemPriority, WorkItemStatus } from '../../api/types';
import { AcceptanceCriteriaEditor } from './AcceptanceCriteriaEditor';
import { MarkdownEditor } from './MarkdownEditor';

/**
 * Zod schema for work item form validation
 */
const workItemFormSchema = z.object({
  title: z
    .string()
    .min(1, 'Title is required')
    .max(200, 'Title must be 200 characters or less')
    .trim(),
  epicId: z.string().min(1, 'Epic is required'),
  priority: z.enum(['low', 'medium', 'high', 'critical']),
  status: z
    .enum([
      'draft',
      'ready',
      'in_progress',
      'blocked',
      'completed',
      'failed',
      'cancelled',
    ])
    .optional(),
  body: z.string().min(1, 'Body is required').trim(),
  acceptanceCriteria: z
    .array(z.string())
    .min(1, 'At least one acceptance criterion is required'),
  // Template metadata (execution-plan template)
  files: z.array(z.string()).optional(),
  testCases: z.string().optional(),
  additionalNotes: z.string().optional(),
  architectureNotes: z.string().optional(),
});

type WorkItemFormData = z.infer<typeof workItemFormSchema>;

export interface WorkItemFormProps {
  mode: 'create' | 'edit';
  planId: string;
  initialData?: WorkItem;
  availableEpics: Epic[];
  templateType?: 'generic' | 'execution-plan';
  onSuccess?: () => void;
  onCancel?: () => void;
}

/**
 * Work Item Form Component
 *
 * Comprehensive form for creating and editing work items.
 * Features:
 * - All work item fields (title, epic, priority, body, acceptance criteria)
 * - Template-specific metadata (execution-plan: files, testCases, notes)
 * - Markdown editor with preview
 * - Acceptance criteria dynamic list
 * - Client-side validation with Zod schema
 * - React Hook Form for form state management
 * - Dirty form detection with unsaved changes warning
 * - Mobile responsive layout
 * - Accessibility (ARIA attributes, focus management)
 * - Loading states
 *
 * Follows DDD and Clean Architecture:
 * - Form is presentation component
 * - Validation logic extracted to Zod schema
 * - Sub-components for complex fields (MarkdownEditor, AcceptanceCriteriaEditor)
 * - Delegates data mutations to hooks
 *
 * Follows SOLID principles:
 * - SRP: Form handles UI, sub-components handle specific fields
 * - OCP: Easy to add new fields without changing structure
 * - DIP: Depends on hook interfaces, not concrete implementations
 */
export function WorkItemForm({
  mode,
  planId,
  initialData,
  availableEpics,
  templateType = 'execution-plan',
  onSuccess,
  onCancel,
}: WorkItemFormProps) {
  const createMutation = useCreateWorkItem(planId);
  const updateMutation = useUpdateWorkItem(planId, initialData?.id ?? '');

  // Extract template metadata from initialData if present
  const initialMetadata = initialData?.metadata as
    | {
        files?: string[];
        testCases?: string;
        additionalNotes?: string;
        architectureNotes?: string;
      }
    | undefined;

  // Initialize form
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    setFocus,
    formState: { errors, isSubmitting, isDirty },
    setError,
  } = useForm<WorkItemFormData>({
    mode: 'onSubmit',
    defaultValues: {
      title: initialData?.title ?? '',
      epicId: initialData?.epicId ?? '',
      priority: initialData?.priority ?? WorkItemPriority.Medium,
      status: initialData?.status ?? WorkItemStatus.Ready,
      body: initialData?.body ?? '',
      acceptanceCriteria: initialData?.acceptanceCriteria
        ? [...initialData.acceptanceCriteria]
        : [],
      // Template metadata
      files: initialMetadata?.files ?? [],
      testCases: initialMetadata?.testCases ?? '',
      additionalNotes: initialMetadata?.additionalNotes ?? '',
      architectureNotes: initialMetadata?.architectureNotes ?? '',
    },
  });

  // Watch field values for controlled components
  const titleValue = watch('title');
  const bodyValue = watch('body');
  const criteriaValue = watch('acceptanceCriteria');
  const filesValue = watch('files');

  // Focus first error field on validation failure
  useEffect(() => {
    if (errors.title) {
      setFocus('title');
    }
  }, [errors.title, setFocus]);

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
  const onSubmit = async (data: WorkItemFormData) => {
    // Validate with Zod schema
    const result = workItemFormSchema.safeParse(data);

    if (!result.success) {
      // Set field errors from Zod validation
      const fieldErrors = result.error.flatten().fieldErrors;

      if (fieldErrors.title?.[0]) {
        setError('title', { message: fieldErrors.title[0] });
      }
      if (fieldErrors.epicId?.[0]) {
        setError('epicId', { message: fieldErrors.epicId[0] });
      }
      if (fieldErrors.priority?.[0]) {
        setError('priority', { message: fieldErrors.priority[0] });
      }
      if (fieldErrors.body?.[0]) {
        setError('body', { message: fieldErrors.body[0] });
      }
      if (fieldErrors.acceptanceCriteria?.[0]) {
        setError('acceptanceCriteria', {
          message: fieldErrors.acceptanceCriteria[0],
        });
      }

      return;
    }

    // Build input object conditionally (exactOptionalPropertyTypes compliance)
    const validData = result.data;
    const input = {
      title: validData.title,
      body: validData.body,
      ...(validData.epicId && { epicId: validData.epicId }),
      ...(validData.priority && {
        priority: validData.priority as WorkItemPriority,
      }),
      acceptanceCriteria: validData.acceptanceCriteria,
    };

    // Add template metadata if execution-plan template
    if (templateType === 'execution-plan') {
      const metadata: Record<string, unknown> = {};
      if (validData.files && validData.files.length > 0) {
        metadata.files = validData.files;
      }
      if (validData.testCases) {
        metadata.testCases = validData.testCases;
      }
      if (validData.additionalNotes) {
        metadata.additionalNotes = validData.additionalNotes;
      }
      if (validData.architectureNotes) {
        metadata.architectureNotes = validData.architectureNotes;
      }
      if (Object.keys(metadata).length > 0) {
        Object.assign(input, { metadata });
      }
    }

    // Add status for edit mode
    if (mode === 'edit' && validData.status) {
      Object.assign(input, { status: validData.status });
    }

    // Submit to API
    try {
      if (mode === 'create') {
        await createMutation.mutateAsync(input);
      } else {
        await updateMutation.mutateAsync(input);
      }

      // Call success callback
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
            message: 'A work item with this title already exists',
          });
        } else {
          // Generic error - mutation hook already shows toast
          console.error('Failed to save work item:', error);
        }
      }
    }
  };

  const isLoading =
    isSubmitting || createMutation.isPending || updateMutation.isPending;

  // Memoize priority options
  const priorityOptions = useMemo(
    () => [
      { value: WorkItemPriority.Low, label: 'Low' },
      { value: WorkItemPriority.Medium, label: 'Medium' },
      { value: WorkItemPriority.High, label: 'High' },
      { value: WorkItemPriority.Critical, label: 'Critical' },
    ],
    [],
  );

  // Memoize status options (edit mode only)
  const statusOptions = useMemo(
    () => [
      { value: WorkItemStatus.Ready, label: 'Ready' },
      { value: WorkItemStatus.InProgress, label: 'In Progress' },
      { value: WorkItemStatus.Blocked, label: 'Blocked' },
      { value: WorkItemStatus.Completed, label: 'Completed' },
      { value: WorkItemStatus.Failed, label: 'Failed' },
    ],
    [],
  );

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="space-y-6"
      noValidate
      aria-label={
        mode === 'create' ? 'Create work item form' : 'Edit work item form'
      }
    >
      {/* Title Field */}
      <div>
        <label
          htmlFor="work-item-title"
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          Title{' '}
          <span className="text-red-600" aria-label="required">
            *
          </span>
        </label>
        <input
          id="work-item-title"
          type="text"
          {...register('title')}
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
          placeholder="Enter work item title"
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

      {/* Two-column layout for Epic and Priority (desktop) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Epic Field */}
        <div>
          <label
            htmlFor="work-item-epic"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            Epic{' '}
            <span className="text-red-600" aria-label="required">
              *
            </span>
          </label>
          <select
            id="work-item-epic"
            {...register('epicId')}
            aria-required="true"
            aria-invalid={!!errors.epicId}
            aria-describedby={errors.epicId ? 'epic-error' : undefined}
            disabled={isLoading}
            className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 ${
              errors.epicId
                ? 'border-red-500 focus:ring-red-500'
                : 'border-gray-300 focus:ring-blue-500'
            } disabled:bg-gray-100 disabled:cursor-not-allowed`}
          >
            <option value="">Select an epic</option>
            {availableEpics.map((epic) => (
              <option key={epic.id} value={epic.id}>
                {epic.title}
              </option>
            ))}
          </select>

          {/* Error Message */}
          {errors.epicId && (
            <div
              id="epic-error"
              role="alert"
              className="mt-1 text-sm text-red-600"
            >
              {errors.epicId.message}
            </div>
          )}
        </div>

        {/* Priority Field */}
        <div>
          <legend
            id="priority-label"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            Priority{' '}
            <span className="text-red-600" aria-label="required">
              *
            </span>
          </legend>
          <fieldset
            aria-labelledby="priority-label"
            className="grid grid-cols-2 gap-2"
          >
            {priorityOptions.map((option) => (
              <label
                key={option.value}
                className={`flex items-center justify-center px-3 py-2 border rounded-md cursor-pointer transition-colors ${
                  watch('priority') === option.value
                    ? 'border-blue-600 bg-blue-50 text-blue-800'
                    : 'border-gray-300 hover:border-gray-400'
                } ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <input
                  type="radio"
                  {...register('priority')}
                  value={option.value}
                  disabled={isLoading}
                  className="sr-only"
                  aria-label={option.label}
                />
                <span className="text-sm font-medium">{option.label}</span>
              </label>
            ))}
          </fieldset>

          {/* Error Message */}
          {errors.priority && (
            <div role="alert" className="mt-1 text-sm text-red-600">
              {errors.priority.message}
            </div>
          )}
        </div>
      </div>

      {/* Status Field (Edit mode only) */}
      {mode === 'edit' && (
        <div>
          <label
            htmlFor="work-item-status"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            Status
          </label>
          <select
            id="work-item-status"
            {...register('status')}
            disabled={isLoading}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
          >
            {statusOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Body Field (Markdown Editor) */}
      <MarkdownEditor
        value={bodyValue ?? ''}
        onChange={(value) => setValue('body', value, { shouldDirty: true })}
        disabled={isLoading}
        {...(errors.body?.message && { error: errors.body.message })}
        required
        rows={12}
      />

      {/* Acceptance Criteria */}
      <AcceptanceCriteriaEditor
        criteria={criteriaValue ?? []}
        onChange={(criteria) =>
          setValue('acceptanceCriteria', criteria, { shouldDirty: true })
        }
        disabled={isLoading}
        {...(errors.acceptanceCriteria?.message && {
          error: errors.acceptanceCriteria.message,
        })}
      />

      {/* Template Metadata (Execution Plan template only) */}
      {templateType === 'execution-plan' && (
        <div className="border-t border-gray-200 pt-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Execution Plan Metadata
            <span className="ml-2 text-sm font-normal text-gray-500">
              (optional)
            </span>
          </h3>

          {/* Files Field */}
          <div className="mb-6">
            <label
              htmlFor="work-item-files"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Files
            </label>
            <div className="space-y-2">
              {filesValue?.map((file, index) => (
                <div key={`${file}-${index}`} className="flex gap-2">
                  <input
                    type="text"
                    value={file}
                    onChange={(e) => {
                      const newFiles = [...(filesValue ?? [])];
                      newFiles[index] = e.target.value;
                      setValue('files', newFiles, { shouldDirty: true });
                    }}
                    disabled={isLoading}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
                    placeholder="path/to/file.ts"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const newFiles = filesValue?.filter(
                        (_, i) => i !== index,
                      );
                      setValue('files', newFiles, { shouldDirty: true });
                    }}
                    disabled={isLoading}
                    className="px-3 py-2 text-sm font-medium text-red-600 hover:text-red-800 disabled:opacity-50 disabled:cursor-not-allowed"
                    aria-label={`Remove file ${index + 1}`}
                  >
                    Remove
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => {
                  setValue('files', [...(filesValue ?? []), ''], {
                    shouldDirty: true,
                  });
                }}
                disabled={isLoading}
                className="px-3 py-2 text-sm font-medium text-blue-600 hover:text-blue-800 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                + Add File
              </button>
            </div>
            <p className="mt-1 text-xs text-gray-500">
              List of files to be created or modified
            </p>
          </div>

          {/* Test Cases Field */}
          <div className="mb-6">
            <label
              htmlFor="work-item-test-cases"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Test Cases
            </label>
            <textarea
              id="work-item-test-cases"
              {...register('testCases')}
              rows={4}
              disabled={isLoading}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 resize-y disabled:bg-gray-100 disabled:cursor-not-allowed"
              placeholder="Describe test cases for this work item..."
            />
          </div>

          {/* Additional Notes Field */}
          <div className="mb-6">
            <label
              htmlFor="work-item-additional-notes"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Additional Notes
            </label>
            <textarea
              id="work-item-additional-notes"
              {...register('additionalNotes')}
              rows={4}
              disabled={isLoading}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 resize-y disabled:bg-gray-100 disabled:cursor-not-allowed"
              placeholder="Any additional notes or context..."
            />
          </div>

          {/* Architecture Notes Field */}
          <div className="mb-6">
            <label
              htmlFor="work-item-architecture-notes"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Architecture Notes
            </label>
            <textarea
              id="work-item-architecture-notes"
              {...register('architectureNotes')}
              rows={4}
              disabled={isLoading}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 resize-y disabled:bg-gray-100 disabled:cursor-not-allowed"
              placeholder="Architecture decisions, patterns, or constraints..."
            />
          </div>
        </div>
      )}

      {/* Form Actions */}
      <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-3 pt-4 border-t border-gray-200">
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
            className="w-full sm:w-auto px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            aria-label="Cancel"
          >
            Cancel
          </button>
        )}

        <button
          type="submit"
          disabled={isLoading}
          className="w-full sm:w-auto px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          aria-label={
            mode === 'create' ? 'Create work item' : 'Update work item'
          }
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
              ? 'Create Work Item'
              : 'Update Work Item'}
        </button>
      </div>
    </form>
  );
}
