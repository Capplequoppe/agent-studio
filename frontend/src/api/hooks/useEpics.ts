import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from '../../lib/toast';
import { announceError, announceSuccess } from '../../utils/a11y/announcements';
import { cacheKeys } from '../cache-keys';
import * as epicApi from '../endpoints/epics';
import type { CreateEpicInput, Epic, UpdateEpicInput } from '../types';

/**
 * Fetch all epics for a plan
 */
export function useEpics(planId: string) {
  return useQuery({
    queryKey: cacheKeys.plans.epics(planId),
    queryFn: () => epicApi.getEpicsByPlanId(planId),
    enabled: !!planId,
    staleTime: 2 * 60 * 1000, // 2 minutes
  });
}

/**
 * Fetch single epic by ID
 */
export function useEpic(planId: string, epicId: string) {
  return useQuery({
    queryKey: cacheKeys.plans.epic(planId, epicId),
    queryFn: () => epicApi.getEpicById(planId, epicId),
    enabled: !!planId && !!epicId,
    staleTime: 2 * 60 * 1000,
  });
}

/**
 * Create epic with optimistic update
 */
export function useCreateEpic(planId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateEpicInput) => epicApi.createEpic(planId, input),

    onMutate: async (newEpic) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({
        queryKey: cacheKeys.plans.epics(planId),
      });

      // Snapshot previous value for rollback
      const previousEpics = queryClient.getQueryData<Epic[]>(
        cacheKeys.plans.epics(planId),
      );

      // Optimistically update cache (show new epic immediately)
      queryClient.setQueryData<Epic[]>(
        cacheKeys.plans.epics(planId),
        (old = []) => [
          ...old,
          {
            ...newEpic,
            id: 'temp-id', // Temporary ID until server responds
            planId,
            order: newEpic.order ?? old.length,
            createdAt: new Date(),
            updatedAt: new Date(),
          } as Epic,
        ],
      );

      return { previousEpics };
    },

    onError: (_err, _newEpic, context) => {
      // Rollback on error
      if (context?.previousEpics) {
        queryClient.setQueryData(
          cacheKeys.plans.epics(planId),
          context.previousEpics,
        );
      }

      const errorMessage = _err instanceof Error ? _err.message : 'Unknown error';
      toast.error('Failed to create epic. Changes reverted.');
      announceError(`Failed to create epic: ${errorMessage}`);
    },

    onSuccess: (data) => {
      toast.success('Epic created successfully');
      announceSuccess(`Epic "${data.title}" created successfully`);
    },

    onSettled: () => {
      // Refetch to sync with server
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.epics(planId),
      });
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.detail(planId),
      });
    },
  });
}

/**
 * Update epic with optimistic update
 */
export function useUpdateEpic(planId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ epicId, data }: { epicId: string; data: UpdateEpicInput }) =>
      epicApi.updateEpic(planId, epicId, data),

    onMutate: async ({ epicId, data: updatedFields }) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({
        queryKey: cacheKeys.plans.epic(planId, epicId),
      });

      // Snapshot previous values for rollback
      const previousEpic = queryClient.getQueryData<Epic>(
        cacheKeys.plans.epic(planId, epicId),
      );
      const previousEpics = queryClient.getQueryData<Epic[]>(
        cacheKeys.plans.epics(planId),
      );

      // Optimistically update detail cache
      if (previousEpic) {
        queryClient.setQueryData<Epic>(cacheKeys.plans.epic(planId, epicId), {
          ...previousEpic,
          ...updatedFields,
          updatedAt: new Date(),
        });
      }

      // Optimistically update list cache
      if (previousEpics) {
        queryClient.setQueryData<Epic[]>(
          cacheKeys.plans.epics(planId),
          previousEpics.map((epic) =>
            epic.id === epicId
              ? { ...epic, ...updatedFields, updatedAt: new Date() }
              : epic,
          ),
        );
      }

      return { previousEpic, previousEpics, epicId };
    },

    onError: (_err, { epicId }, context) => {
      // Rollback on error
      if (context?.previousEpic) {
        queryClient.setQueryData(
          cacheKeys.plans.epic(planId, epicId),
          context.previousEpic,
        );
      }
      if (context?.previousEpics) {
        queryClient.setQueryData(
          cacheKeys.plans.epics(planId),
          context.previousEpics,
        );
      }

      const errorMessage = _err instanceof Error ? _err.message : 'Unknown error';
      toast.error('Failed to update epic. Changes reverted.');
      announceError(`Failed to update epic: ${errorMessage}`);
    },

    onSuccess: () => {
      toast.success('Epic updated successfully');
      announceSuccess('Epic updated successfully');
    },

    onSettled: (_data, _error, { epicId }) => {
      // Refetch to sync with server
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.epic(planId, epicId),
      });
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.epics(planId),
      });
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.detail(planId),
      });
    },
  });
}

/**
 * Delete epic
 */
export function useDeleteEpic(planId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (epicId: string) => epicApi.deleteEpic(planId, epicId),

    onMutate: async (epicId) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({
        queryKey: cacheKeys.plans.epics(planId),
      });

      // Snapshot previous value
      const previousEpics = queryClient.getQueryData<Epic[]>(
        cacheKeys.plans.epics(planId),
      );

      // Optimistically remove from cache
      queryClient.setQueryData<Epic[]>(
        cacheKeys.plans.epics(planId),
        (old = []) => old.filter((epic) => epic.id !== epicId),
      );

      return { previousEpics };
    },

    onError: (_err, _epicId, context) => {
      // Rollback on error
      if (context?.previousEpics) {
        queryClient.setQueryData(
          cacheKeys.plans.epics(planId),
          context.previousEpics,
        );
      }

      const errorMessage = _err instanceof Error ? _err.message : 'Unknown error';
      toast.error('Failed to delete epic. Changes reverted.');
      announceError(`Failed to delete epic: ${errorMessage}`);
    },

    onSuccess: () => {
      toast.success('Epic deleted successfully');
      announceSuccess('Epic deleted successfully');
    },

    onSettled: () => {
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.epics(planId),
      });
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.detail(planId),
      });
    },
  });
}

/**
 * Reorder epics with optimistic update
 */
export function useReorderEpics(planId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (epicIds: string[]) => epicApi.reorderEpics(planId, epicIds),

    onMutate: async (epicIds) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({
        queryKey: cacheKeys.plans.epics(planId),
      });

      // Snapshot previous value
      const previousEpics = queryClient.getQueryData<Epic[]>(
        cacheKeys.plans.epics(planId),
      );

      // Optimistically reorder cache
      if (previousEpics) {
        const epicMap = new Map(previousEpics.map((epic) => [epic.id, epic]));
        const reorderedEpics = epicIds
          .map((id, index) => {
            const epic = epicMap.get(id);
            if (!epic) return null;
            return { ...epic, order: index, updatedAt: new Date() };
          })
          .filter((epic): epic is Epic => epic !== null);

        queryClient.setQueryData<Epic[]>(
          cacheKeys.plans.epics(planId),
          reorderedEpics,
        );
      }

      return { previousEpics };
    },

    onError: (_err, _epicIds, context) => {
      // Rollback on error
      if (context?.previousEpics) {
        queryClient.setQueryData(
          cacheKeys.plans.epics(planId),
          context.previousEpics,
        );
      }

      toast.error('Failed to reorder epics. Changes reverted.');
    },

    onSuccess: () => {
      toast.success('Epics reordered successfully');
    },

    onSettled: () => {
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.epics(planId),
      });
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.detail(planId),
      });
    },
  });
}
