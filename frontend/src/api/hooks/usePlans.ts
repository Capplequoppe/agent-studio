import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from '../../lib/toast';
import { announceError, announceSuccess } from '../../utils/a11y/announcements';
import { cacheKeys } from '../cache-keys';
import * as planApi from '../endpoints/plans';
import { PlanStatus } from '../types';
import type { Plan, UpdatePlanInput } from '../types';

/**
 * Fetch all plans
 */
export function usePlans() {
  return useQuery({
    queryKey: cacheKeys.plans.all,
    queryFn: planApi.getAllPlans,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

/**
 * Fetch single plan by ID
 */
export function usePlan(id: string) {
  return useQuery({
    queryKey: cacheKeys.plans.detail(id),
    queryFn: () => planApi.getPlanById(id),
    enabled: !!id, // Only fetch if ID exists
    staleTime: 5 * 60 * 1000,
  });
}

/**
 * Create plan with optimistic update
 */
export function useCreatePlan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: planApi.createPlan,

    onMutate: async (newPlan) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: cacheKeys.plans.all });

      // Snapshot previous value for rollback
      const previousPlans = queryClient.getQueryData<Plan[]>(
        cacheKeys.plans.all,
      );

      // Optimistically update cache (show new plan immediately)
      queryClient.setQueryData<Plan[]>(cacheKeys.plans.all, (old = []) => [
        {
          ...newPlan,
          id: 'temp-id', // Temporary ID until server responds
          status: PlanStatus.Active,
          createdAt: new Date(),
          updatedAt: new Date(),
          version: 0,
        } as Plan,
        ...old,
      ]);

      return { previousPlans };
    },

    onError: (_err, _newPlan, context) => {
      // Rollback on error
      if (context?.previousPlans) {
        queryClient.setQueryData(cacheKeys.plans.all, context.previousPlans);
      }

      // Show error notification
      const errorMessage = _err instanceof Error ? _err.message : 'Unknown error';
      toast.error('Failed to create plan. Please try again.');
      announceError(`Failed to create plan: ${errorMessage}`);
    },

    onSuccess: (data) => {
      // Show success notification
      toast.success('Plan created successfully');
      announceSuccess(`Plan "${data.title}" created successfully`);
    },

    onSettled: () => {
      // Refetch to sync with server (replace temp-id with real ID)
      queryClient.invalidateQueries({ queryKey: cacheKeys.plans.all });
    },
  });
}

/**
 * Update plan with optimistic update
 */
export function useUpdatePlan(planId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: UpdatePlanInput) => planApi.updatePlan(planId, data),

    onMutate: async (updatedFields) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({
        queryKey: cacheKeys.plans.detail(planId),
      });

      // Snapshot previous value for rollback
      const previousPlan = queryClient.getQueryData<Plan>(
        cacheKeys.plans.detail(planId),
      );

      // Optimistically update cache
      if (previousPlan) {
        queryClient.setQueryData<Plan>(cacheKeys.plans.detail(planId), {
          ...previousPlan,
          ...updatedFields,
          updatedAt: new Date(),
        });
      }

      return { previousPlan };
    },

    onError: (_err, _data, context) => {
      // Rollback on error
      if (context?.previousPlan) {
        queryClient.setQueryData(
          cacheKeys.plans.detail(planId),
          context.previousPlan,
        );
      }

      // Show error notification with rollback message
      const errorMessage = _err instanceof Error ? _err.message : 'Unknown error';
      toast.error('Failed to update plan. Changes reverted.');
      announceError(`Failed to update plan: ${errorMessage}`);
    },

    onSuccess: () => {
      toast.success('Plan updated successfully');
      announceSuccess('Plan updated successfully');
    },

    onSettled: () => {
      // Refetch to sync with server
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.detail(planId),
      });
      queryClient.invalidateQueries({ queryKey: cacheKeys.plans.all });
    },
  });
}

/**
 * Delete plan
 */
export function useDeletePlan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: planApi.deletePlan,

    onMutate: async (planId) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: cacheKeys.plans.all });

      // Snapshot previous value
      const previousPlans = queryClient.getQueryData<Plan[]>(
        cacheKeys.plans.all,
      );

      // Optimistically remove from cache
      queryClient.setQueryData<Plan[]>(cacheKeys.plans.all, (old = []) =>
        old.filter((plan) => plan.id !== planId),
      );

      return { previousPlans };
    },

    onError: (_err, _planId, context) => {
      // Rollback on error
      if (context?.previousPlans) {
        queryClient.setQueryData(cacheKeys.plans.all, context.previousPlans);
      }

      const errorMessage = _err instanceof Error ? _err.message : 'Unknown error';
      toast.error('Failed to delete plan. Changes reverted.');
      announceError(`Failed to delete plan: ${errorMessage}`);
    },

    onSuccess: () => {
      toast.success('Plan deleted successfully');
      announceSuccess('Plan deleted successfully');
    },

    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: cacheKeys.plans.all });
    },
  });
}
