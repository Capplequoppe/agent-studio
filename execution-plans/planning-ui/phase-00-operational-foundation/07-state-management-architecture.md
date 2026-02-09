# Task 0.7: State Management Architecture

## Status
✅ **Complete** (2026-02-09)

## Description

Define and document the state management architecture for the Planning UI application. This addresses **Critical Finding C-1** (Missing State Management Architecture) by establishing clear patterns for managing different types of state: server state, local UI state, and form state.

State management architecture includes:
- **Server State:** TanStack React Query for API data (caching, optimistic updates, background refetching)
- **Local UI State:** React Context or Zustand for transient UI state (filters, modal state, preferences)
- **Form State:** React Hook Form or native useState for form management
- **Clear Guidelines:** When to use each state management solution

## Acceptance Criteria

- [x] React Query configured with cache key strategy
- [x] React Query DevTools integrated for debugging
- [x] Cache key naming convention documented (hierarchical, aggregate-based)
- [x] Optimistic update patterns documented with examples
- [x] Local UI state strategy documented (Zustand decision matrix)
- [x] Form state strategy documented (React Hook Form vs useState decision matrix)
- [x] State management architecture guide created (ARCHITECTURE.md)
- [x] Example implementations for each state type (useIdentities, useUIStore, IdentityForm)
- [x] Cache invalidation strategy documented
- [x] Multi-user conflict handling strategy documented

## Implementation Steps

### 1. Install State Management Dependencies

```bash
cd frontend
pnpm add @tanstack/react-query @tanstack/react-query-devtools
pnpm add zustand  # Optional: only if needed for complex local UI state
pnpm add react-hook-form zod @hookform/resolvers  # For form validation
```

### 2. Configure React Query

Create `frontend/src/lib/react-query.ts`:

```typescript
import { QueryClient } from '@tanstack/react-query';

/**
 * Global query client configuration
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Stale time: data remains fresh for 5 minutes
      staleTime: 5 * 60 * 1000,

      // Cache time: data kept in cache for 30 minutes after becoming stale
      gcTime: 30 * 60 * 1000,

      // Retry failed requests
      retry: (failureCount, error: any) => {
        // Don't retry on 4xx errors (client errors)
        if (error?.response?.status >= 400 && error?.response?.status < 500) {
          return false;
        }
        return failureCount < 3;
      },

      // Refetch on window focus (detect stale data when user returns to tab)
      refetchOnWindowFocus: true,

      // Refetch on reconnect (sync after network interruption)
      refetchOnReconnect: true,
    },

    mutations: {
      // Retry mutations once on network errors
      retry: 1,
    },
  },
});
```

### 3. Integrate React Query in App

Update `frontend/src/main.tsx`:

```typescript
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { queryClient } from './lib/react-query';
import { App } from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  </StrictMode>
);
```

### 4. Define Cache Key Strategy

Create `frontend/src/api/cache-keys.ts`:

```typescript
/**
 * Hierarchical cache key strategy
 *
 * Pattern: ['resource', id?, 'relation'?, relationId?]
 *
 * Examples:
 * - All plans: ['plans']
 * - Single plan: ['plans', planId]
 * - Plan's epics: ['plans', planId, 'epics']
 * - Single epic: ['plans', planId, 'epics', epicId]
 * - Plan's work items: ['plans', planId, 'work-items']
 *
 * Benefits:
 * - Easy invalidation (invalidate ['plans'] to refetch all plan queries)
 * - No accidental invalidation (invalidating plan doesn't invalidate unrelated epics)
 * - Clear hierarchy (respects aggregate boundaries)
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

### 5. Create Server State Hooks (React Query)

Create `frontend/src/api/hooks/usePlans.ts`:

```typescript
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { planningClient } from '../planning-client';
import { cacheKeys } from '../cache-keys';
import type { Plan, CreatePlanDto, UpdatePlanDto } from '../types';

/**
 * Fetch all plans
 */
export function usePlans() {
  return useQuery({
    queryKey: cacheKeys.plans.all,
    queryFn: async () => {
      const response = await planningClient.get<Plan[]>('/plans');
      return response.data;
    },
  });
}

/**
 * Fetch single plan
 */
export function usePlan(id: string) {
  return useQuery({
    queryKey: cacheKeys.plans.detail(id),
    queryFn: async () => {
      const response = await planningClient.get<Plan>(`/plans/${id}`);
      return response.data;
    },
    enabled: !!id, // Only fetch if id exists
  });
}

/**
 * Create plan with optimistic update
 */
export function useCreatePlan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CreatePlanDto) => {
      const response = await planningClient.post<Plan>('/plans', data);
      return response.data;
    },

    onMutate: async (newPlan) => {
      // Cancel outgoing refetches to prevent overwriting optimistic update
      await queryClient.cancelQueries({ queryKey: cacheKeys.plans.all });

      // Snapshot previous value
      const previousPlans = queryClient.getQueryData<Plan[]>(cacheKeys.plans.all);

      // Optimistically update to new value
      queryClient.setQueryData<Plan[]>(cacheKeys.plans.all, (old = []) => [
        { ...newPlan, id: 'temp-id', createdAt: new Date().toISOString() } as Plan,
        ...old,
      ]);

      return { previousPlans };
    },

    onError: (_err, _newPlan, context) => {
      // Rollback on error
      if (context?.previousPlans) {
        queryClient.setQueryData(cacheKeys.plans.all, context.previousPlans);
      }
    },

    onSettled: () => {
      // Refetch after mutation (success or error)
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
    mutationFn: async (data: UpdatePlanDto) => {
      const response = await planningClient.patch<Plan>(`/plans/${planId}`, data);
      return response.data;
    },

    onMutate: async (updatedFields) => {
      await queryClient.cancelQueries({ queryKey: cacheKeys.plans.detail(planId) });

      const previousPlan = queryClient.getQueryData<Plan>(cacheKeys.plans.detail(planId));

      queryClient.setQueryData<Plan>(cacheKeys.plans.detail(planId), (old) => ({
        ...old!,
        ...updatedFields,
        updatedAt: new Date().toISOString(),
      }));

      return { previousPlan };
    },

    onError: (_err, _data, context) => {
      if (context?.previousPlan) {
        queryClient.setQueryData(cacheKeys.plans.detail(planId), context.previousPlan);
      }
    },

    onSettled: () => {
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
    mutationFn: async (planId: string) => {
      await planningClient.delete(`/plans/${planId}`);
    },

    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: cacheKeys.plans.all });
    },
  });
}
```

### 6. Create Local UI State (Zustand)

Create `frontend/src/stores/ui-store.ts`:

```typescript
import { create } from 'zustand';
import { devtools } from 'zustand/middleware';

interface UIState {
  // Modal state
  isCreatePlanModalOpen: boolean;
  openCreatePlanModal: () => void;
  closeCreatePlanModal: () => void;

  // Filter state
  selectedEpicFilter: string | null;
  setSelectedEpicFilter: (epicId: string | null) => void;

  // View preferences
  kanbanViewMode: 'compact' | 'detailed';
  setKanbanViewMode: (mode: 'compact' | 'detailed') => void;
}

/**
 * Local UI state store
 * Use for: modal state, filters, view preferences, transient UI state
 * DO NOT use for: server data (use React Query), form state (use React Hook Form)
 */
export const useUIStore = create<UIState>()(
  devtools(
    (set) => ({
      // Modal state
      isCreatePlanModalOpen: false,
      openCreatePlanModal: () => set({ isCreatePlanModalOpen: true }),
      closeCreatePlanModal: () => set({ isCreatePlanModalOpen: false }),

      // Filter state
      selectedEpicFilter: null,
      setSelectedEpicFilter: (epicId) => set({ selectedEpicFilter: epicId }),

      // View preferences
      kanbanViewMode: 'detailed',
      setKanbanViewMode: (mode) => set({ kanbanViewMode: mode }),
    }),
    { name: 'UI Store' }
  )
);
```

### 7. Create Form State Example (React Hook Form)

Create `frontend/src/components/planning/PlanForm.tsx`:

```typescript
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

const planSchema = z.object({
  title: z.string().min(1, 'Title is required').max(100, 'Title too long'),
  description: z.string().max(500, 'Description too long').optional(),
});

type PlanFormData = z.infer<typeof planSchema>;

interface Props {
  onSubmit: (data: PlanFormData) => void;
  defaultValues?: Partial<PlanFormData>;
}

export function PlanForm({ onSubmit, defaultValues }: Props) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<PlanFormData>({
    resolver: zodResolver(planSchema),
    defaultValues,
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <div>
        <label htmlFor="title">Title</label>
        <input {...register('title')} id="title" />
        {errors.title && <span>{errors.title.message}</span>}
      </div>

      <div>
        <label htmlFor="description">Description</label>
        <textarea {...register('description')} id="description" />
        {errors.description && <span>{errors.description.message}</span>}
      </div>

      <button type="submit" disabled={isSubmitting}>
        {isSubmitting ? 'Saving...' : 'Save'}
      </button>
    </form>
  );
}
```

### 8. Document State Management Architecture

Create `execution-plans/planning-ui/ARCHITECTURE.md`:

```markdown
# Planning UI - State Management Architecture

## Overview

The Planning UI uses a **three-tier state management strategy**:

1. **Server State** - React Query (data from API)
2. **Local UI State** - Zustand (transient UI state)
3. **Form State** - React Hook Form (form validation and submission)

## Decision Matrix: Which State Management to Use?

| State Type | Solution | Examples |
|------------|----------|----------|
| **API Data** (cached, synced with backend) | React Query | Plans, epics, work items |
| **Derived Data** (computed from API data) | React Query + `select` | Filtered lists, sorted data |
| **Transient UI State** (not persisted) | Zustand or Context | Modal open/close, filters, view mode |
| **Form State** (validation, submission) | React Hook Form | Create plan form, edit work item form |
| **Component-Local State** (isolated to one component) | useState | Input focus, hover state |

## React Query: Server State Management

### When to Use
- Fetching data from API
- Caching API responses
- Optimistic updates (show changes immediately, rollback on error)
- Background refetching (keep data fresh)

### Cache Key Strategy

**Pattern:** Hierarchical keys respecting aggregate boundaries

```typescript
// Good: Hierarchical, respects aggregates
['plans', planId, 'epics']
['plans', planId, 'work-items', workItemId]

// Bad: Flat, violates aggregate boundaries
['epic', epicId]  // Epic exists within Plan aggregate
['work-items']     // Missing plan context
```

### Optimistic Update Pattern

```typescript
onMutate: async (newData) => {
  // 1. Cancel outgoing refetches
  await queryClient.cancelQueries({ queryKey: cacheKeys.plans.all });

  // 2. Snapshot previous value (for rollback)
  const previous = queryClient.getQueryData(cacheKeys.plans.all);

  // 3. Optimistically update cache
  queryClient.setQueryData(cacheKeys.plans.all, (old) => [...old, newData]);

  return { previous };
},

onError: (err, newData, context) => {
  // Rollback on error
  queryClient.setQueryData(cacheKeys.plans.all, context.previous);
},

onSettled: () => {
  // Refetch to sync with server (success or error)
  queryClient.invalidateQueries({ queryKey: cacheKeys.plans.all });
},
```

## Zustand: Local UI State Management

### When to Use
- Modal open/close state
- Filters and search queries
- View preferences (compact vs detailed)
- Sidebar expanded/collapsed

### When NOT to Use
- API data (use React Query)
- Form state (use React Hook Form)
- Component-local state (use useState)

### Example

```typescript
const useUIStore = create((set) => ({
  isModalOpen: false,
  openModal: () => set({ isModalOpen: true }),
  closeModal: () => set({ isModalOpen: false }),
}));

// Usage in component
function MyComponent() {
  const { isModalOpen, openModal, closeModal } = useUIStore();
  // ...
}
```

## React Hook Form: Form State Management

### When to Use
- Forms with validation
- Complex multi-step forms
- Forms with conditional fields

### When NOT to Use
- Simple single-input forms (use useState)
- Read-only forms (use React Query for data display)

### Example

```typescript
const { register, handleSubmit, formState: { errors } } = useForm({
  resolver: zodResolver(schema),
  defaultValues: initialData,
});

<form onSubmit={handleSubmit(onSubmit)}>
  <input {...register('title')} />
  {errors.title && <span>{errors.title.message}</span>}
</form>
```

## Multi-User Conflict Handling

### Strategy: Optimistic UI with Graceful Degradation

1. **Optimistic Update:** Show changes immediately
2. **Background Sync:** Refetch in background to detect conflicts
3. **Conflict Detection:** Compare local version with server version
4. **Rollback:** If conflict detected, revert to server version and notify user

### Example: Concurrent Work Item Status Change

```
User A: Changes work item status to "In Progress"
User B: Changes same work item status to "Blocked" (1 second later)

Flow:
1. User A sees "In Progress" immediately (optimistic)
2. User A's mutation succeeds on server
3. User B sees "Blocked" immediately (optimistic)
4. User B's mutation succeeds on server (overwrites A's change)
5. User A's background refetch detects change to "Blocked"
6. User A's UI updates to "Blocked" (no rollback, server is source of truth)
```

**Note:** No real-time collaboration (WebSockets) in MVP. Background refetch is sufficient for small teams.
```

## Additional Notes

### React Query Best Practices

- **Use `staleTime` wisely:** Data doesn't need to refetch on every render
- **Aggressive caching:** Cache for 30 minutes, but refetch on window focus
- **Optimistic updates:** Always provide rollback context
- **Error handling:** Use `onError` callback to show user-friendly messages

### Zustand vs Context

**Use Zustand when:**
- State is global (accessed from many components)
- State updates frequently
- Performance is critical (Zustand doesn't cause re-renders of entire tree)

**Use Context when:**
- State is scoped (only used in one subtree)
- State updates infrequently
- Simplicity is preferred over performance

### Debugging State

- **React Query:** Use React Query DevTools (shows cache, queries, mutations)
- **Zustand:** Use Redux DevTools extension (shows state history)
- **React Hook Form:** Use React Hook Form DevTools

## Test Cases

N/A (this is an architecture task, not implementation)

## How It Contributes to the Overall Execution Plan

This task establishes **state management discipline** that prevents:
- **Prop Drilling:** Context and Zustand eliminate deep prop passing
- **Stale Data:** React Query background refetching keeps data fresh
- **Inconsistent State:** Single source of truth for server state (React Query cache)
- **Complex Forms:** React Hook Form simplifies validation and submission

**Unblocks:**
- Phase 1: Foundation & Setup (Task 1.3: React Query Hooks)
- All implementation phases (all features rely on state management)

## How It Applies DDD, Clean Architecture, Clean Code and SOLID Principles

### Clean Architecture
- **Separation of Concerns:** Server state (React Query) separate from UI state (Zustand) separate from form state (React Hook Form)
- **Dependency Rule:** UI components depend on state management hooks (interfaces), not direct API calls

### SOLID Principles
- **Single Responsibility Principle:** Each state management solution has one responsibility
- **Interface Segregation Principle:** Components only import the state they need (not entire store)

### Clean Code
- **Explicit Over Implicit:** Cache keys make dependencies explicit
- **Single Source of Truth:** React Query cache is the source of truth for server data
