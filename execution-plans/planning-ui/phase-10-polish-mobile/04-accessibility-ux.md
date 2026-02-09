# Task 10.4: Accessibility, UX Polish, and Performance

## Status: Deferred to Post-MVP

**This task will be implemented after MVP validation with users.**

After validating core planning functionality (Phases 0-4) with real users, return to this task to implement comprehensive accessibility audits, UX polish, and performance optimizations based on actual usage patterns and user feedback.

## Description

Implement comprehensive accessibility improvements, UX polish, and performance optimizations to ensure the Planning UI is usable by everyone, delightful to use, and fast.

## Acceptance Criteria

**Accessibility:**
- [ ] Keyboard navigation: Tab through all interactive elements
- [ ] Keyboard shortcuts documented:
  - Cmd/Ctrl+K: Open search
  - Esc: Close modals/clear search
  - Arrow keys: Navigate lists
- [ ] Focus visible on all interactive elements
- [ ] Focus trap in modals (Tab cycles within modal)
- [ ] ARIA labels on icon buttons
- [ ] ARIA live regions for dynamic updates
- [ ] Screen reader announcements for status changes
- [ ] Semantic HTML (headings, lists, nav, main, section)
- [ ] Skip to content link
- [ ] Color contrast ratio meets WCAG AA (4.5:1 for text, 3:1 for UI)
- [ ] Form labels properly associated with inputs
- [ ] Error messages announced to screen readers
- [ ] Lighthouse accessibility score > 90

**UX Polish:**
- [ ] Consistent spacing using Tailwind spacing scale
- [ ] Consistent typography (font sizes, weights, line heights)
- [ ] Smooth transitions (200-300ms)
- [ ] Hover states on all interactive elements
- [ ] Active states on buttons (pressed effect)
- [ ] Disabled states styled appropriately
- [ ] Tooltips for icon buttons
- [ ] Confirmation modals for destructive actions
- [ ] Success toast notifications
- [ ] Breadcrumbs for navigation context
- [ ] Page titles update (`document.title`)
- [ ] Favicon and app icons
- [ ] Consistent button styles across app
- [ ] Loading indicators for all async actions

**Performance:**
- [ ] Code splitting for routes (React.lazy)
- [ ] Image optimization (if any images used)
- [ ] React Query caching configured:
  - `staleTime`: 60000 (1 minute)
  - `cacheTime`: 300000 (5 minutes)
- [ ] Virtualized lists for 100+ items (react-window)
- [ ] Memoized expensive computations (useMemo, useCallback)
- [ ] Bundle size under 500KB (gzipped)
- [ ] First Contentful Paint under 1.5s
- [ ] Time to Interactive under 3s
- [ ] Lighthouse performance score > 90
- [ ] No unnecessary re-renders (React DevTools Profiler)
- [ ] Debounced search and filter inputs

- [ ] No TypeScript errors (`pnpm typecheck`)

## How It Contributes to the Overall Execution Plan

Accessibility ensures the Planning UI is usable by people with disabilities. UX polish creates a professional, enjoyable experience. Performance keeps the app fast and responsive.

## How It Applies DDD, Clean Architecture, Clean Code, and SOLID Principles

- **DDD**: Accessibility and performance don't alter domain logic
- **Clean Architecture**:
  - Accessibility in presentation layer
  - Performance optimizations in infrastructure layer
  - Clear separation of concerns
- **Clean Code**:
  - Consistent patterns throughout codebase
  - Self-documenting accessible markup
  - Performance as a feature
- **SOLID**:
  - **SRP**: Components handle one concern well
  - **OCP**: Easy to enhance without breaking existing code
  - **DIP**: Performance optimizations behind abstractions

## Test Cases

```typescript
// Manual testing workflow - Keyboard navigation
// 1. Navigate to /plans
// 2. Press Tab - focus moves to first interactive element
// 3. Continue Tab - focus cycles through:
//    - Navigation links
//    - Search button
//    - Plan cards
//    - "Create Plan" button
// 4. Focus outline visible on each element
// 5. Press Enter on focused card - navigates to plan
// 6. Press Esc - returns to previous view (if modal)
// 7. Open modal with Tab
// 8. Tab within modal - focus trapped
// 9. Tab to close button, press Enter - modal closes

// Keyboard shortcuts
// 10. Press Cmd/Ctrl+K - search opens
// 11. Type query
// 12. Press Esc - search clears
// 13. Press Esc again - search closes
// 14. Press Down arrow in list - next item focuses
// 15. Press Up arrow - previous item focuses

// Screen reader testing (NVDA/VoiceOver)
// 16. Enable screen reader
// 17. Navigate to /plans
// 18. Screen reader announces: "Plans, heading level 1"
// 19. Navigate to plan card
// 20. Screen reader announces: "Plan: Planning Bounded Context, 65% complete, 11 epics, 65 work items"
// 21. Click status change button
// 22. Live region announces: "Status updated to In Progress"
// 23. Navigate form with errors
// 24. Screen reader announces: "Title, required, error: Title is required"

// Color contrast
// 25. Open DevTools
// 26. Inspect text elements
// 27. Check contrast ratio (DevTools shows ratio)
// 28. Verify all text meets 4.5:1 minimum
// 29. Verify UI elements (buttons, borders) meet 3:1
// 30. Test with color blindness simulator

// Focus management
// 31. Open modal
// 32. Press Tab - focus moves to first element in modal
// 33. Tab through modal elements
// 34. After last element, Tab returns to first (trap)
// 35. Close modal - focus returns to trigger button

// Lighthouse audit
// 36. Open DevTools Lighthouse tab
// 37. Run audit (mobile, performance + accessibility)
// 38. Accessibility score > 90
// 39. Performance score > 90
// 40. Review issues, fix if any

// Performance profiling
// 41. Open React DevTools Profiler
// 42. Start recording
// 43. Navigate through app
// 44. Stop recording
// 45. Review flame graph
// 46. Identify slow components
// 47. Optimize with memoization

// Bundle size
// 48. Run `pnpm build`
// 49. Check dist/ folder size
// 50. Verify main bundle < 500KB gzipped
// 51. Run bundle analyzer:
//     `pnpm build --analyze`
// 52. Review bundle composition
// 53. Identify large dependencies

// UX polish check
// 54. Navigate through all pages
// 55. Verify consistent spacing
// 56. Hover all buttons - hover state appears
// 57. Click buttons - active state shows
// 58. Check disabled buttons - visually distinct
// 59. Hover icon buttons - tooltips appear
// 60. Verify page titles update in browser tab
// 61. Check breadcrumbs show current location
// 62. Verify smooth transitions (no jank)
```

## Additional Notes

- Keyboard navigation setup:
  ```tsx
  function FocusTrap({ children, isActive }: Props) {
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
      if (!isActive) return;

      const container = containerRef.current;
      if (!container) return;

      const focusableElements = container.querySelectorAll(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );

      const firstElement = focusableElements[0] as HTMLElement;
      const lastElement = focusableElements[focusableElements.length - 1] as HTMLElement;

      firstElement?.focus();

      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key !== 'Tab') return;

        if (e.shiftKey) {
          if (document.activeElement === firstElement) {
            e.preventDefault();
            lastElement?.focus();
          }
        } else {
          if (document.activeElement === lastElement) {
            e.preventDefault();
            firstElement?.focus();
          }
        }
      };

      container.addEventListener('keydown', handleKeyDown);
      return () => container.removeEventListener('keydown', handleKeyDown);
    }, [isActive]);

    return <div ref={containerRef}>{children}</div>;
  }
  ```

- ARIA live regions:
  ```tsx
  function StatusChangeButton({ workItem, onUpdate }: Props) {
    const [announcement, setAnnouncement] = useState('');

    const handleStatusChange = async (newStatus: WorkItemStatus) => {
      await onUpdate(newStatus);
      setAnnouncement(`Status updated to ${newStatus}`);
      setTimeout(() => setAnnouncement(''), 1000);
    };

    return (
      <>
        <button onClick={() => handleStatusChange('in_progress')}>
          Start Work
        </button>
        {/* Screen reader announcement */}
        <div role="status" aria-live="polite" className="sr-only">
          {announcement}
        </div>
      </>
    );
  }

  // Screen reader only class (Tailwind)
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border-width: 0;
  }
  ```

- Skip to content link:
  ```tsx
  function Layout({ children }: Props) {
    return (
      <>
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:top-0 focus:left-0 focus:z-50 focus:p-4 focus:bg-blue-600 focus:text-white"
        >
          Skip to main content
        </a>
        <nav aria-label="Main navigation">
          {/* Navigation */}
        </nav>
        <main id="main-content" tabIndex={-1}>
          {children}
        </main>
      </>
    );
  }
  ```

- Code splitting:
  ```tsx
  const PlanDetailPage = React.lazy(() => import('./pages/PlanDetailPage'));
  const KanbanBoardPage = React.lazy(() => import('./pages/KanbanBoardPage'));

  function App() {
    return (
      <Suspense fallback={<LoadingSpinner />}>
        <Routes>
          <Route path="/plans/:id" element={<PlanDetailPage />} />
          <Route path="/plans/:id/board" element={<KanbanBoardPage />} />
        </Routes>
      </Suspense>
    );
  }
  ```

- Virtual list for performance:
  ```tsx
  import { FixedSizeList } from 'react-window';

  function WorkItemsVirtualList({ items }: { items: WorkItem[] }) {
    const Row = ({ index, style }: { index: number; style: React.CSSProperties }) => (
      <div style={style}>
        <WorkItemCard item={items[index]} />
      </div>
    );

    return (
      <FixedSizeList
        height={600}
        itemCount={items.length}
        itemSize={80}
        width="100%"
      >
        {Row}
      </FixedSizeList>
    );
  }
  ```

- Memoization:
  ```tsx
  function PlanDetailPage({ planId }: Props) {
    const { data: plan } = useQuery(['plans', planId], () => api.getPlan(planId));

    // Memoize expensive computation
    const completionPercentage = useMemo(() => {
      if (!plan) return 0;
      const completed = plan.workItems.filter(wi => wi.status === 'completed').length;
      return Math.round((completed / plan.workItems.length) * 100);
    }, [plan]);

    // Memoize callback to prevent child re-renders
    const handleUpdateWorkItem = useCallback(
      (workItemId: string, updates: Partial<WorkItem>) => {
        updateWorkItem.mutate({ planId, workItemId, updates });
      },
      [planId]
    );

    return (
      <div>
        <ProgressBar percentage={completionPercentage} />
        {plan?.workItems.map(item => (
          <WorkItemCard
            key={item.id}
            item={item}
            onUpdate={handleUpdateWorkItem}
          />
        ))}
      </div>
    );
  }

  // Memoize component
  const WorkItemCard = React.memo(({ item, onUpdate }: Props) => {
    // Component implementation
  });
  ```

- Bundle analysis:
  ```bash
  # Add to package.json
  "scripts": {
    "analyze": "vite build --mode analyze"
  }

  # Install bundle analyzer
  pnpm add -D rollup-plugin-visualizer

  # vite.config.ts
  import { visualizer } from 'rollup-plugin-visualizer';

  export default defineConfig({
    plugins: [
      visualizer({
        open: true,
        gzipSize: true,
        brotliSize: true,
      }),
    ],
  });
  ```

- React Query performance config:
  ```tsx
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60000, // 1 minute
        cacheTime: 300000, // 5 minutes
        refetchOnWindowFocus: false, // Reduce unnecessary refetches
        retry: 1, // Reduce retries for failed queries
      },
    },
  });
  ```

- Document title updates:
  ```tsx
  function useDynamicTitle(title: string) {
    useEffect(() => {
      const prevTitle = document.title;
      document.title = `${title} - Planning UI`;
      return () => {
        document.title = prevTitle;
      };
    }, [title]);
  }

  function PlanDetailPage({ plan }: Props) {
    useDynamicTitle(plan.title);
    // ...
  }
  ```

- Test with real screen readers (NVDA on Windows, VoiceOver on Mac)
- Run Lighthouse audits in CI/CD pipeline
- Monitor bundle size with bundlephobia.com
- Consider adding performance monitoring (Web Vitals)

## References

- WCAG 2.1 Guidelines: https://www.w3.org/WAI/WCAG21/quickref/
- React accessibility: https://react.dev/learn/accessibility
- Web Vitals: https://web.dev/vitals/
- React Query performance: https://tanstack.com/query/latest/docs/react/guides/performance
- Bundle optimization: https://vitejs.dev/guide/build.html#build-optimizations
