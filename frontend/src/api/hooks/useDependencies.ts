import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from '../../lib/toast';
import { cacheKeys } from '../cache-keys';
import * as dependencyApi from '../endpoints/dependencies';
import type { Dependency } from '../types';

/**
 * Fetch all dependencies for a plan
 */
export function useDependencies(planId: string) {
  return useQuery({
    queryKey: cacheKeys.plans.dependencies(planId),
    queryFn: () => dependencyApi.getDependenciesByPlanId(planId),
    enabled: !!planId,
    staleTime: 2 * 60 * 1000, // 2 minutes
  });
}

/**
 * Fetch unblocked work items (no incomplete blockers)
 */
export function useUnblockedWorkItems(planId: string) {
  return useQuery({
    queryKey: cacheKeys.plans.unblockedItems(planId),
    queryFn: () => dependencyApi.getUnblockedWorkItems(planId),
    enabled: !!planId,
    staleTime: 1 * 60 * 1000, // 1 minute (changes more frequently)
  });
}

/**
 * Fetch dependency graph for a plan
 */
export function useDependencyGraph(planId: string) {
  return useQuery({
    queryKey: cacheKeys.plans.dependencyGraph(planId),
    queryFn: () => dependencyApi.getDependencyGraph(planId),
    enabled: !!planId,
    staleTime: 2 * 60 * 1000,
  });
}

/**
 * Add dependency with optimistic update
 */
export function useAddDependency(planId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ fromId, toId }: { fromId: string; toId: string }) =>
      dependencyApi.addDependency(planId, fromId, toId),

    onMutate: async ({ fromId, toId }) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({
        queryKey: cacheKeys.plans.dependencies(planId),
      });

      // Snapshot previous value for rollback
      const previousDependencies = queryClient.getQueryData<Dependency[]>(
        cacheKeys.plans.dependencies(planId),
      );

      // Optimistically add dependency
      queryClient.setQueryData<Dependency[]>(
        cacheKeys.plans.dependencies(planId),
        (old = []) => [...old, { fromId, toId }],
      );

      return { previousDependencies };
    },

    onError: (_err, _data, context) => {
      // Rollback on error
      if (context?.previousDependencies) {
        queryClient.setQueryData(
          cacheKeys.plans.dependencies(planId),
          context.previousDependencies,
        );
      }

      toast.error('Failed to add dependency. Changes reverted.');
    },

    onSuccess: () => {
      toast.success('Dependency added successfully');
    },

    onSettled: () => {
      // Refetch to sync with server
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.dependencies(planId),
      });
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.unblockedItems(planId),
      });
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.dependencyGraph(planId),
      });
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.detail(planId),
      });
    },
  });
}

/**
 * Remove dependency with optimistic update
 */
export function useRemoveDependency(planId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ fromId, toId }: { fromId: string; toId: string }) =>
      dependencyApi.removeDependency(planId, fromId, toId),

    onMutate: async ({ fromId, toId }) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({
        queryKey: cacheKeys.plans.dependencies(planId),
      });

      // Snapshot previous value for rollback
      const previousDependencies = queryClient.getQueryData<Dependency[]>(
        cacheKeys.plans.dependencies(planId),
      );

      // Optimistically remove dependency
      queryClient.setQueryData<Dependency[]>(
        cacheKeys.plans.dependencies(planId),
        (old = []) =>
          old.filter((dep) => !(dep.fromId === fromId && dep.toId === toId)),
      );

      return { previousDependencies };
    },

    onError: (_err, _data, context) => {
      // Rollback on error
      if (context?.previousDependencies) {
        queryClient.setQueryData(
          cacheKeys.plans.dependencies(planId),
          context.previousDependencies,
        );
      }

      toast.error('Failed to remove dependency. Changes reverted.');
    },

    onSuccess: () => {
      toast.success('Dependency removed successfully');
    },

    onSettled: () => {
      // Refetch to sync with server
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.dependencies(planId),
      });
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.unblockedItems(planId),
      });
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.dependencyGraph(planId),
      });
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.detail(planId),
      });
    },
  });
}

/**
 * Check if a work item is blocked
 */
export function useIsWorkItemBlocked(planId: string, workItemId: string) {
  return useQuery({
    queryKey: cacheKeys.plans.workItemBlocked(planId, workItemId),
    queryFn: () => dependencyApi.isWorkItemBlocked(planId, workItemId),
    enabled: !!planId && !!workItemId,
    staleTime: 1 * 60 * 1000, // 1 minute
  });
}

/**
 * Fetch all transitive blockers for a work item
 */
export function useWorkItemBlockers(planId: string, workItemId: string) {
  return useQuery({
    queryKey: cacheKeys.plans.workItemBlockers(planId, workItemId),
    queryFn: () => dependencyApi.getWorkItemBlockers(planId, workItemId),
    enabled: !!planId && !!workItemId,
    staleTime: 1 * 60 * 1000, // 1 minute
  });
}
