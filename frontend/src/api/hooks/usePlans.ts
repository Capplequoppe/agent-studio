import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { get, post, patch, del } from '../validated-client';
import { planSchema, type Plan } from '../schemas/plan-schemas';

/**
 * Cache keys for plans
 */
export const plansCacheKeys = {
  all: ['plans'] as const,
  detail: (id: string) => ['plans', id] as const,
};

/**
 * Fetch all plans with response validation
 */
export function usePlans() {
  return useQuery({
    queryKey: plansCacheKeys.all,
    queryFn: async () => {
      return get('/plans', z.array(planSchema));
    },
  });
}

/**
 * Fetch single plan with response validation
 */
export function usePlan(id: string) {
  return useQuery({
    queryKey: plansCacheKeys.detail(id),
    queryFn: async () => {
      return get(`/plans/${id}`, planSchema);
    },
    enabled: !!id,
  });
}

/**
 * Create plan mutation
 */
export function useCreatePlan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: {
      title: string;
      description?: string;
      status?: 'active' | 'completed' | 'archived';
    }) => {
      return post('/plans', data, planSchema);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: plansCacheKeys.all });
    },
  });
}

/**
 * Update plan mutation
 */
export function useUpdatePlan(id: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: Partial<Plan>) => {
      return patch(`/plans/${id}`, data, planSchema);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: plansCacheKeys.detail(id) });
      queryClient.invalidateQueries({ queryKey: plansCacheKeys.all });
    },
  });
}

/**
 * Delete plan mutation
 */
export function useDeletePlan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      return del(`/plans/${id}`, z.object({ success: z.boolean() }));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: plansCacheKeys.all });
    },
  });
}
