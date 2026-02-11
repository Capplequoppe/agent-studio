import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from '../../lib/toast';
import { cacheKeys } from '../cache-keys';
import type { SyncRequest, TestConnectionResponse } from '../endpoints/sync';
import * as syncApi from '../endpoints/sync';
import type {
  ConflictResolutionMap,
  ResolveConflictsResponse,
} from '../types/sync';

/**
 * Sync plan with remote provider (publish + pull)
 * No optimistic updates for sync operations - wait for server response
 */
export function useSyncPlan(planId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (request: SyncRequest) => syncApi.syncPlan(planId, request),

    onError: () => {
      toast.error('Failed to sync plan with remote provider.');
    },

    onSuccess: (result) => {
      const parts = [];
      if (result.published > 0) {
        parts.push(`${result.published} published`);
      }
      if (result.pulled > 0) {
        parts.push(`${result.pulled} pulled`);
      }
      if (result.conflicts > 0) {
        parts.push(`${result.conflicts} conflicts`);
      }

      const message =
        parts.length > 0
          ? `Sync complete: ${parts.join(', ')}`
          : 'Sync complete (no changes)';

      toast.success(message);
    },

    onSettled: () => {
      // Invalidate all plan-related queries after sync
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.detail(planId),
      });
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.epics(planId),
      });
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.workItems(planId),
      });
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.dependencies(planId),
      });
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.unblockedItems(planId),
      });
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.dependencyGraph(planId),
      });
    },
  });
}

/**
 * Publish plan to remote provider (one-way sync)
 * No optimistic updates - wait for server response
 */
export function usePublishPlan(planId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (request: SyncRequest) => syncApi.publishPlan(planId, request),

    onError: () => {
      toast.error('Failed to publish plan to remote provider.');
    },

    onSuccess: (result) => {
      const message =
        result.published > 0
          ? `Published ${result.published} item${result.published > 1 ? 's' : ''}`
          : 'No changes to publish';

      toast.success(message);
    },

    onSettled: () => {
      // Invalidate plan detail to update sync metadata
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.detail(planId),
      });
    },
  });
}

/**
 * Pull from remote provider (one-way sync)
 * No optimistic updates - wait for server response
 */
export function usePullPlan(planId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (request: SyncRequest) => syncApi.pullPlan(planId, request),

    onError: () => {
      toast.error('Failed to pull from remote provider.');
    },

    onSuccess: (result) => {
      const parts = [];
      if (result.pulled > 0) {
        parts.push(`${result.pulled} pulled`);
      }
      if (result.conflicts > 0) {
        parts.push(`${result.conflicts} conflicts`);
      }

      const message =
        parts.length > 0
          ? `Pull complete: ${parts.join(', ')}`
          : 'No changes to pull';

      toast.success(message);
    },

    onSettled: () => {
      // Invalidate all plan-related queries after pull
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.detail(planId),
      });
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.epics(planId),
      });
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.workItems(planId),
      });
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.dependencies(planId),
      });
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.unblockedItems(planId),
      });
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.dependencyGraph(planId),
      });
    },
  });
}

/**
 * Test connection to remote provider
 * Does not update any data - just validates credentials and project access
 */
export function useTestConnection(planId: string) {
  return useMutation<
    TestConnectionResponse,
    Error,
    { provider: 'gitlab' | 'github'; projectId: string }
  >({
    mutationFn: ({ provider, projectId }) =>
      syncApi.testConnection(planId, provider, projectId),
  });
}

/**
 * Resolve sync conflicts by applying resolution strategy (local or remote)
 * Invalidates all plan-related queries to refresh UI with resolved data
 */
export function useResolveConflicts(planId: string) {
  const queryClient = useQueryClient();

  return useMutation<ResolveConflictsResponse, Error, ConflictResolutionMap>({
    mutationFn: (resolutions: ConflictResolutionMap) =>
      syncApi.resolveConflicts(planId, resolutions),

    onError: () => {
      toast.error('Failed to resolve conflicts. Please try again.');
    },

    onSuccess: (result) => {
      if (result.failed > 0) {
        toast.error(
          `Resolved ${result.resolved} conflicts, but ${result.failed} failed.`,
        );
      } else {
        toast.success(
          `Successfully resolved ${result.resolved} conflict${result.resolved !== 1 ? 's' : ''}.`,
        );
      }
    },

    onSettled: () => {
      // Invalidate all plan-related queries after conflict resolution
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.detail(planId),
      });
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.epics(planId),
      });
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.workItems(planId),
      });
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.dependencies(planId),
      });
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.unblockedItems(planId),
      });
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.dependencyGraph(planId),
      });
    },
  });
}
