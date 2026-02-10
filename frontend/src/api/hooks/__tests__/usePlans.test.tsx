import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { toast } from '../../../lib/toast';
import * as planApi from '../../endpoints/plans';
import type { Plan } from '../../types/models';
import { PlanStatus } from '../../types/models';
import {
  useCreatePlan,
  useDeletePlan,
  usePlan,
  usePlans,
  useUpdatePlan,
} from '../usePlans';

// Mock dependencies
vi.mock('../../endpoints/plans');
vi.mock('../../../lib/toast');

describe('usePlans', () => {
  let queryClient: QueryClient;

  function createWrapper() {
    return function Wrapper({ children }: { children: ReactNode }) {
      return (
        <QueryClientProvider client={queryClient}>
          {children}
        </QueryClientProvider>
      );
    };
  }

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });
    vi.clearAllMocks();
  });

  afterEach(() => {
    queryClient.clear();
  });

  describe('usePlans', () => {
    it('fetches all plans', async () => {
      const mockPlans: Plan[] = [
        {
          id: 'plan-1',
          title: 'Test Plan',
          status: PlanStatus.Active,
          createdAt: new Date('2026-01-01'),
          updatedAt: new Date('2026-01-01'),
          version: 0,
        },
      ];

      vi.mocked(planApi.getAllPlans).mockResolvedValue(mockPlans);

      const { result } = renderHook(() => usePlans(), {
        wrapper: createWrapper(),
      });

      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      expect(result.current.data).toEqual(mockPlans);
      expect(planApi.getAllPlans).toHaveBeenCalledTimes(1);
    });
  });

  describe('usePlan', () => {
    it('fetches single plan by ID', async () => {
      const mockPlan: Plan = {
        id: 'plan-1',
        title: 'Test Plan',
        description: 'Test description',
        status: PlanStatus.Active,
        createdAt: new Date('2026-01-01'),
        updatedAt: new Date('2026-01-01'),
        version: 0,
      };

      vi.mocked(planApi.getPlanById).mockResolvedValue(mockPlan);

      const { result } = renderHook(() => usePlan('plan-1'), {
        wrapper: createWrapper(),
      });

      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      expect(result.current.data).toEqual(mockPlan);
      expect(planApi.getPlanById).toHaveBeenCalledWith('plan-1');
    });

    it('does not fetch when ID is empty', () => {
      const { result } = renderHook(() => usePlan(''), {
        wrapper: createWrapper(),
      });

      expect(result.current.isFetching).toBe(false);
      expect(planApi.getPlanById).not.toHaveBeenCalled();
    });
  });

  describe('useCreatePlan - Optimistic Updates', () => {
    it('optimistically adds plan to cache', async () => {
      const newPlanInput = {
        title: 'New Plan',
        description: 'New description',
      };

      const createdPlan: Plan = {
        id: 'plan-new',
        title: 'New Plan',
        description: 'New description',
        status: PlanStatus.Active,
        createdAt: new Date('2026-01-02'),
        updatedAt: new Date('2026-01-02'),
        version: 0,
      };

      // Pre-populate cache with existing plans
      const existingPlans: Plan[] = [
        {
          id: 'plan-1',
          title: 'Existing Plan',
          status: PlanStatus.Active,
          createdAt: new Date('2026-01-01'),
          updatedAt: new Date('2026-01-01'),
          version: 0,
        },
      ];

      queryClient.setQueryData(['plans'], existingPlans);

      vi.mocked(planApi.createPlan).mockResolvedValue(createdPlan);

      const { result } = renderHook(() => useCreatePlan(), {
        wrapper: createWrapper(),
      });

      // Trigger mutation
      result.current.mutate(newPlanInput);

      // Check optimistic update (plan added immediately with temp-id)
      await waitFor(() => {
        const cachedPlans = queryClient.getQueryData<Plan[]>(['plans']);
        expect(cachedPlans).toHaveLength(2);
        expect(cachedPlans?.[0]?.id).toBe('temp-id');
        expect(cachedPlans?.[0]?.title).toBe('New Plan');
      });

      // Wait for mutation to complete
      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      // Verify success toast shown
      expect(toast.success).toHaveBeenCalledWith('Plan created successfully');
    });

    it('rolls back on error', async () => {
      const newPlanInput = {
        title: 'New Plan',
      };

      // Pre-populate cache
      const existingPlans: Plan[] = [
        {
          id: 'plan-1',
          title: 'Existing Plan',
          status: PlanStatus.Active,
          createdAt: new Date('2026-01-01'),
          updatedAt: new Date('2026-01-01'),
          version: 0,
        },
      ];

      queryClient.setQueryData(['plans'], existingPlans);

      // Mock API error
      const error = new Error('Network error');
      vi.mocked(planApi.createPlan).mockRejectedValue(error);

      const { result } = renderHook(() => useCreatePlan(), {
        wrapper: createWrapper(),
      });

      // Trigger mutation
      result.current.mutate(newPlanInput);

      // Wait for error
      await waitFor(() => expect(result.current.isError).toBe(true));

      // Verify cache rolled back to original state
      const cachedPlans = queryClient.getQueryData<Plan[]>(['plans']);
      expect(cachedPlans).toEqual(existingPlans);

      // Verify error toast shown
      expect(toast.error).toHaveBeenCalledWith(
        'Failed to create plan. Please try again.',
      );
    });
  });

  describe('useUpdatePlan - Optimistic Updates', () => {
    it('optimistically updates plan in cache', async () => {
      const planId = 'plan-1';
      const updateInput = { title: 'Updated Title' };

      // Pre-populate cache
      const existingPlan: Plan = {
        id: planId,
        title: 'Original Title',
        status: PlanStatus.Active,
        createdAt: new Date('2026-01-01'),
        updatedAt: new Date('2026-01-01'),
        version: 0,
      };

      queryClient.setQueryData(['plans', planId], existingPlan);

      const updatedPlan: Plan = {
        ...existingPlan,
        title: 'Updated Title',
        updatedAt: new Date('2026-01-02'),
        version: 1,
      };

      vi.mocked(planApi.updatePlan).mockResolvedValue(updatedPlan);

      const { result } = renderHook(() => useUpdatePlan(planId), {
        wrapper: createWrapper(),
      });

      // Trigger mutation
      result.current.mutate(updateInput);

      // Check optimistic update (title changed immediately)
      await waitFor(() => {
        const cachedPlan = queryClient.getQueryData<Plan>(['plans', planId]);
        expect(cachedPlan?.title).toBe('Updated Title');
      });

      // Wait for mutation to complete
      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      // Verify success toast shown
      expect(toast.success).toHaveBeenCalledWith('Plan updated successfully');
    });

    it('rolls back on error', async () => {
      const planId = 'plan-1';
      const updateInput = { title: 'Updated Title' };

      // Pre-populate cache
      const existingPlan: Plan = {
        id: planId,
        title: 'Original Title',
        status: PlanStatus.Active,
        createdAt: new Date('2026-01-01'),
        updatedAt: new Date('2026-01-01'),
        version: 0,
      };

      queryClient.setQueryData(['plans', planId], existingPlan);

      // Mock API error
      const error = new Error('Conflict');
      vi.mocked(planApi.updatePlan).mockRejectedValue(error);

      const { result } = renderHook(() => useUpdatePlan(planId), {
        wrapper: createWrapper(),
      });

      // Trigger mutation
      result.current.mutate(updateInput);

      // Wait for error
      await waitFor(() => expect(result.current.isError).toBe(true));

      // Verify cache rolled back to original state
      const cachedPlan = queryClient.getQueryData<Plan>(['plans', planId]);
      expect(cachedPlan).toEqual(existingPlan);

      // Verify error toast shown
      expect(toast.error).toHaveBeenCalledWith(
        'Failed to update plan. Changes reverted.',
      );
    });
  });

  describe('useDeletePlan - Optimistic Updates', () => {
    it('optimistically removes plan from cache', async () => {
      const planId = 'plan-1';

      // Pre-populate cache
      const existingPlans: Plan[] = [
        {
          id: 'plan-1',
          title: 'Plan to Delete',
          status: PlanStatus.Active,
          createdAt: new Date('2026-01-01'),
          updatedAt: new Date('2026-01-01'),
          version: 0,
        },
        {
          id: 'plan-2',
          title: 'Plan to Keep',
          status: PlanStatus.Active,
          createdAt: new Date('2026-01-01'),
          updatedAt: new Date('2026-01-01'),
          version: 0,
        },
      ];

      queryClient.setQueryData(['plans'], existingPlans);

      vi.mocked(planApi.deletePlan).mockResolvedValue();

      const { result } = renderHook(() => useDeletePlan(), {
        wrapper: createWrapper(),
      });

      // Trigger mutation
      result.current.mutate(planId);

      // Check optimistic update (plan removed immediately)
      await waitFor(() => {
        const cachedPlans = queryClient.getQueryData<Plan[]>(['plans']);
        expect(cachedPlans).toHaveLength(1);
        expect(cachedPlans?.[0]?.id).toBe('plan-2');
      });

      // Wait for mutation to complete
      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      // Verify success toast shown
      expect(toast.success).toHaveBeenCalledWith('Plan deleted successfully');
    });

    it('rolls back on error', async () => {
      const planId = 'plan-1';

      // Pre-populate cache
      const existingPlans: Plan[] = [
        {
          id: 'plan-1',
          title: 'Plan to Delete',
          status: PlanStatus.Active,
          createdAt: new Date('2026-01-01'),
          updatedAt: new Date('2026-01-01'),
          version: 0,
        },
      ];

      queryClient.setQueryData(['plans'], existingPlans);

      // Mock API error
      const error = new Error('Cannot delete');
      vi.mocked(planApi.deletePlan).mockRejectedValue(error);

      const { result } = renderHook(() => useDeletePlan(), {
        wrapper: createWrapper(),
      });

      // Trigger mutation
      result.current.mutate(planId);

      // Wait for error
      await waitFor(() => expect(result.current.isError).toBe(true));

      // Verify cache rolled back to original state
      const cachedPlans = queryClient.getQueryData<Plan[]>(['plans']);
      expect(cachedPlans).toEqual(existingPlans);

      // Verify error toast shown
      expect(toast.error).toHaveBeenCalledWith(
        'Failed to delete plan. Changes reverted.',
      );
    });
  });
});
