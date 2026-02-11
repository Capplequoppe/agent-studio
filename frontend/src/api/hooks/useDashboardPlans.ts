import { useQueries, useQuery } from '@tanstack/react-query';
import { cacheKeys } from '../cache-keys';
import * as epicApi from '../endpoints/epics';
import * as planApi from '../endpoints/plans';
import * as workItemApi from '../endpoints/work-items';
import type { Plan } from '../types';
import { WorkItemStatus } from '../types';

export interface PlanWithStats {
  plan: Plan;
  epicCount: number;
  workItemCount: number;
  completedWorkItemCount: number;
}

/**
 * Fetch top 5 most recently updated plans with their stats (epic count, work item count, completed count)
 *
 * This hook:
 * 1. Fetches all plans
 * 2. Sorts by updatedAt (most recent first)
 * 3. Takes top 5
 * 4. Fetches epics and work items for each plan in parallel
 * 5. Returns plans with calculated stats
 */
export function useDashboardPlans() {
  // Step 1: Fetch all plans
  const {
    data: allPlans,
    isLoading: isLoadingPlans,
    isError: isErrorPlans,
  } = useQuery({
    queryKey: cacheKeys.plans.all,
    queryFn: planApi.getAllPlans,
    staleTime: 60000, // 1 minute
  });

  // Step 2: Sort by updatedAt and take top 5
  const topPlans =
    allPlans
      ?.slice()
      .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
      .slice(0, 5) ?? [];

  // Step 3: Fetch epics and work items for each plan in parallel
  const planQueries = useQueries({
    queries: topPlans.map((plan) => ({
      queryKey: ['dashboard-plan-stats', plan.id],
      queryFn: async (): Promise<PlanWithStats> => {
        const [epics, workItems] = await Promise.all([
          epicApi.getEpicsByPlanId(plan.id),
          workItemApi.getWorkItemsByPlanId(plan.id),
        ]);

        const completedWorkItems = workItems.filter(
          (wi) => wi.status === WorkItemStatus.Completed,
        );

        return {
          plan,
          epicCount: epics.length,
          workItemCount: workItems.length,
          completedWorkItemCount: completedWorkItems.length,
        };
      },
      staleTime: 60000, // 1 minute
      enabled: !!plan.id,
    })),
  });

  // Step 4: Aggregate results
  const isLoading = isLoadingPlans || planQueries.some((q) => q.isLoading);
  const isError = isErrorPlans || planQueries.some((q) => q.isError);

  const plansWithStats: PlanWithStats[] = planQueries
    .filter((q) => q.data)
    .map((q) => q.data as PlanWithStats);

  return {
    data: plansWithStats,
    isLoading,
    isError,
  };
}
