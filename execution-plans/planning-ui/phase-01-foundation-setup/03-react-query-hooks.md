# Task 1.3: React Query Hooks with Cache Strategy & Optimistic Updates

## Status
Not Started

## Description

Implement custom React Query hooks for Plans, Epics, WorkItems, Dependencies, and Sync operations with a hierarchical cache key strategy and optimistic update patterns with rollback UX. This addresses **Critical Finding C-7** (aggregate violations) and **Critical Finding C-13** (no cache strategy).

React Query hooks provide:
- **Declarative Data Fetching:** Components use hooks, not imperative API calls
- **Hierarchical Cache Keys:** Respect aggregate boundaries (Plan → Epics → WorkItems)
- **Optimistic Updates:** Show changes immediately, rollback on error
- **Automatic Refetching:** Keep data fresh with background refetch
- **Error Handling:** Graceful error states with user feedback

## Acceptance Criteria

- [ ] Create `frontend/src/api/cache-keys.ts` with hierarchical cache key strategy
- [ ] Document cache key patterns respecting aggregate boundaries
- [ ] Create `frontend/src/api/hooks/usePlans.ts` with:
  - `usePlans()` - Query all plans
  - `usePlan(id)` - Query single plan by ID
  - `useCreatePlan()` - Mutation with optimistic update
  - `useUpdatePlan(id)` - Mutation with optimistic update
  - `useDeletePlan()` - Mutation with cache invalidation
- [ ] Create `frontend/src/api/hooks/useEpics.ts` with epic hooks
- [ ] Create `frontend/src/api/hooks/useWorkItems.ts` with work item hooks including status transitions
- [ ] Create `frontend/src/api/hooks/useDependencies.ts` with dependency hooks
- [ ] Create `frontend/src/api/hooks/useSync.ts` with sync operation hooks
- [ ] Implement optimistic updates with rollback on error
- [ ] Add toast notifications for error rollback ("Failed to update plan. Changes reverted.")
- [ ] Configure proper cache invalidation hierarchy
- [ ] Handle loading and error states
- [ ] Export all hooks from `frontend/src/api/hooks/index.ts`
- [ ] No TypeScript errors (`pnpm typecheck`)
- [ ] Unit tests for optimistic update rollback

## Implementation Steps

### 1. Define Hierarchical Cache Key Strategy

Create `frontend/src/api/cache-keys.ts`:

```typescript
/**
 * Hierarchical cache key strategy respecting aggregate boundaries
 *
 * Pattern: ['resource', id?, 'relation'?, relationId?]
 *
 * DDD Rule: Respect aggregate boundaries
 * - Plan is the aggregate root
 * - Epics and WorkItems are entities within the Plan aggregate
 * - Always include planId when querying Epics or WorkItems
 *
 * Examples:
 * - All plans: ['plans']
 * - Single plan: ['plans', planId]
 * - Plan's epics: ['plans', planId, 'epics']
 * - Single epic: ['plans', planId, 'epics', epicId]
 * - Plan's work items: ['plans', planId, 'work-items']
 * - Plan's dependencies: ['plans', planId, 'dependencies']
 *
 * Benefits:
 * - Easy invalidation: invalidate ['plans', planId] to refetch all plan data
 * - No accidental invalidation: invalidating plan doesn't invalidate unrelated data
 * - Clear hierarchy: mirrors domain model structure
 */
export const cacheKeys = {
  plans: {
    all: ['plans'] as const,
    detail: (id: string) => ['plans', id] as const,
    epics: (planId: string) => ['plans', planId, 'epics'] as const,
    epic: (planId: string, epicId: string) => ['plans', planId, 'epics', epicId] as const,
    workItems: (planId: string) => ['plans', planId, 'work-items'] as const,
    workItem: (planId: string, workItemId: string) =>
      ['plans', planId, 'work-items', workItemId] as const,
    dependencies: (planId: string) => ['plans', planId, 'dependencies'] as const,
    unblockedItems: (planId: string) => ['plans', planId, 'unblocked-items'] as const,
    dependencyGraph: (planId: string) => ['plans', planId, 'dependency-graph'] as const,
  },
} as const;
```

### 2. Create Plan Hooks with Optimistic Updates

Create `frontend/src/api/hooks/usePlans.ts`:

```typescript
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { cacheKeys } from '../cache-keys';
import * as planApi from '../endpoints/plans';
import type { Plan } from '../types/models';
import { toast } from '../lib/toast'; // Toast notification library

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
      const previousPlans = queryClient.getQueryData<Plan[]>(cacheKeys.plans.all);

      // Optimistically update cache (show new plan immediately)
      queryClient.setQueryData<Plan[]>(cacheKeys.plans.all, (old = []) => [
        {
          ...newPlan,
          id: 'temp-id', // Temporary ID until server responds
          status: 'active',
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
      toast.error('Failed to create plan. Please try again.');
    },

    onSuccess: () => {
      // Show success notification
      toast.success('Plan created successfully');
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
    mutationFn: (data: Partial<Plan>) => planApi.updatePlan(planId, data),

    onMutate: async (updatedFields) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: cacheKeys.plans.detail(planId) });

      // Snapshot previous value for rollback
      const previousPlan = queryClient.getQueryData<Plan>(cacheKeys.plans.detail(planId));

      // Optimistically update cache
      queryClient.setQueryData<Plan>(cacheKeys.plans.detail(planId), (old) => ({
        ...old!,
        ...updatedFields,
        updatedAt: new Date(),
      }));

      return { previousPlan };
    },

    onError: (_err, _data, context) => {
      // Rollback on error
      if (context?.previousPlan) {
        queryClient.setQueryData(cacheKeys.plans.detail(planId), context.previousPlan);
      }

      // Show error notification with rollback message
      toast.error('Failed to update plan. Changes reverted.');
    },

    onSuccess: () => {
      toast.success('Plan updated successfully');
    },

    onSettled: () => {
      // Refetch to sync with server
      queryClient.invalidateQueries({ queryKey: cacheKeys.plans.detail(planId) });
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
      const previousPlans = queryClient.getQueryData<Plan[]>(cacheKeys.plans.all);

      // Optimistically remove from cache
      queryClient.setQueryData<Plan[]>(cacheKeys.plans.all, (old = []) =>
        old.filter((plan) => plan.id !== planId)
      );

      return { previousPlans };
    },

    onError: (_err, _planId, context) => {
      // Rollback on error
      if (context?.previousPlans) {
        queryClient.setQueryData(cacheKeys.plans.all, context.previousPlans);
      }

      toast.error('Failed to delete plan. Changes reverted.');
    },

    onSuccess: () => {
      toast.success('Plan deleted successfully');
    },

    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: cacheKeys.plans.all });
    },
  });
}
```

### 3. Create Work Item Hooks with Status Transitions

Create `frontend/src/api/hooks/useWorkItems.ts`:

```typescript
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { cacheKeys } from '../cache-keys';
import * as workItemApi from '../endpoints/work-items';
import type { WorkItem } from '../types/models';
import { toast } from '../lib/toast';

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
 * Update work item status with optimistic update
 */
export function useUpdateWorkItemStatus(planId: string, workItemId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (status: WorkItem['status']) =>
      workItemApi.updateWorkItemStatus(planId, workItemId, status),

    onMutate: async (newStatus) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({
        queryKey: cacheKeys.plans.workItem(planId, workItemId),
      });

      // Snapshot previous value
      const previousWorkItem = queryClient.getQueryData<WorkItem>(
        cacheKeys.plans.workItem(planId, workItemId)
      );

      // Optimistically update status
      queryClient.setQueryData<WorkItem>(
        cacheKeys.plans.workItem(planId, workItemId),
        (old) => ({
          ...old!,
          status: newStatus,
          updatedAt: new Date(),
        })
      );

      return { previousWorkItem };
    },

    onError: (_err, _status, context) => {
      // Rollback on error
      if (context?.previousWorkItem) {
        queryClient.setQueryData(
          cacheKeys.plans.workItem(planId, workItemId),
          context.previousWorkItem
        );
      }

      toast.error('Failed to update status. Changes reverted.');
    },

    onSuccess: () => {
      toast.success('Status updated successfully');
    },

    onSettled: () => {
      // Refetch work items list and detail
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.workItem(planId, workItemId),
      });
      queryClient.invalidateQueries({
        queryKey: cacheKeys.plans.workItems(planId),
      });
    },
  });
}
```

### 4. Create Dependency Hooks

Create `frontend/src/api/hooks/useDependencies.ts`:

```typescript
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { cacheKeys } from '../cache-keys';
import * as dependencyApi from '../endpoints/dependencies';
import { toast } from '../lib/toast';

/**
 * Fetch unblocked work items for a plan
 */
export function useUnblockedWorkItems(planId: string) {
  return useQuery({
    queryKey: cacheKeys.plans.unblockedItems(planId),
    queryFn: () => dependencyApi.getUnblockedWorkItems(planId),
    enabled: !!planId,
    staleTime: 1 * 60 * 1000, // 1 minute (changes frequently)
  });
}

/**
 * Fetch dependency graph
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
 * Add dependency
 */
export function useAddDependency(planId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (dependency: { fromId: string; toId: string }) =>
      dependencyApi.addDependency(planId, dependency),

    onSuccess: () => {
      toast.success('Dependency added successfully');

      // Invalidate all dependency-related queries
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

    onError: () => {
      toast.error('Failed to add dependency');
    },
  });
}
```

### 5. Export All Hooks from Barrel File

Create `frontend/src/api/hooks/index.ts`:

```typescript
export * from './usePlans';
export * from './useEpics';
export * from './useWorkItems';
export * from './useDependencies';
export * from './useSync';
```

### 6. Write Unit Tests for Optimistic Update Rollback

Create `frontend/src/api/hooks/__tests__/usePlans.test.ts`:

```typescript
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useUpdatePlan } from '../usePlans';
import * as planApi from '../../endpoints/plans';
import * as toastLib from '../../lib/toast';

describe('useUpdatePlan Optimistic Updates', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    });
    vi.clearAllMocks();
  });

  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  it('shows optimistic update and rolls back on error', async () => {
    const planId = '123';
    const previousPlan = { id: planId, title: 'Old Title', status: 'active' };

    // Set initial cache data
    queryClient.setQueryData(['plans', planId], previousPlan);

    // Mock API to fail
    vi.spyOn(planApi, 'updatePlan').mockRejectedValue(new Error('Network error'));
    const toastSpy = vi.spyOn(toastLib, 'toast');

    const { result } = renderHook(() => useUpdatePlan(planId), { wrapper });

    // Trigger mutation
    result.current.mutate({ title: 'New Title' });

    // Wait for optimistic update
    await waitFor(() => {
      const cachedPlan = queryClient.getQueryData(['plans', planId]);
      expect(cachedPlan).toMatchObject({ title: 'New Title' });
    });

    // Wait for rollback after error
    await waitFor(() => {
      const cachedPlan = queryClient.getQueryData(['plans', planId]);
      expect(cachedPlan).toEqual(previousPlan); // Rolled back to original
    });

    // Verify error toast shown
    expect(toastSpy).toHaveBeenCalledWith('Failed to update plan. Changes reverted.');
  });
});
```

## Additional Notes

### Cache Key Hierarchy

**Pattern:** Always include parent IDs in cache keys to respect aggregate boundaries.

```typescript
// Good: Respects Plan aggregate
['plans', planId, 'epics']
['plans', planId, 'work-items', workItemId]

// Bad: Violates aggregate boundaries
['epic', epicId]  // Epic should always be in context of Plan
['work-items']     // Missing Plan context
```

### Optimistic Update UX Pattern

1. **Immediate Feedback:** Show change instantly (optimistic update)
2. **Background Sync:** Send request to server
3. **Success:** Keep optimistic update, show success toast
4. **Error:** Rollback to previous value, show error toast with "Changes reverted" message

### Cache Invalidation Strategy

- **Hierarchical Invalidation:** Invalidating `['plans']` invalidates all plan-related queries
- **Specific Invalidation:** Invalidating `['plans', id]` only invalidates that plan
- **Multi-Level Invalidation:** After updating work item, invalidate both detail and list queries

### Stale Time Configuration

- **Plans:** 5 minutes (changes infrequently)
- **Work Items:** 2 minutes (changes moderately)
- **Unblocked Items:** 1 minute (changes frequently as dependencies update)

## Test Cases

### Optimistic Update - Success
1. Set initial cache data (plan with title "Old Title")
2. Call `updatePlan.mutate({ title: "New Title" })`
3. Verify cache immediately shows "New Title"
4. Verify success toast shown

### Optimistic Update - Error Rollback
1. Set initial cache data (plan with title "Old Title")
2. Mock API to return error
3. Call `updatePlan.mutate({ title: "New Title" })`
4. Verify cache immediately shows "New Title"
5. Wait for error
6. Verify cache rolls back to "Old Title"
7. Verify error toast shown: "Failed to update plan. Changes reverted."

### Cache Invalidation Hierarchy
1. Update work item status
2. Verify both work item detail and work items list queries invalidated
3. Verify unblocked items query invalidated (depends on status)

### Conditional Query Execution
1. Call `usePlan('')` with empty ID
2. Verify query does not execute (enabled: false)

## How It Contributes to the Overall Execution Plan

React Query hooks are the **server state management layer** that:
- **Abstracts Data Fetching:** Components use hooks, not imperative API calls
- **Handles Caching:** Reduce redundant API calls with intelligent caching
- **Provides Optimistic UX:** Users see changes immediately, even on slow networks
- **Respects Aggregates:** Cache keys mirror domain model structure (DDD)

**Unblocks:**
- Phase 2: Plans Management (uses `usePlans`, `useCreatePlan`)
- Phase 3: Epics Management (uses `useEpics`)
- Phase 4: Work Items Management (uses `useWorkItems`)
- All subsequent phases (all features rely on React Query hooks)

## How It Applies DDD, Clean Architecture, Clean Code, and SOLID Principles

### DDD (Domain-Driven Design)
- **Aggregate Boundaries:** Cache keys respect Plan aggregate (Plan → Epics → WorkItems)
- **Ubiquitous Language:** Hook names match domain terminology (`usePlans`, not `usePlanData`)

### Clean Architecture
- **Use Cases:** Hooks act as use cases in application layer
- **Dependency Rule:** UI components depend on hooks (interfaces), not API client directly
- **Data Flow:** UI → Hooks → API Client → Backend

### Clean Code
- **Descriptive Names:** `usePlans`, `useCreatePlan` (clear intent)
- **Single Responsibility:** Each hook manages one resource or operation
- **Error Handling:** Graceful error states with user feedback (toast notifications)

### SOLID Principles
- **SRP:** Each hook has single responsibility (one query or mutation)
- **OCP:** Easy to add new hooks without modifying existing ones
- **DIP:** Components depend on hook abstractions, not concrete implementations

## References

- Phase 0 Task 7: State Management Architecture (React Query configuration)
- Task 1.2: API Client (endpoints used by hooks)
- TanStack Query: https://tanstack.com/query/latest
- Optimistic Updates: https://tkdodo.eu/blog/optimistic-updates-in-react-query
