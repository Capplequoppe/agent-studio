# Planning UI - State Management Architecture

## Overview

The Planning UI uses a **three-tier state management strategy**:

1. **Server State** - React Query (data from API)
2. **Local UI State** - Zustand (transient UI state)
3. **Form State** - React Hook Form (form validation and submission)

## Decision Matrix: Which State Management to Use?

| State Type | Solution | Examples |
|------------|----------|----------|
| **API Data** (cached, synced with backend) | React Query | Identities, skills, subagents, tasks, sessions |
| **Derived Data** (computed from API data) | React Query + `select` | Filtered lists, sorted data |
| **Transient UI State** (not persisted) | Zustand or Context | Modal open/close, filters, view mode |
| **Form State** (validation, submission) | React Hook Form | Create identity form, edit skill form |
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
// Good: Hierarchical, clear resource hierarchy
['identities']
['identities', identityId]
['sessions', sessionId]

// Bad: Flat or unclear hierarchy
['all-data']           // Too generic
['identity' + identityId]  // String concatenation, not array
```

**Benefits:**
- Easy invalidation: `invalidateQueries({ queryKey: ['identities'] })` refetches all identity queries
- No accidental invalidation: Invalidating identities doesn't affect sessions
- Clear hierarchy: Follows RESTful resource patterns

### Configuration

```typescript
// src/lib/react-query.ts
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,        // 5 minutes fresh
      gcTime: 30 * 60 * 1000,           // 30 minutes in cache
      refetchOnWindowFocus: true,       // Sync when user returns
      refetchOnReconnect: true,         // Sync after network interruption
      retry: (failureCount, error) => {
        // Don't retry client errors (4xx)
        const status = error?.response?.status;
        if (status >= 400 && status < 500) return false;
        return failureCount < 3;
      },
    },
  },
});
```

### Optimistic Update Pattern

```typescript
export function useCreateIdentity() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data) => identitiesApi.create(data),

    onMutate: async (newData) => {
      // 1. Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: cacheKeys.identities.all });

      // 2. Snapshot previous value (for rollback)
      const previous = queryClient.getQueryData(cacheKeys.identities.all);

      // 3. Optimistically update cache
      queryClient.setQueryData(cacheKeys.identities.all, (old) => [
        { ...newData, id: 'temp-id' },
        ...old,
      ]);

      return { previous };
    },

    onError: (err, newData, context) => {
      // Rollback on error
      queryClient.setQueryData(cacheKeys.identities.all, context.previous);
    },

    onSettled: () => {
      // Refetch to sync with server (success or error)
      queryClient.invalidateQueries({ queryKey: cacheKeys.identities.all });
    },
  });
}
```

## Zustand: Local UI State Management

### When to Use
- Modal open/close state
- Filters and search queries
- View preferences (grid vs list, compact vs detailed)
- Sidebar expanded/collapsed
- Global UI flags

### When NOT to Use
- API data (use React Query)
- Form state (use React Hook Form)
- Component-local state (use useState)

### Example

```typescript
// src/stores/ui-store.ts
export const useUIStore = create((set) => ({
  isModalOpen: false,
  openModal: () => set({ isModalOpen: true }),
  closeModal: () => set({ isModalOpen: false }),
}));

// Usage in component
function MyComponent() {
  const { isModalOpen, openModal, closeModal } = useUIStore();

  return (
    <>
      <button onClick={openModal}>Open</button>
      {isModalOpen && <Modal onClose={closeModal} />}
    </>
  );
}
```

### Zustand vs Context

**Use Zustand when:**
- State is global (accessed from many components)
- State updates frequently
- Performance is critical (Zustand doesn't cause re-renders of entire tree)

**Use Context when:**
- State is scoped (only used in one subtree)
- State updates infrequently
- Simplicity is preferred over performance

## React Hook Form: Form State Management

### When to Use
- Forms with validation
- Complex multi-step forms
- Forms with conditional fields
- Forms with async validation

### When NOT to Use
- Simple single-input forms (use useState)
- Read-only forms (use React Query for data display)

### Example

```typescript
// src/components/IdentityForm.tsx
const identitySchema = z.object({
  name: z.string().min(1, 'Name is required'),
  description: z.string().max(500).optional(),
});

type IdentityFormData = z.infer<typeof identitySchema>;

function IdentityForm({ onSubmit }) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<IdentityFormData>({
    resolver: zodResolver(identitySchema),
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <input {...register('name')} />
      {errors.name && <span>{errors.name.message}</span>}

      <button type="submit" disabled={isSubmitting}>
        {isSubmitting ? 'Saving...' : 'Save'}
      </button>
    </form>
  );
}
```

## Multi-User Conflict Handling

### Strategy: Optimistic UI with Graceful Degradation

1. **Optimistic Update:** Show changes immediately
2. **Background Sync:** Refetch in background to detect conflicts
3. **Conflict Detection:** Compare local version with server version
4. **Rollback:** If conflict detected, revert to server version and notify user

### Example: Concurrent Updates

```
User A: Changes task status to "In Progress"
User B: Changes same task status to "Blocked" (1 second later)

Flow:
1. User A sees "In Progress" immediately (optimistic)
2. User A's mutation succeeds on server
3. User B sees "Blocked" immediately (optimistic)
4. User B's mutation succeeds on server (overwrites A's change)
5. User A's background refetch detects change to "Blocked"
6. User A's UI updates to "Blocked" (no rollback, server is source of truth)
```

**Note:** No real-time collaboration (WebSockets) in MVP. Background refetch (every 5 minutes + on window focus) is sufficient for small teams.

## Cache Invalidation Strategy

### When to Invalidate

**After mutations:**
```typescript
onSuccess: () => {
  // Invalidate list query after creating/deleting
  queryClient.invalidateQueries({ queryKey: cacheKeys.identities.all });

  // Invalidate detail query after updating
  queryClient.invalidateQueries({ queryKey: cacheKeys.identities.detail(id) });
}
```

**On user actions:**
```typescript
// Refresh button
<button onClick={() => queryClient.invalidateQueries()}>
  Refresh All
</button>

// Pull-to-refresh
<RefreshControl
  onRefresh={() => queryClient.refetchQueries({ active: true })}
/>
```

**Automatic:**
- On window focus (configured globally)
- On reconnect (configured globally)
- When data becomes stale (after `staleTime`)

## Debugging State

### React Query DevTools
```typescript
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';

<QueryClientProvider client={queryClient}>
  <App />
  <ReactQueryDevtools initialIsOpen={false} />
</QueryClientProvider>
```

### Zustand DevTools
```typescript
import { devtools } from 'zustand/middleware';

export const useUIStore = create(
  devtools((set) => ({ /* ... */ }), { name: 'UI Store' })
);
```

Open Redux DevTools extension to see Zustand state history.

### React Hook Form DevTools
```typescript
import { DevTool } from '@hookform/devtools';

function MyForm() {
  const { control } = useForm();

  return (
    <>
      <form>...</form>
      <DevTool control={control} />
    </>
  );
}
```

## Best Practices

### React Query
- **Use `staleTime` wisely:** Data doesn't need to refetch on every render (default: 5 minutes)
- **Aggressive caching:** Cache for 30 minutes, but refetch on window focus
- **Optimistic updates:** Always provide rollback context
- **Error handling:** Use `onError` callback to show user-friendly messages
- **Hierarchical keys:** Use array keys `['resource', id]` not string keys

### Zustand
- **Keep it simple:** Store only UI state, not derived data
- **Use selectors:** `useUIStore((state) => state.isModalOpen)` prevents unnecessary re-renders
- **DevTools:** Enable devtools middleware for debugging

### React Hook Form
- **Schema validation:** Use Zod for type-safe validation
- **Default values:** Provide defaults for better UX
- **Disabled state:** Disable form during submission to prevent double-submit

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
- **Fail Fast:** Zod validation fails immediately on invalid input
