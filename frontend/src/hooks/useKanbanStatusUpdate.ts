import { useMutation, useQueryClient } from '@tanstack/react-query';
import { cacheKeys } from '../api/cache-keys';
import * as workItemApi from '../api/endpoints/work-items';
import type { WorkItem, WorkItemStatus } from '../api/types';
import { toast } from '../lib/toast';
import { announceError, announceStatus } from '../utils/a11y/announcements';

/**
 * useKanbanStatusUpdate Hook
 *
 * Custom hook for updating work item status in the Kanban board.
 * Unlike useUpdateWorkItem, this hook doesn't require workItemId at initialization,
 * allowing it to be reused for multiple work items in the board.
 *
 * Features:
 * - Optimistic UI update (immediate visual feedback)
 * - Rollback on error with toast notification
 * - Success toast notification
 * - Invalidates relevant queries after mutation
 * - Updates both detail and list caches
 *
 * Follows DDD:
 * - Encapsulates status update operation
 * - Works with WorkItem aggregates
 *
 * Follows Clean Architecture:
 * - Application layer hook
 * - Delegates to API endpoint (infrastructure)
 * - Returns mutation interface for presentation layer
 *
 * Follows Clean Code:
 * - Single responsibility: status updates for kanban
 * - Descriptive naming
 * - Clear optimistic update pattern
 *
 * Follows SOLID:
 * - SRP: Only handles status updates
 * - OCP: Easy to extend with additional update logic
 * - DIP: Depends on API endpoint interface
 */
export function useKanbanStatusUpdate(planId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      workItemId,
      status,
    }: {
      workItemId: string;
      status: WorkItemStatus;
    }) => workItemApi.updateWorkItem(planId, workItemId, { status }),

    onMutate: async ({ workItemId, status }) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({
        queryKey: cacheKeys.plans.workItems(planId),
      });
      await queryClient.cancelQueries({
        queryKey: cacheKeys.plans.workItem(planId, workItemId),
      });

      // Snapshot previous values for rollback
      const previousWorkItem = queryClient.getQueryData<WorkItem>(
        cacheKeys.plans.workItem(planId, workItemId),
      );
      const previousWorkItems = queryClient.getQueryData<WorkItem[]>(
        cacheKeys.plans.workItems(planId),
      );

      // Optimistically update detail cache
      if (previousWorkItem) {
        queryClient.setQueryData<WorkItem>(
          cacheKeys.plans.workItem(planId, workItemId),
          {
            ...previousWorkItem,
            status,
            updatedAt: new Date(),
          },
        );
      }

      // Optimistically update list cache
      if (previousWorkItems) {
        queryClient.setQueryData<WorkItem[]>(
          cacheKeys.plans.workItems(planId),
          previousWorkItems.map((item) =>
            item.id === workItemId
              ? { ...item, status, updatedAt: new Date() }
              : item,
          ),
        );
      }

      return { previousWorkItem, previousWorkItems };
    },

    onError: (_err, _variables, context) => {
      // Rollback on error
      if (context?.previousWorkItem) {
        queryClient.setQueryData(
          cacheKeys.plans.workItem(planId, _variables.workItemId),
          context.previousWorkItem,
        );
      }
      if (context?.previousWorkItems) {
        queryClient.setQueryData(
          cacheKeys.plans.workItems(planId),
          context.previousWorkItems,
        );
      }

      const errorMessage = _err instanceof Error ? _err.message : 'Unknown error';
      toast.error('Failed to update work item status. Changes reverted.');
      announceError(`Failed to update work item status: ${errorMessage}`);
    },

    onSuccess: (_data, variables) => {
      const statusLabel = variables.status.replace(/_/g, ' ');
      toast.success('Work item status updated successfully');
      announceStatus(`Work item status changed to ${statusLabel}`);
    },

    onSettled: (_data, _error, variables) => {
      // Refetch to sync with server
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.workItem(planId, variables.workItemId),
      });
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.workItems(planId),
      });
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.detail(planId),
      });
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.unblockedItems(planId),
      });
    },
  });
}
