import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Identity } from '../../types';
import { cacheKeys } from '../cache-keys';
import { identitiesApi } from '../client';

/**
 * Fetch all identities
 */
export function useIdentities() {
  return useQuery({
    queryKey: cacheKeys.identities.all,
    queryFn: () => identitiesApi.getAll(),
  });
}

/**
 * Fetch single identity
 */
export function useIdentity(id: string) {
  return useQuery({
    queryKey: cacheKeys.identities.detail(id),
    queryFn: () => identitiesApi.getById(id),
    enabled: !!id, // Only fetch if id exists
  });
}

/**
 * Create identity with optimistic update
 */
export function useCreateIdentity() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: Omit<Identity, 'id' | 'createdAt' | 'updatedAt'>) =>
      identitiesApi.create(data),

    onMutate: async (newIdentity) => {
      // Cancel outgoing refetches to prevent overwriting optimistic update
      await queryClient.cancelQueries({ queryKey: cacheKeys.identities.all });

      // Snapshot previous value
      const previousIdentities = queryClient.getQueryData<Identity[]>(
        cacheKeys.identities.all,
      );

      // Optimistically update to new value
      queryClient.setQueryData<Identity[]>(
        cacheKeys.identities.all,
        (old = []) => [
          {
            ...newIdentity,
            id: 'temp-id',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          } as Identity,
          ...old,
        ],
      );

      return { previousIdentities };
    },

    onError: (_err, _newIdentity, context) => {
      // Rollback on error
      if (context?.previousIdentities) {
        queryClient.setQueryData(
          cacheKeys.identities.all,
          context.previousIdentities,
        );
      }
    },

    onSettled: () => {
      // Refetch after mutation (success or error)
      queryClient.invalidateQueries({ queryKey: cacheKeys.identities.all });
    },
  });
}

/**
 * Update identity with optimistic update
 */
export function useUpdateIdentity(identityId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: Partial<Identity>) =>
      identitiesApi.update(identityId, data),

    onMutate: async (updatedFields) => {
      await queryClient.cancelQueries({
        queryKey: cacheKeys.identities.detail(identityId),
      });

      const previousIdentity = queryClient.getQueryData<Identity>(
        cacheKeys.identities.detail(identityId),
      );

      queryClient.setQueryData<Identity>(
        cacheKeys.identities.detail(identityId),
        (old) =>
          old
            ? {
                ...old,
                ...updatedFields,
                updatedAt: new Date().toISOString(),
              }
            : old,
      );

      return { previousIdentity };
    },

    onError: (_err, _data, context) => {
      if (context?.previousIdentity) {
        queryClient.setQueryData(
          cacheKeys.identities.detail(identityId),
          context.previousIdentity,
        );
      }
    },

    onSettled: () => {
      queryClient.invalidateQueries({
        queryKey: cacheKeys.identities.detail(identityId),
      });
      queryClient.invalidateQueries({ queryKey: cacheKeys.identities.all });
    },
  });
}

/**
 * Delete identity
 */
export function useDeleteIdentity() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (identityId: string) => identitiesApi.delete(identityId),

    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: cacheKeys.identities.all });
    },
  });
}
