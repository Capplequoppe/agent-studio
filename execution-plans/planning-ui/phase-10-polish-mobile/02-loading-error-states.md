# Task 10.2: Loading and Error States

## Status: Deferred to Post-MVP

**This task will be implemented after MVP validation with users.**

After validating core planning functionality (Phases 0-4) with real users, return to this task to implement comprehensive loading/error states based on validated user workflows. Basic loading states and error boundaries are included in Phase 1 (Foundation).

## Description

Implement comprehensive loading skeletons, error boundaries, and retry logic across all Planning UI pages. Ensures graceful degradation and clear communication during failures.

## Acceptance Criteria

- [ ] Skeleton loaders for all list views:
  - Plan list skeleton
  - Epic list skeleton
  - Work item list skeleton
  - Kanban board skeleton
  - Table skeleton
- [ ] Skeleton loaders match content layout
- [ ] Animated shimmer effect on skeletons
- [ ] Spinner for detail views during fetch
- [ ] Progress bars for long operations (sync, import, export)
- [ ] Error boundaries at route level
- [ ] Error boundaries handle component crashes gracefully
- [ ] Network error handling:
  - Retry button for failed requests
  - Offline indicator when network unavailable
  - Auto-retry with exponential backoff
- [ ] HTTP error handling:
  - 404: "Not Found" page with navigation
  - 403: "Unauthorized" message
  - 500: "Server Error" with retry
- [ ] Toast notifications for mutation errors
- [ ] Inline validation errors on forms
- [ ] Loading overlays don't block navigation
- [ ] Loading states accessible (ARIA live regions)
- [ ] No TypeScript errors (`pnpm typecheck`)

## How It Contributes to the Overall Execution Plan

Robust error handling and loading states create a polished, professional experience. Users know what's happening and can recover from errors without frustration.

## How It Applies DDD, Clean Architecture, Clean Code, and SOLID Principles

- **DDD**: Error handling doesn't alter domain logic
- **Clean Architecture**:
  - Error boundaries in presentation layer
  - Retry logic in infrastructure layer (API client)
  - Error types defined in domain layer
- **Clean Code**:
  - Consistent error message formatting
  - Reusable loading/error components
  - Clear recovery paths
- **SOLID**:
  - **SRP**: Error boundary handles errors, component handles content
  - **OCP**: Easy to add error types without changing boundaries
  - **DIP**: Components depend on loading/error interfaces

## Test Cases

```typescript
// Manual testing workflow - Loading states
// 1. Navigate to /plans
// 2. Kill backend temporarily
// 3. Refresh page
// 4. Skeleton loader displays:
//    - 3 card skeletons in grid
//    - Skeletons shimmer (animated)
//    - Layout matches real plan cards
// 5. Restore backend
// 6. Real data loads, skeletons disappear
// 7. Navigate to /plans/:id/work-items
// 8. Work items load
// 9. Kill backend
// 10. Navigate to different plan
// 11. Skeleton loader displays
// 12. Restore backend - loads

// Manual testing workflow - Progress bars
// 13. Navigate to /plans/:id/sync
// 14. Click "Sync" button
// 15. Progress bar appears:
//     - Shows percentage: "Syncing... 45%"
//     - Smooth animation
//     - Doesn't block navigation
// 16. Sync completes - progress bar disappears

// Manual testing workflow - Error boundaries
// 17. Modify component to throw error (testing only):
//     throw new Error('Test error');
// 18. Navigate to page with error
// 19. Error boundary catches error
// 20. Error UI displays:
//     - "Something went wrong"
//     - Error message
//     - "Reload Page" button
//     - "Go to Dashboard" link
// 21. Click "Reload Page" - page reloads
// 22. Error persists (if not fixed)
// 23. Click "Go to Dashboard" - navigates away

// Manual testing workflow - Network errors
// 24. Kill backend
// 25. Navigate to /plans
// 26. Network error displays:
//     - "Unable to load plans"
//     - "Check your connection or try again"
//     - "Retry" button
// 27. Click "Retry" button
// 28. Loading spinner shows
// 29. Error persists (backend still down)
// 30. Restore backend
// 31. Click "Retry" - data loads successfully

// Manual testing workflow - HTTP errors
// 32. Navigate to /plans/invalid-id-9999
// 33. 404 error page displays:
//     - "Plan not found"
//     - "This plan doesn't exist or has been deleted"
//     - "View All Plans" button
//     - "Go to Dashboard" link
// 34. Click "View All Plans" - navigates to /plans
// 35. Modify API to return 403
// 36. Error displays: "You don't have access to this plan"

// Manual testing workflow - Mutation errors
// 37. Navigate to plan detail
// 38. Click "Delete Plan"
// 39. Kill backend
// 40. Confirm delete
// 41. Toast notification: "Failed to delete plan. Please try again."
// 42. Plan remains in list (rollback)
// 43. Restore backend
// 44. Retry delete - succeeds

// Manual testing workflow - Form validation
// 45. Navigate to /plans/new
// 46. Leave title empty
// 47. Click "Create Plan"
// 48. Inline error: "Title is required"
// 49. Error appears below title input (red text)
// 50. Enter title
// 51. Error disappears
// 52. Submit form - succeeds

// Offline handling
// 53. Disconnect network (DevTools offline mode)
// 54. Try to load page
// 55. Offline indicator appears
// 56. Message: "You're offline. Some features may not work."
// 57. Reconnect network
// 58. Indicator disappears
// 59. Auto-retry pending requests
```

## Additional Notes

- Skeleton loader implementation:
  ```tsx
  function PlanListSkeleton() {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="p-4 bg-white rounded-lg border animate-pulse">
            <div className="h-6 bg-gray-200 rounded w-3/4 mb-2" />
            <div className="h-4 bg-gray-200 rounded w-full mb-1" />
            <div className="h-4 bg-gray-200 rounded w-5/6 mb-4" />
            <div className="h-2 bg-gray-200 rounded w-full mb-4" />
            <div className="flex gap-2">
              <div className="h-6 bg-gray-200 rounded w-16" />
              <div className="h-6 bg-gray-200 rounded w-20" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  // Tailwind shimmer animation (tailwind.config.js)
  module.exports = {
    theme: {
      extend: {
        animation: {
          pulse: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        },
      },
    },
  };
  ```

- Error boundary component:
  ```tsx
  class ErrorBoundary extends React.Component<Props, State> {
    constructor(props: Props) {
      super(props);
      this.state = { hasError: false, error: null };
    }

    static getDerivedStateFromError(error: Error) {
      return { hasError: true, error };
    }

    componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
      console.error('Error caught by boundary:', error, errorInfo);
      // Log to error tracking service (Sentry, etc.)
    }

    render() {
      if (this.state.hasError) {
        return (
          <div className="flex flex-col items-center justify-center min-h-screen p-4">
            <div className="text-6xl mb-4">⚠️</div>
            <h1 className="text-2xl font-bold mb-2">Something went wrong</h1>
            <p className="text-gray-600 mb-4 text-center max-w-md">
              {this.state.error?.message || 'An unexpected error occurred'}
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => window.location.reload()}
                className="px-4 py-2 bg-blue-600 text-white rounded"
              >
                Reload Page
              </button>
              <Link
                to="/"
                className="px-4 py-2 border rounded"
              >
                Go to Dashboard
              </Link>
            </div>
          </div>
        );
      }

      return this.props.children;
    }
  }

  // Usage
  <ErrorBoundary>
    <PlanDetailPage />
  </ErrorBoundary>
  ```

- Network error handling:
  ```tsx
  function PlansList() {
    const { data, isLoading, isError, error, refetch } = useQuery({
      queryKey: ['plans'],
      queryFn: api.getPlans,
      retry: 3,
      retryDelay: attemptIndex => Math.min(1000 * 2 ** attemptIndex, 30000),
    });

    if (isLoading) {
      return <PlanListSkeleton />;
    }

    if (isError) {
      return (
        <ErrorState
          title="Unable to load plans"
          message={error.message || 'Check your connection or try again'}
          onRetry={refetch}
        />
      );
    }

    return <PlansGrid plans={data} />;
  }

  function ErrorState({ title, message, onRetry }: Props) {
    return (
      <div className="flex flex-col items-center justify-center p-8">
        <div className="text-5xl mb-4">⚠️</div>
        <h3 className="text-xl font-semibold mb-2">{title}</h3>
        <p className="text-gray-600 mb-6 text-center">{message}</p>
        <button
          onClick={onRetry}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          Retry
        </button>
      </div>
    );
  }
  ```

- 404 page:
  ```tsx
  function NotFoundPage() {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-4">
        <div className="text-6xl mb-4">404</div>
        <h1 className="text-2xl font-bold mb-2">Page not found</h1>
        <p className="text-gray-600 mb-6 text-center">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="flex gap-2">
          <Link to="/plans" className="px-4 py-2 bg-blue-600 text-white rounded">
            View All Plans
          </Link>
          <Link to="/" className="px-4 py-2 border rounded">
            Go to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  // Router configuration
  <Routes>
    <Route path="*" element={<NotFoundPage />} />
  </Routes>
  ```

- Inline form validation:
  ```tsx
  function CreatePlanForm() {
    const [title, setTitle] = useState('');
    const [errors, setErrors] = useState<Record<string, string>>({});

    const handleSubmit = (e: React.FormEvent) => {
      e.preventDefault();

      const validationErrors: Record<string, string> = {};

      if (!title.trim()) {
        validationErrors.title = 'Title is required';
      }

      if (Object.keys(validationErrors).length > 0) {
        setErrors(validationErrors);
        return;
      }

      // Submit form
    };

    return (
      <form onSubmit={handleSubmit}>
        <div>
          <label>Title</label>
          <input
            type="text"
            value={title}
            onChange={e => {
              setTitle(e.target.value);
              if (errors.title) {
                setErrors(prev => ({ ...prev, title: '' }));
              }
            }}
            className={errors.title ? 'border-red-500' : ''}
          />
          {errors.title && (
            <p className="text-sm text-red-600 mt-1">{errors.title}</p>
          )}
        </div>
      </form>
    );
  }
  ```

- React Query global error handling:
  ```tsx
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: 3,
        retryDelay: attemptIndex => Math.min(1000 * 2 ** attemptIndex, 30000),
        onError: (error) => {
          console.error('Query error:', error);
        },
      },
      mutations: {
        onError: (error: ApiError) => {
          toast.error(error.message || 'Something went wrong. Please try again.');
        },
      },
    },
  });
  ```

- Consider adding error tracking (Sentry, LogRocket)
- Add ARIA live regions for loading announcements
- Test error recovery flows thoroughly

## References

- React Error Boundaries: https://react.dev/reference/react/Component#catching-rendering-errors-with-an-error-boundary
- React Query error handling: https://tanstack.com/query/latest/docs/react/guides/query-retries
- Loading skeleton patterns: https://uxdesign.cc/what-you-should-know-about-skeleton-screens-a820c45a571a
