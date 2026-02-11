import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from '../../lib/toast';
import { announceError, announceSuccess } from '../../utils/a11y/announcements';
import { cacheKeys } from '../cache-keys';
import * as workItemApi from '../endpoints/work-items';
import { WorkItemPriority, WorkItemStatus } from '../types';
import type {
  CreateWorkItemInput,
  UpdateWorkItemInput,
  WorkItem,
} from '../types';

/**
 * Fetch all work items for a plan
 */
export function useWorkItems(planId: string) {
  return useQuery({
    queryKey: cacheKeys.plans.workItems(planId),
    queryFn: () => workItemApi.getWorkItemsByPlanId(planId),
    enabled: !!planId,
    staleTime: 2 * 60 * 1000, // 2 minutes
  });
}

/**
 * Fetch single work item by ID
 */
export function useWorkItem(planId: string, workItemId: string) {
  return useQuery({
    queryKey: cacheKeys.plans.workItem(planId, workItemId),
    queryFn: () => workItemApi.getWorkItemById(planId, workItemId),
    enabled: !!planId && !!workItemId,
    staleTime: 2 * 60 * 1000,
  });
}

/**
 * Create work item with optimistic update
 */
export function useCreateWorkItem(planId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateWorkItemInput) =>
      workItemApi.createWorkItem(planId, input),

    onMutate: async (newWorkItem) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({
        queryKey: cacheKeys.plans.workItems(planId),
      });

      // Snapshot previous value for rollback
      const previousWorkItems = queryClient.getQueryData<WorkItem[]>(
        cacheKeys.plans.workItems(planId),
      );

      // Optimistically update cache (show new work item immediately)
      queryClient.setQueryData<WorkItem[]>(
        cacheKeys.plans.workItems(planId),
        (old = []) => [
          ...old,
          {
            ...newWorkItem,
            id: 'temp-id', // Temporary ID until server responds
            planId,
            status: newWorkItem.status ?? WorkItemStatus.Ready,
            priority: newWorkItem.priority ?? WorkItemPriority.Medium,
            acceptanceCriteria: newWorkItem.acceptanceCriteria ?? [],
            createdAt: new Date(),
            updatedAt: new Date(),
          } as WorkItem,
        ],
      );

      return { previousWorkItems };
    },

    onError: (_err, _newWorkItem, context) => {
      // Rollback on error
      if (context?.previousWorkItems) {
        queryClient.setQueryData(
          cacheKeys.plans.workItems(planId),
          context.previousWorkItems,
        );
      }

      const errorMessage = _err instanceof Error ? _err.message : 'Unknown error';
      toast.error('Failed to create work item. Changes reverted.');
      announceError(`Failed to create work item: ${errorMessage}`);
    },

    onSuccess: (data) => {
      toast.success('Work item created successfully');
      announceSuccess(`Work item "${data.title}" created successfully`);
    },

    onSettled: () => {
      // Refetch to sync with server
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.workItems(planId),
      });
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.detail(planId),
      });
    },
  });
}

/**
 * Update work item with optimistic update
 */
export function useUpdateWorkItem(planId: string, workItemId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: UpdateWorkItemInput) =>
      workItemApi.updateWorkItem(planId, workItemId, data),

    onMutate: async (updatedFields) => {
      // Cancel outgoing refetches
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
            ...updatedFields,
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
              ? { ...item, ...updatedFields, updatedAt: new Date() }
              : item,
          ),
        );
      }

      return { previousWorkItem, previousWorkItems };
    },

    onError: (_err, _data, context) => {
      // Rollback on error
      if (context?.previousWorkItem) {
        queryClient.setQueryData(
          cacheKeys.plans.workItem(planId, workItemId),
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
      toast.error('Failed to update work item. Changes reverted.');
      announceError(`Failed to update work item: ${errorMessage}`);
    },

    onSuccess: () => {
      toast.success('Work item updated successfully');
      announceSuccess('Work item updated successfully');
    },

    onSettled: () => {
      // Refetch to sync with server
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.workItem(planId, workItemId),
      });
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.workItems(planId),
      });
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.detail(planId),
      });
    },
  });
}

/**
 * Delete work item
 */
export function useDeleteWorkItem(planId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (workItemId: string) =>
      workItemApi.deleteWorkItem(planId, workItemId),

    onMutate: async (workItemId) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({
        queryKey: cacheKeys.plans.workItems(planId),
      });

      // Snapshot previous value
      const previousWorkItems = queryClient.getQueryData<WorkItem[]>(
        cacheKeys.plans.workItems(planId),
      );

      // Optimistically remove from cache
      queryClient.setQueryData<WorkItem[]>(
        cacheKeys.plans.workItems(planId),
        (old = []) => old.filter((item) => item.id !== workItemId),
      );

      return { previousWorkItems };
    },

    onError: (_err, _workItemId, context) => {
      // Rollback on error
      if (context?.previousWorkItems) {
        queryClient.setQueryData(
          cacheKeys.plans.workItems(planId),
          context.previousWorkItems,
        );
      }

      const errorMessage = _err instanceof Error ? _err.message : 'Unknown error';
      toast.error('Failed to delete work item. Changes reverted.');
      announceError(`Failed to delete work item: ${errorMessage}`);
    },

    onSuccess: () => {
      toast.success('Work item deleted successfully');
      announceSuccess('Work item deleted successfully');
    },

    onSettled: () => {
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.workItems(planId),
      });
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.detail(planId),
      });
    },
  });
}

/**
 * Start work item (transition to in_progress)
 */
export function useStartWorkItem(planId: string, workItemId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => workItemApi.startWorkItem(planId, workItemId),

    onMutate: async () => {
      // Cancel outgoing refetches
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

      // Optimistically update status to in_progress
      if (previousWorkItem) {
        queryClient.setQueryData<WorkItem>(
          cacheKeys.plans.workItem(planId, workItemId),
          {
            ...previousWorkItem,
            status: WorkItemStatus.InProgress,
            updatedAt: new Date(),
          },
        );
      }

      if (previousWorkItems) {
        queryClient.setQueryData<WorkItem[]>(
          cacheKeys.plans.workItems(planId),
          previousWorkItems.map((item) =>
            item.id === workItemId
              ? {
                  ...item,
                  status: WorkItemStatus.InProgress,
                  updatedAt: new Date(),
                }
              : item,
          ),
        );
      }

      return { previousWorkItem, previousWorkItems };
    },

    onError: (_err, _data, context) => {
      // Rollback on error
      if (context?.previousWorkItem) {
        queryClient.setQueryData(
          cacheKeys.plans.workItem(planId, workItemId),
          context.previousWorkItem,
        );
      }
      if (context?.previousWorkItems) {
        queryClient.setQueryData(
          cacheKeys.plans.workItems(planId),
          context.previousWorkItems,
        );
      }

      toast.error('Failed to start work item. Changes reverted.');
    },

    onSuccess: () => {
      toast.success('Work item started successfully');
    },

    onSettled: () => {
      // Refetch to sync with server
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.workItem(planId, workItemId),
      });
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.workItems(planId),
      });
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.unblockedItems(planId),
      });
    },
  });
}

/**
 * Complete work item (transition to completed)
 */
export function useCompleteWorkItem(planId: string, workItemId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => workItemApi.completeWorkItem(planId, workItemId),

    onMutate: async () => {
      // Cancel outgoing refetches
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

      // Optimistically update status to completed
      if (previousWorkItem) {
        queryClient.setQueryData<WorkItem>(
          cacheKeys.plans.workItem(planId, workItemId),
          {
            ...previousWorkItem,
            status: WorkItemStatus.Completed,
            updatedAt: new Date(),
          },
        );
      }

      if (previousWorkItems) {
        queryClient.setQueryData<WorkItem[]>(
          cacheKeys.plans.workItems(planId),
          previousWorkItems.map((item) =>
            item.id === workItemId
              ? {
                  ...item,
                  status: WorkItemStatus.Completed,
                  updatedAt: new Date(),
                }
              : item,
          ),
        );
      }

      return { previousWorkItem, previousWorkItems };
    },

    onError: (_err, _data, context) => {
      // Rollback on error
      if (context?.previousWorkItem) {
        queryClient.setQueryData(
          cacheKeys.plans.workItem(planId, workItemId),
          context.previousWorkItem,
        );
      }
      if (context?.previousWorkItems) {
        queryClient.setQueryData(
          cacheKeys.plans.workItems(planId),
          context.previousWorkItems,
        );
      }

      toast.error('Failed to complete work item. Changes reverted.');
    },

    onSuccess: () => {
      toast.success('Work item completed successfully');
    },

    onSettled: () => {
      // Refetch to sync with server
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.workItem(planId, workItemId),
      });
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.workItems(planId),
      });
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.unblockedItems(planId),
      });
    },
  });
}

/**
 * Block work item (transition to blocked)
 */
export function useBlockWorkItem(planId: string, workItemId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => workItemApi.blockWorkItem(planId, workItemId),

    onMutate: async () => {
      // Cancel outgoing refetches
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

      // Optimistically update status to blocked
      if (previousWorkItem) {
        queryClient.setQueryData<WorkItem>(
          cacheKeys.plans.workItem(planId, workItemId),
          {
            ...previousWorkItem,
            status: WorkItemStatus.Blocked,
            updatedAt: new Date(),
          },
        );
      }

      if (previousWorkItems) {
        queryClient.setQueryData<WorkItem[]>(
          cacheKeys.plans.workItems(planId),
          previousWorkItems.map((item) =>
            item.id === workItemId
              ? {
                  ...item,
                  status: WorkItemStatus.Blocked,
                  updatedAt: new Date(),
                }
              : item,
          ),
        );
      }

      return { previousWorkItem, previousWorkItems };
    },

    onError: (_err, _data, context) => {
      // Rollback on error
      if (context?.previousWorkItem) {
        queryClient.setQueryData(
          cacheKeys.plans.workItem(planId, workItemId),
          context.previousWorkItem,
        );
      }
      if (context?.previousWorkItems) {
        queryClient.setQueryData(
          cacheKeys.plans.workItems(planId),
          context.previousWorkItems,
        );
      }

      toast.error('Failed to block work item. Changes reverted.');
    },

    onSuccess: () => {
      toast.success('Work item blocked successfully');
    },

    onSettled: () => {
      // Refetch to sync with server
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.workItem(planId, workItemId),
      });
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.workItems(planId),
      });
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.unblockedItems(planId),
      });
    },
  });
}

/**
 * Unblock work item (transition to ready)
 */
export function useUnblockWorkItem(planId: string, workItemId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => workItemApi.unblockWorkItem(planId, workItemId),

    onMutate: async () => {
      // Cancel outgoing refetches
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

      // Optimistically update status to ready
      if (previousWorkItem) {
        queryClient.setQueryData<WorkItem>(
          cacheKeys.plans.workItem(planId, workItemId),
          {
            ...previousWorkItem,
            status: WorkItemStatus.Ready,
            updatedAt: new Date(),
          },
        );
      }

      if (previousWorkItems) {
        queryClient.setQueryData<WorkItem[]>(
          cacheKeys.plans.workItems(planId),
          previousWorkItems.map((item) =>
            item.id === workItemId
              ? { ...item, status: WorkItemStatus.Ready, updatedAt: new Date() }
              : item,
          ),
        );
      }

      return { previousWorkItem, previousWorkItems };
    },

    onError: (_err, _data, context) => {
      // Rollback on error
      if (context?.previousWorkItem) {
        queryClient.setQueryData(
          cacheKeys.plans.workItem(planId, workItemId),
          context.previousWorkItem,
        );
      }
      if (context?.previousWorkItems) {
        queryClient.setQueryData(
          cacheKeys.plans.workItems(planId),
          context.previousWorkItems,
        );
      }

      toast.error('Failed to unblock work item. Changes reverted.');
    },

    onSuccess: () => {
      toast.success('Work item unblocked successfully');
    },

    onSettled: () => {
      // Refetch to sync with server
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.workItem(planId, workItemId),
      });
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.workItems(planId),
      });
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.unblockedItems(planId),
      });
    },
  });
}

/**
 * Fail work item (transition to failed)
 */
export function useFailWorkItem(planId: string, workItemId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => workItemApi.failWorkItem(planId, workItemId),

    onMutate: async () => {
      // Cancel outgoing refetches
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

      // Optimistically update status to failed
      if (previousWorkItem) {
        queryClient.setQueryData<WorkItem>(
          cacheKeys.plans.workItem(planId, workItemId),
          {
            ...previousWorkItem,
            status: WorkItemStatus.Failed,
            updatedAt: new Date(),
          },
        );
      }

      if (previousWorkItems) {
        queryClient.setQueryData<WorkItem[]>(
          cacheKeys.plans.workItems(planId),
          previousWorkItems.map((item) =>
            item.id === workItemId
              ? {
                  ...item,
                  status: WorkItemStatus.Failed,
                  updatedAt: new Date(),
                }
              : item,
          ),
        );
      }

      return { previousWorkItem, previousWorkItems };
    },

    onError: (_err, _data, context) => {
      // Rollback on error
      if (context?.previousWorkItem) {
        queryClient.setQueryData(
          cacheKeys.plans.workItem(planId, workItemId),
          context.previousWorkItem,
        );
      }
      if (context?.previousWorkItems) {
        queryClient.setQueryData(
          cacheKeys.plans.workItems(planId),
          context.previousWorkItems,
        );
      }

      toast.error('Failed to fail work item. Changes reverted.');
    },

    onSuccess: () => {
      toast.success('Work item marked as failed');
    },

    onSettled: () => {
      // Refetch to sync with server
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.workItem(planId, workItemId),
      });
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.workItems(planId),
      });
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.unblockedItems(planId),
      });
    },
  });
}
