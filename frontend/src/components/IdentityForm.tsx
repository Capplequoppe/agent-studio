import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

/**
 * Validation schema for identity form
 */
const identitySchema = z.object({
  name: z
    .string()
    .min(1, 'Name is required')
    .max(100, 'Name must be less than 100 characters'),
  description: z
    .string()
    .max(500, 'Description must be less than 500 characters')
    .optional(),
  model: z.string().min(1, 'Model is required'),
  systemPrompt: z.string().min(1, 'System prompt is required'),
});

type IdentityFormData = z.infer<typeof identitySchema>;

interface Props {
  onSubmit: (data: IdentityFormData) => void | Promise<void>;
  defaultValues?: Partial<IdentityFormData>;
  isLoading?: boolean;
}

/**
 * Form component for creating/editing identities
 *
 * Uses React Hook Form for form state management and Zod for validation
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
    resolver: zodResolver(identitySchema),
    defaultValues,
  });

  const isDisabled = isLoading || isSubmitting;

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div>
        <label
          htmlFor="name"
          className="block text-sm font-medium text-gray-700"
        >
          Name
        </label>
        <input
          {...register('name')}
          id="name"
          type="text"
          disabled={isDisabled}
          className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
        />
        {errors.name && (
          <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>
        )}
      </div>

      <div>
        <label
          htmlFor="description"
          className="block text-sm font-medium text-gray-700"
        >
          Description
        </label>
        <textarea
          {...register('description')}
          id="description"
          rows={3}
          disabled={isDisabled}
          className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
        />
        {errors.description && (
          <p className="mt-1 text-sm text-red-600">
            {errors.description.message}
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor="model"
          className="block text-sm font-medium text-gray-700"
        >
          Model
        </label>
        <select
          {...register('model')}
          id="model"
          disabled={isDisabled}
          className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
        >
          <option value="">Select a model</option>
          <option value="claude-3-5-sonnet-20241022">
            Claude 3.5 Sonnet (Latest)
          </option>
          <option value="claude-3-opus-20240229">Claude 3 Opus</option>
          <option value="claude-3-haiku-20240307">Claude 3 Haiku</option>
        </select>
        {errors.model && (
          <p className="mt-1 text-sm text-red-600">{errors.model.message}</p>
        )}
      </div>

      <div>
        <label
          htmlFor="systemPrompt"
          className="block text-sm font-medium text-gray-700"
        >
          System Prompt
        </label>
        <textarea
          {...register('systemPrompt')}
          id="systemPrompt"
          rows={5}
          disabled={isDisabled}
          className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 font-mono text-sm"
        />
        {errors.systemPrompt && (
          <p className="mt-1 text-sm text-red-600">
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
