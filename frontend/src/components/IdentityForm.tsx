import { useForm } from 'react-hook-form';

interface IdentityFormData {
  name: string;
  description?: string;
  model: string;
  systemPrompt: string;
}

interface Props {
  onSubmit: (data: IdentityFormData) => void | Promise<void>;
  defaultValues?: Partial<IdentityFormData>;
  isLoading?: boolean;
}

/**
 * Form component for creating/editing identities
 *
 * Uses React Hook Form for form state management
 *
 * @example
 * ```tsx
 * function CreateIdentityModal() {
 *   const createIdentity = useCreateIdentity();
 *
 *   return (
 *     <IdentityForm
 *       onSubmit={(data) => createIdentity.mutate(data)}
 *       isLoading={createIdentity.isPending}
 *     />
 *   );
 * }
 * ```
 */
export function IdentityForm({ onSubmit, defaultValues, isLoading }: Props) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<IdentityFormData>({
    ...(defaultValues ? { defaultValues } : {}),
  });

  const isDisabled = isLoading || isSubmitting;

  const handleFormSubmit = (data: IdentityFormData) => {
    // Validate required fields
    if (!data.name || !data.model || !data.systemPrompt) {
      return;
    }
    onSubmit(data);
  };

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
      <div>
        <label
          htmlFor="name"
          className="block text-sm font-medium text-gray-700"
        >
          Name{' '}
          <span className="text-red-600" aria-label="required">
            *
          </span>
        </label>
        <input
          {...register('name', {
            required: 'Name is required',
            maxLength: {
              value: 100,
              message: 'Name must be less than 100 characters',
            },
          })}
          id="name"
          type="text"
          disabled={isDisabled}
          aria-required="true"
          aria-invalid={!!errors.name}
          aria-describedby={errors.name ? 'name-error' : undefined}
          className={`mt-1 block w-full rounded-md shadow-sm focus:outline-none focus:ring-2 ${
            errors.name
              ? 'border-red-500 focus:ring-red-500'
              : 'border-gray-300 focus:ring-blue-500'
          } disabled:bg-gray-100 disabled:cursor-not-allowed`}
        />
        {errors.name && (
          <p id="name-error" role="alert" className="mt-1 text-sm text-red-600">
            {errors.name.message}
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor="description"
          className="block text-sm font-medium text-gray-700"
        >
          Description <span className="text-xs text-gray-500">(optional)</span>
        </label>
        <textarea
          {...register('description', {
            maxLength: {
              value: 500,
              message: 'Description must be less than 500 characters',
            },
          })}
          id="description"
          rows={3}
          disabled={isDisabled}
          aria-invalid={!!errors.description}
          aria-describedby={
            errors.description ? 'description-error' : undefined
          }
          className={`mt-1 block w-full rounded-md shadow-sm focus:outline-none focus:ring-2 resize-y ${
            errors.description
              ? 'border-red-500 focus:ring-red-500'
              : 'border-gray-300 focus:ring-blue-500'
          } disabled:bg-gray-100 disabled:cursor-not-allowed`}
        />
        {errors.description && (
          <p
            id="description-error"
            role="alert"
            className="mt-1 text-sm text-red-600"
          >
            {errors.description.message}
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor="model"
          className="block text-sm font-medium text-gray-700"
        >
          Model{' '}
          <span className="text-red-600" aria-label="required">
            *
          </span>
        </label>
        <select
          {...register('model', { required: 'Model is required' })}
          id="model"
          disabled={isDisabled}
          aria-required="true"
          aria-invalid={!!errors.model}
          aria-describedby={errors.model ? 'model-error' : undefined}
          className={`mt-1 block w-full rounded-md shadow-sm focus:outline-none focus:ring-2 ${
            errors.model
              ? 'border-red-500 focus:ring-red-500'
              : 'border-gray-300 focus:ring-blue-500'
          } disabled:bg-gray-100 disabled:cursor-not-allowed`}
        >
          <option value="">Select a model</option>
          <option value="claude-3-5-sonnet-20241022">
            Claude 3.5 Sonnet (Latest)
          </option>
          <option value="claude-3-opus-20240229">Claude 3 Opus</option>
          <option value="claude-3-haiku-20240307">Claude 3 Haiku</option>
        </select>
        {errors.model && (
          <p
            id="model-error"
            role="alert"
            className="mt-1 text-sm text-red-600"
          >
            {errors.model.message}
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor="systemPrompt"
          className="block text-sm font-medium text-gray-700"
        >
          System Prompt{' '}
          <span className="text-red-600" aria-label="required">
            *
          </span>
        </label>
        <textarea
          {...register('systemPrompt', {
            required: 'System prompt is required',
          })}
          id="systemPrompt"
          rows={5}
          disabled={isDisabled}
          aria-required="true"
          aria-invalid={!!errors.systemPrompt}
          aria-describedby={
            errors.systemPrompt ? 'systemPrompt-error' : undefined
          }
          className={`mt-1 block w-full rounded-md shadow-sm focus:outline-none focus:ring-2 resize-y font-mono text-sm ${
            errors.systemPrompt
              ? 'border-red-500 focus:ring-red-500'
              : 'border-gray-300 focus:ring-blue-500'
          } disabled:bg-gray-100 disabled:cursor-not-allowed`}
        />
        {errors.systemPrompt && (
          <p
            id="systemPrompt-error"
            role="alert"
            className="mt-1 text-sm text-red-600"
          >
            {errors.systemPrompt.message}
          </p>
        )}
      </div>

      <div className="flex justify-end gap-2">
        <button
          type="submit"
          disabled={isDisabled}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
        >
          {isSubmitting || isLoading ? 'Saving...' : 'Save'}
        </button>
      </div>
    </form>
  );
}
