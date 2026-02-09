# Task 1.7: Loading States & Skeleton Loaders

## Status
Not Started

## Description

Implement skeleton loaders for all async operations to provide immediate visual feedback while data loads. This addresses **Major Finding M-3** (loading states too late) by moving skeleton implementation from Phase 10 to Phase 1, ensuring all features have loading states from day one.

Skeleton loaders provide:
- **Immediate Feedback:** Users see placeholder content instantly (perceived performance)
- **Layout Stability:** No layout shift when content loads (Cumulative Layout Shift = 0)
- **Visual Continuity:** Skeleton shapes match final content
- **Accessibility:** ARIA attributes for screen readers

## Acceptance Criteria

- [ ] Create `frontend/src/components/ui/Skeleton.tsx` base component
- [ ] Create skeleton variants for common UI patterns:
  - `SkeletonList` - Loading list of items
  - `SkeletonCard` - Loading card content
  - `SkeletonText` - Loading text lines
  - `SkeletonTable` - Loading table rows
- [ ] Add pulsing animation to skeletons (CSS animation)
- [ ] Add ARIA attributes for accessibility (`aria-busy="true"`, `aria-label="Loading"`)
- [ ] Create loading state wrapper component (`LoadingState`)
- [ ] Document skeleton usage patterns in `frontend/COMPONENT_PATTERNS.md`
- [ ] Export skeletons from `frontend/src/components/ui/index.ts`
- [ ] No TypeScript errors (`pnpm typecheck`)
- [ ] Lighthouse score: Cumulative Layout Shift (CLS) < 0.1

## Implementation Steps

### 1. Create Base Skeleton Component

Create `frontend/src/components/ui/Skeleton.tsx`:

```typescript
import { type HTMLAttributes } from 'react';
import { cn } from '../../utils/cn';

/**
 * Base skeleton component with pulsing animation
 */
export interface SkeletonProps extends HTMLAttributes<HTMLDivElement> {
  className?: string;
}

export function Skeleton({ className, ...props }: SkeletonProps) {
  return (
    <div
      className={cn('animate-pulse rounded-md bg-gray-200', className)}
      {...props}
    />
  );
}
```

### 2. Create Skeleton Text Component

Create `frontend/src/components/ui/SkeletonText.tsx`:

```typescript
import { Skeleton } from './Skeleton';

/**
 * Skeleton for text lines
 */
export interface SkeletonTextProps {
  lines?: number;
  className?: string;
}

export function SkeletonText({ lines = 3, className }: SkeletonTextProps) {
  return (
    <div className={className} aria-busy="true" aria-label="Loading text">
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton
          key={i}
          className="h-4 mb-2"
          style={{
            width: i === lines - 1 ? '60%' : '100%', // Last line shorter
          }}
        />
      ))}
    </div>
  );
}
```

### 3. Create Skeleton Card Component

Create `frontend/src/components/ui/SkeletonCard.tsx`:

```typescript
import { Skeleton } from './Skeleton';
import { SkeletonText } from './SkeletonText';

/**
 * Skeleton for card content (title + description + metadata)
 */
export function SkeletonCard() {
  return (
    <div
      className="border rounded-lg p-4 space-y-4"
      aria-busy="true"
      aria-label="Loading card"
    >
      {/* Title */}
      <Skeleton className="h-6 w-2/3" />

      {/* Description */}
      <SkeletonText lines={2} />

      {/* Metadata row */}
      <div className="flex gap-4 items-center">
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-4 w-32" />
      </div>
    </div>
  );
}
```

### 4. Create Skeleton List Component

Create `frontend/src/components/ui/SkeletonList.tsx`:

```typescript
import { SkeletonCard } from './SkeletonCard';

/**
 * Skeleton for list of cards
 */
export interface SkeletonListProps {
  count?: number;
  className?: string;
}

export function SkeletonList({ count = 5, className }: SkeletonListProps) {
  return (
    <div className={className} aria-busy="true" aria-label="Loading list">
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonCard key={i} />
      ))}
    </div>
  );
}
```

### 5. Create Skeleton Table Component

Create `frontend/src/components/ui/SkeletonTable.tsx`:

```typescript
import { Skeleton } from './Skeleton';

/**
 * Skeleton for table rows
 */
export interface SkeletonTableProps {
  rows?: number;
  columns?: number;
  className?: string;
}

export function SkeletonTable({
  rows = 5,
  columns = 4,
  className,
}: SkeletonTableProps) {
  return (
    <div className={className} aria-busy="true" aria-label="Loading table">
      <table className="w-full">
        <thead>
          <tr>
            {Array.from({ length: columns }).map((_, i) => (
              <th key={i} className="p-2">
                <Skeleton className="h-4 w-full" />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }).map((_, rowIndex) => (
            <tr key={rowIndex}>
              {Array.from({ length: columns }).map((_, colIndex) => (
                <td key={colIndex} className="p-2">
                  <Skeleton className="h-4 w-full" />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
```

### 6. Create Loading State Wrapper Component

Create `frontend/src/components/LoadingState.tsx`:

```typescript
import { type ReactNode } from 'react';

/**
 * Wrapper component for handling loading/error/success states
 */
export interface LoadingStateProps<T> {
  isLoading: boolean;
  error: Error | null;
  data: T | undefined;
  loadingFallback: ReactNode;
  errorFallback?: (error: Error) => ReactNode;
  children: (data: T) => ReactNode;
}

export function LoadingState<T>({
  isLoading,
  error,
  data,
  loadingFallback,
  errorFallback,
  children,
}: LoadingStateProps<T>) {
  if (isLoading) {
    return <>{loadingFallback}</>;
  }

  if (error) {
    if (errorFallback) {
      return <>{errorFallback(error)}</>;
    }

    return (
      <div className="text-red-600 p-4 border border-red-200 rounded">
        <p className="font-semibold">Error loading data</p>
        <p className="text-sm">{error.message}</p>
      </div>
    );
  }

  if (!data) {
    return null;
  }

  return <>{children(data)}</>;
}
```

### 7. Create Utility for ClassName Merging

Create `frontend/src/utils/cn.ts`:

```typescript
import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * Merge Tailwind CSS classes without conflicts
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
```

Install dependencies:
```bash
cd frontend
pnpm add clsx tailwind-merge
```

### 8. Update Component Patterns Documentation

Add to `frontend/COMPONENT_PATTERNS.md`:

```markdown
## Skeleton Loading Pattern

### When to Use
- Any async data fetching (API calls)
- Image loading
- Route transitions

### Benefits
- **Perceived Performance:** User sees content immediately
- **Layout Stability:** No layout shift when content loads
- **Visual Continuity:** Skeleton shapes match final content

### Usage Example

```typescript
import { usePlans } from '../api/hooks/usePlans';
import { SkeletonList } from '../components/ui/SkeletonList';

function PlansPage() {
  const { data: plans, isLoading, error } = usePlans();

  if (isLoading) {
    return <SkeletonList count={5} />;
  }

  if (error) {
    return <div>Error: {error.message}</div>;
  }

  return (
    <div>
      {plans?.map((plan) => (
        <PlanCard key={plan.id} plan={plan} />
      ))}
    </div>
  );
}
```

### Using LoadingState Wrapper

```typescript
import { LoadingState } from '../components/LoadingState';
import { SkeletonList } from '../components/ui/SkeletonList';

function PlansPage() {
  const { data, isLoading, error } = usePlans();

  return (
    <LoadingState
      isLoading={isLoading}
      error={error}
      data={data}
      loadingFallback={<SkeletonList count={5} />}
    >
      {(plans) => (
        <div>
          {plans.map((plan) => (
            <PlanCard key={plan.id} plan={plan} />
          ))}
        </div>
      )}
    </LoadingState>
  );
}
```

### Custom Skeleton Shapes

Match skeleton to final content shape:

**Plan List Item:**
```typescript
<div className="border rounded p-4 space-y-2">
  <Skeleton className="h-6 w-2/3" /> {/* Title */}
  <Skeleton className="h-4 w-full" /> {/* Description line 1 */}
  <Skeleton className="h-4 w-4/5" /> {/* Description line 2 */}
  <div className="flex gap-2">
    <Skeleton className="h-6 w-16" /> {/* Status badge */}
    <Skeleton className="h-4 w-24" /> {/* Created date */}
  </div>
</div>
```

### Accessibility

- Use `aria-busy="true"` on skeleton containers
- Use `aria-label="Loading [content]"` for screen readers
- Remove ARIA attributes when content loads
```

### 9. Export Skeletons from Barrel File

Update `frontend/src/components/ui/index.ts`:

```typescript
// Skeletons
export * from './Skeleton';
export * from './SkeletonText';
export * from './SkeletonCard';
export * from './SkeletonList';
export * from './SkeletonTable';

// Loading state wrapper
export * from '../LoadingState';
```

### 10. Add CSS Animation to tailwind.config.js

Update `frontend/tailwind.config.js`:

```javascript
export default {
  theme: {
    extend: {
      animation: {
        pulse: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
      keyframes: {
        pulse: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.5' },
        },
      },
    },
  },
};
```

## Additional Notes

### Skeleton Design Principles

1. **Match Final Content:** Skeleton should match final content dimensions
2. **Avoid Complexity:** Simple rectangles, not detailed shapes
3. **Consistent Animation:** Use same pulsing animation across all skeletons
4. **Predictable Layout:** Skeleton should not shift when content loads

### Performance Considerations

- **CPU Usage:** Pulsing animation uses CSS (GPU-accelerated), minimal CPU
- **Memory:** Skeletons are lightweight divs (minimal memory)
- **Bundle Size:** <1KB for all skeleton components

### Alternative: Spinner vs Skeleton

**Use Spinner:**
- Short operations (<500ms)
- Button loading states
- Small UI elements

**Use Skeleton:**
- Longer operations (>500ms)
- Full page loading
- Large content areas

### Cumulative Layout Shift (CLS)

Skeleton prevents layout shift by reserving space:

**Without Skeleton (CLS > 0.25):**
```
1. Render empty page
2. Fetch data (500ms)
3. Render content → Page jumps (layout shift)
```

**With Skeleton (CLS < 0.1):**
```
1. Render skeleton (same dimensions as final content)
2. Fetch data (500ms)
3. Replace skeleton with content → No layout shift
```

## Test Cases

### Visual Regression Test
1. Render SkeletonCard component
2. Take screenshot
3. Verify pulsing animation visible

### Accessibility Test
1. Render SkeletonList component
2. Inspect DOM
3. Verify `aria-busy="true"` present
4. Verify `aria-label="Loading list"` present

### Layout Stability Test
1. Render skeleton with fixed dimensions
2. Replace with real content (same dimensions)
3. Measure layout shift
4. Verify CLS < 0.1

### LoadingState Wrapper Test
1. Set `isLoading=true`
2. Verify skeleton renders
3. Set `isLoading=false`, `data={plans}`
4. Verify content renders
5. Set `error={new Error('Failed')}`
6. Verify error message renders

## How It Contributes to the Overall Execution Plan

Skeleton loaders provide **perceived performance** that:
- **Improves UX:** Users see content immediately (even if placeholder)
- **Reduces Bounce Rate:** Users less likely to leave while waiting
- **Enhances Accessibility:** Screen readers announce loading state
- **Prevents Layout Shift:** Better Core Web Vitals (CLS score)

**Unblocks:**
- Phase 2: Plans Management (use SkeletonList for plans loading)
- Phase 3: Epics Management (use SkeletonCard for epic cards)
- Phase 4: Work Items Management (use SkeletonTable for work items table)
- All subsequent phases (all async operations need loading states)

## How It Applies DDD, Clean Architecture, Clean Code, and SOLID Principles

### Clean Architecture
- **Presentation Layer:** Skeletons are pure UI concerns (outermost layer)
- **Reusable Primitives:** Skeleton components are building blocks

### Clean Code
- **User-Focused:** Improve user experience, not just developer experience
- **Simple Design:** Skeletons are simple rectangles (no over-engineering)
- **Consistent Patterns:** Same animation across all skeletons

### SOLID Principles
- **SRP:** Each skeleton component has single responsibility (one UI pattern)
- **OCP:** Easy to create new skeleton variants without modifying base
- **DIP:** Components depend on Skeleton abstraction, not concrete implementations

## References

- Web Vitals (CLS): https://web.dev/cls/
- Skeleton Pattern: https://www.nngroup.com/articles/skeleton-screens/
- React Suspense: https://react.dev/reference/react/Suspense
- Tailwind Animation: https://tailwindcss.com/docs/animation
