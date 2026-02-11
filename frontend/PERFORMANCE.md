# Performance Optimization Guide

This document outlines the performance optimizations implemented in the Planning UI frontend application.

## Performance Targets

- **First Contentful Paint (FCP)**: < 1.5s
- **Time to Interactive (TTI)**: < 3s
- **Lighthouse Performance Score**: > 90
- **Bundle Size**: < 500KB (gzipped)
- **Code Coverage**: > 60%

## Current Performance

Check current metrics:
```bash
# Build and analyze
pnpm build

# Run Lighthouse audit
pnpm lighthouse

# Check bundle size
pnpm size-limit
```

Last measured (2026-02-11):
- **Bundle Size**: ~200.7 KB JS + 6.68 KB CSS (gzipped)
- **Performance Score**: Target > 90

## Optimization Techniques

### 1. Code Splitting

All routes are lazy-loaded using `React.lazy()`:

```tsx
// App.tsx
const PlansPage = lazy(() =>
  import('./pages/planning/PlansPage').then((m) => ({ default: m.PlansPage }))
);

function App() {
  return (
    <Suspense fallback={<LoadingSpinner />}>
      <Routes>
        <Route path="/plans" element={<PlansPage />} />
      </Routes>
    </Suspense>
  );
}
```

**Impact**: Reduces initial bundle size by ~40%, faster first load.

### 2. React Query Caching

Configured with optimal cache settings:

```typescript
// lib/react-query.ts
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,     // 5 minutes
      gcTime: 30 * 60 * 1000,        // 30 minutes
      refetchOnWindowFocus: true,
      refetchOnReconnect: true,
    },
  },
});
```

**Impact**: Reduces unnecessary API calls, instant navigation for cached data.

### 3. List Virtualization

Long lists (50+ items) use `@tanstack/react-virtual`:

```tsx
// KanbanColumn.tsx
import { useVirtualizer } from '@tanstack/react-virtual';

const VIRTUALIZATION_THRESHOLD = 50;

function KanbanColumn({ items }) {
  const shouldVirtualize = items.length >= VIRTUALIZATION_THRESHOLD;

  const rowVirtualizer = useVirtualizer({
    count: items.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 120,
    overscan: 5,
  });

  if (shouldVirtualize) {
    // Render virtualized list
    return rowVirtualizer.getVirtualItems().map((virtualRow) => (
      <div key={virtualRow.index}>
        <WorkItemCard item={items[virtualRow.index]} />
      </div>
    ));
  }

  // Render regular list for small datasets
  return items.map((item) => <WorkItemCard key={item.id} item={item} />);
}
```

**Impact**: Constant render time regardless of list size, smooth scrolling.

### 4. Memoization

Expensive computations are memoized:

```tsx
// useMemo for derived state
const sortedPlans = useMemo(() => {
  if (!plans) return [];
  return [...plans].sort((a, b) =>
    new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );
}, [plans]);

// useCallback for event handlers passed to children
const handleUpdateWorkItem = useCallback(
  (workItemId: string, updates: Partial<WorkItem>) => {
    updateWorkItem.mutate({ planId, workItemId, updates });
  },
  [planId, updateWorkItem]
);
```

**Impact**: Prevents unnecessary re-renders, faster UI updates.

### 5. Component Memoization

Components re-rendering frequently are wrapped with `React.memo()`:

```tsx
export const WorkItemCard = React.memo(({ item, onUpdate }: Props) => {
  // Component implementation
});
```

**Impact**: Skips re-renders when props haven't changed.

### 6. Debounced Search

Search inputs are debounced to reduce API calls:

```tsx
import { useDebounce } from './hooks/useDebounce';

function SearchBar() {
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebounce(query, 300);

  // Only search after user stops typing for 300ms
  const { data } = useSearchWorkItems(debouncedQuery);
}
```

**Impact**: Reduces API calls by ~80% during typing, faster perceived performance.

### 7. Bundle Size Optimization

Vite build configuration optimized for production:

```typescript
// vite.config.ts
export default defineConfig({
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom', 'react-router-dom'],
          'query-vendor': ['@tanstack/react-query'],
          'ui-vendor': ['@headlessui/react', 'lucide-react'],
        },
      },
    },
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: true,  // Remove console.log in production
        drop_debugger: true,
      },
    },
  },
  plugins: [
    visualizer({
      open: false,
      gzipSize: true,
      brotliSize: true,
      filename: 'dist/stats.html',
    }),
  ],
});
```

**Impact**: Smaller bundle size, faster downloads.

### 8. Image Optimization

Images are optimized (when applicable):
- Use WebP format with fallback
- Lazy load images below the fold
- Use appropriate sizes (responsive images)
- Compress with tools like [Squoosh](https://squoosh.app/)

### 9. Error Boundaries

Granular error boundaries prevent full-page crashes:

```tsx
// Route-level error boundary
<Route
  path="/plans"
  element={<PlansPage />}
  errorElement={<RouteErrorBoundary />}
/>
```

**Impact**: Faster error recovery, better UX.

### 10. Optimistic UI Updates

Mutations update UI immediately, then rollback on error:

```tsx
const updateMutation = useMutation({
  mutationFn: updatePlan,
  onMutate: async (newData) => {
    // Cancel outgoing queries
    await queryClient.cancelQueries(['plans', planId]);

    // Snapshot previous value
    const previousPlan = queryClient.getQueryData(['plans', planId]);

    // Optimistically update cache
    queryClient.setQueryData(['plans', planId], newData);

    return { previousPlan };
  },
  onError: (err, newData, context) => {
    // Rollback on error
    queryClient.setQueryData(['plans', planId], context?.previousPlan);
  },
  onSettled: () => {
    // Refetch to sync with server
    queryClient.invalidateQueries(['plans', planId]);
  },
});
```

**Impact**: Instant feedback, feels faster than reality.

## Monitoring

### Bundle Size

Monitored in CI/CD via `size-limit`:

```json
// package.json
{
  "size-limit": [
    {
      "path": "dist/**/*.js",
      "limit": "250 KB",
      "gzip": true
    },
    {
      "path": "dist/**/*.css",
      "limit": "50 KB",
      "gzip": true
    }
  ]
}
```

### Web Vitals

Tracked via Sentry integration:

```typescript
// lib/web-vitals.ts
import { onINP, onLCP, onCLS, onTTFB } from 'web-vitals';

export function initWebVitals() {
  onINP((metric) => {
    Sentry.metrics.distribution('inp', metric.value, { unit: 'millisecond' });
  });

  onLCP((metric) => {
    Sentry.metrics.distribution('lcp', metric.value, { unit: 'millisecond' });
  });

  onCLS((metric) => {
    Sentry.metrics.distribution('cls', metric.value, { unit: 'none' });
  });

  onTTFB((metric) => {
    Sentry.metrics.distribution('ttfb', metric.value, { unit: 'millisecond' });
  });
}
```

### Lighthouse CI

Automated in GitHub Actions:

```yaml
# .github/workflows/quality-checks.yml
- name: Run Lighthouse CI
  run: pnpm lighthouse
```

## Performance Testing

### Local Testing

```bash
# Production build
pnpm build

# Serve locally
pnpm preview

# Open Chrome DevTools
# 1. Network tab: Check bundle sizes, waterfall
# 2. Performance tab: Record page load, analyze
# 3. Lighthouse tab: Run audit

# Analyze bundle composition
pnpm analyze
# Opens dist/stats.html with visual bundle breakdown
```

### Throttling

Test on slower connections:

1. Chrome DevTools → Network tab
2. Select "Fast 3G" or "Slow 3G"
3. Reload page
4. Verify graceful loading states

## Common Performance Anti-Patterns

### ❌ Avoid

```tsx
// Anti-pattern: Inline object in props (creates new object every render)
<Component style={{ color: 'red' }} />

// Anti-pattern: Inline function in props (creates new function every render)
<Component onClick={() => handleClick(id)} />

// Anti-pattern: Expensive computation in render
function Component({ items }) {
  const sorted = items.sort(...); // Sorts every render!
  return <List items={sorted} />;
}
```

### ✅ Prefer

```tsx
// Good: Constant object
const style = { color: 'red' };
<Component style={style} />

// Good: useCallback for functions passed to children
const handleClick = useCallback(() => doSomething(id), [id]);
<Component onClick={handleClick} />

// Good: useMemo for expensive computations
const sorted = useMemo(() => items.sort(...), [items]);
<List items={sorted} />;
```

## Performance Checklist

- [ ] All routes lazy-loaded
- [ ] React Query caching configured
- [ ] Long lists virtualized (50+ items)
- [ ] Expensive computations memoized
- [ ] Components memoized when appropriate
- [ ] Search/filters debounced
- [ ] Bundle size under 500KB
- [ ] Images optimized and lazy-loaded
- [ ] Error boundaries in place
- [ ] Optimistic UI for mutations
- [ ] Lighthouse score > 90
- [ ] Web Vitals tracked

## Resources

- [React Performance Optimization](https://react.dev/learn/render-and-commit)
- [Web Vitals](https://web.dev/vitals/)
- [Vite Performance](https://vitejs.dev/guide/performance.html)
- [TanStack Query Performance](https://tanstack.com/query/latest/docs/react/guides/performance)
- [Bundle Size Analysis](https://bundlephobia.com/)

## Debugging Performance Issues

### Identify Slow Components

```tsx
// Use React DevTools Profiler
// 1. Open DevTools
// 2. Go to Profiler tab
// 3. Click Record
// 4. Interact with app
// 5. Stop recording
// 6. Analyze flame graph (look for yellow/red bars)
```

### Check for Unnecessary Re-renders

```tsx
// Add to component during debugging
useEffect(() => {
  console.log('Component re-rendered');
});

// Use why-did-you-render library (dev only)
import whyDidYouRender from '@welldone-software/why-did-you-render';
whyDidYouRender(React, {
  trackAllPureComponents: true,
});
```

### Profile Bundle Size

```bash
# Build with visualization
pnpm analyze

# Check specific package impact
npx bundlephobia [package-name]

# Find duplicate dependencies
npx depcheck
```

## Performance Goals by Page

| Page | Target LCP | Target TTI | Notes |
|------|-----------|-----------|-------|
| Dashboard | < 1.2s | < 2.5s | Heavy with widgets |
| Plans List | < 1.0s | < 2.0s | Mostly static cards |
| Plan Detail | < 1.5s | < 3.0s | Complex nested routes |
| Kanban Board | < 1.5s | < 3.0s | Virtualized lists |

## Deployment Optimization

- **CDN**: Static assets served from edge locations
- **Compression**: Gzip/Brotli enabled on server
- **Caching**: Aggressive caching with cache busting
- **HTTP/2**: Multiplexing reduces latency
- **Preload**: Critical resources preloaded

```html
<!-- index.html -->
<link rel="preload" href="/assets/main.js" as="script">
<link rel="preload" href="/assets/main.css" as="style">
```
