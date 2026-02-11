# Task 10.2: Loading and Error States - Quick Reference

## New Components

### ProgressBar

```tsx
import { ProgressBar } from '@/components/ui';

// Basic
<ProgressBar value={50} />

// With label
<ProgressBar value={75} label="Syncing..." />

// Cancellable
<ProgressBar value={60} label="Uploading..." onCancel={() => cancel()} />

// Sizes
<ProgressBar value={50} size="sm" />  // 1px height
<ProgressBar value={50} size="md" />  // 2px height (default)
<ProgressBar value={50} size="lg" />  // 3px height
```

### ErrorState

```tsx
import { ErrorState } from '@/components/ui';

// Network error
<ErrorState
  type="network"
  title="Connection Failed"
  message="Check your internet connection"
  onRetry={() => refetch()}
  isRetrying={isRefetching}
/>

// Types: 'network' | 'server' | 'notfound' | 'forbidden' | 'generic'
// Sizes: 'compact' | 'default' | 'full'
```

## Pattern: Page with Error Handling

```tsx
export function MyPage() {
  const { data, isLoading, isError, refetch, isRefetching } = useMyData();

  // Error state
  if (isError) {
    return (
      <div className="container mx-auto px-4 py-8">
        <ErrorState
          type="network"
          title="Unable to load data"
          message="Check your connection and try again"
          onRetry={() => refetch()}
          isRetrying={isRefetching}
        />
      </div>
    );
  }

  // Loading state
  if (isLoading) {
    return <SkeletonCard />;
  }

  // Success state
  return <div>{data}</div>;
}
```

## Files Created

1. `src/components/ui/ProgressBar.tsx`
2. `src/components/ui/__tests__/ProgressBar.test.tsx`
3. `src/components/ui/ErrorState.tsx`
4. `src/components/ui/__tests__/ErrorState.test.tsx`
5. `src/components/error-boundaries/__tests__/RouteErrorBoundary.test.tsx`

## Test Results

- ProgressBar: 15 tests ✅
- ErrorState: 19 tests ✅
- RouteErrorBoundary: 9 tests ✅
- **Total: 43 tests passing**
