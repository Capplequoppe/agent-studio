# Task 10.1: Mobile Responsive Design

## Status: Deferred to Post-MVP

**This task will be implemented after MVP validation with users.**

After validating core planning functionality (Phases 0-4) with real users, return to this task to implement advanced mobile optimizations based on actual mobile usage patterns. Basic mobile responsiveness is included in Phase 1 (Foundation).

## Description

Implement comprehensive mobile responsive layouts across all Planning UI pages, ensuring usability on devices from 375px (iPhone SE) to 1920px (desktop). Includes touch interactions, responsive breakpoints, and mobile-optimized navigation.

## Acceptance Criteria

- [ ] All pages render correctly at 375px (iPhone SE)
- [ ] All pages render correctly at 768px (iPad)
- [ ] All pages render correctly at 1920px (desktop)
- [ ] Touch-friendly targets: minimum 44x44px for all interactive elements
- [ ] Responsive breakpoints using Tailwind:
  - `sm`: 640px
  - `md`: 768px
  - `lg`: 1024px
  - `xl`: 1280px
- [ ] Mobile navigation:
  - Hamburger menu for navigation
  - Full-screen modals on mobile
  - Bottom sheet for quick actions
- [ ] Kanban board:
  - Horizontal scroll on mobile
  - Swipe gestures for column navigation
  - Touch-friendly drag handles
- [ ] Tables:
  - Horizontal scroll on mobile
  - Sticky first column (if applicable)
  - Card view option for mobile
- [ ] Forms:
  - Full-width inputs on mobile
  - Larger touch targets for buttons
  - Floating labels for better UX
- [ ] No horizontal overflow on any page
- [ ] Font sizes scale appropriately (rem units)
- [ ] Images and media responsive (`max-w-full`)
- [ ] Test on real devices (iOS and Android)
- [ ] No TypeScript errors (`pnpm typecheck`)

## How It Contributes to the Overall Execution Plan

Mobile responsiveness is essential for modern web apps. Teams need access to planning tools on tablets and phones for on-the-go updates and reviews.

## How It Applies DDD, Clean Architecture, Clean Code, and SOLID Principles

- **DDD**: Responsive design doesn't change domain logic
- **Clean Architecture**:
  - Responsive styles in presentation layer
  - Layout logic separate from business logic
  - Media queries isolated in CSS/Tailwind
- **Clean Code**:
  - Consistent breakpoint usage across components
  - Reusable responsive utility components
  - Clear mobile-first approach
- **SOLID**:
  - **SRP**: Components handle layout, styles handle responsive behavior
  - **OCP**: Easy to add breakpoints without changing components
  - **DIP**: Components depend on layout abstractions

## Test Cases

```typescript
// Manual testing workflow - Mobile (375px)
// 1. Open DevTools, set viewport to 375x667 (iPhone SE)
// 2. Navigate to / (Dashboard)
// 3. Verify layout:
//    - Widgets stack vertically (1 column)
//    - No horizontal scroll
//    - Touch targets minimum 44x44px
// 4. Navigate to /plans
// 5. Plan cards stack vertically
// 6. Click plan card - detail page loads
// 7. Navigate to /plans/:id/work-items
// 8. Work items display in list (not table)
// 9. Tap work item - detail modal full-screen
// 10. Navigate to /plans/:id/board
// 11. Kanban board scrolls horizontally
// 12. Swipe left/right - columns scroll
// 13. Drag work item card - touch drag works
// 14. Open hamburger menu - navigation drawer slides in
// 15. Tap outside - drawer closes

// Manual testing workflow - Tablet (768px)
// 16. Set viewport to 768x1024 (iPad)
// 17. Navigate to / (Dashboard)
// 18. Widgets display 2 columns
// 19. Navigate to /plans/:id/work-items
// 20. Table view shows 3-4 columns (scrollable)
// 21. Navigate to /plans/:id/board
// 22. Kanban columns fit 2-3 per screen
// 23. Touch drag works smoothly

// Manual testing workflow - Desktop (1920px)
// 24. Set viewport to 1920x1080
// 25. Navigate to / (Dashboard)
// 26. Widgets display 3 columns
// 27. Navigate to /plans/:id/work-items
// 28. Table shows all columns
// 29. Navigate to /plans/:id/board
// 30. All kanban columns visible

// Touch interactions
// 31. Test on iPad simulator (Xcode)
// 32. Tap buttons - immediate response
// 33. Swipe kanban board - smooth scrolling
// 34. Drag work item card - visual feedback
// 35. Long press for context menu (optional)
// 36. Pinch to zoom disabled (no accidental zoom)

// Overflow check
// 37. Navigate through all pages at 375px
// 38. Check for horizontal scrollbar
// 39. Verify no content cut off
// 40. Test long titles and descriptions
// 41. Verify text wraps correctly

// Real device testing
// 42. Open on iPhone (Safari)
// 43. Verify touch interactions
// 44. Check performance (60fps scrolling)
// 45. Open on Android phone (Chrome)
// 46. Verify layout consistency
// 47. Check touch responsiveness
```

## Additional Notes

- Responsive layout structure:
  ```tsx
  // Mobile-first approach
  function DashboardPage() {
    return (
      <div className="container mx-auto px-4 py-6">
        {/* Single column on mobile, 2 on md, 3 on lg */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <PlanOverviewCard />
          <UnblockedItemsWidget />
          <ActivityFeed />
        </div>
      </div>
    );
  }

  // Touch-friendly button
  function MobileButton({ children, onClick }: Props) {
    return (
      <button
        onClick={onClick}
        className="min-h-[44px] min-w-[44px] px-4 py-2 text-base"
      >
        {children}
      </button>
    );
  }

  // Responsive table/card toggle
  function WorkItemsList({ items }: Props) {
    const isMobile = useMediaQuery('(max-width: 768px)');

    return isMobile ? (
      <div className="space-y-2">
        {items.map(item => (
          <WorkItemCard key={item.id} item={item} />
        ))}
      </div>
    ) : (
      <WorkItemsTable items={items} />
    );
  }

  // Custom media query hook
  function useMediaQuery(query: string): boolean {
    const [matches, setMatches] = useState(false);

    useEffect(() => {
      const media = window.matchMedia(query);
      setMatches(media.matches);

      const listener = (e: MediaQueryListEvent) => {
        setMatches(e.matches);
      };

      media.addEventListener('change', listener);
      return () => media.removeEventListener('change', listener);
    }, [query]);

    return matches;
  }
  ```

- Tailwind responsive patterns:
  ```tsx
  // Responsive padding
  <div className="px-4 md:px-6 lg:px-8">

  // Responsive text size
  <h1 className="text-2xl md:text-3xl lg:text-4xl">

  // Hide on mobile, show on desktop
  <div className="hidden md:block">

  // Show on mobile only
  <div className="block md:hidden">

  // Responsive grid
  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">

  // Responsive flex direction
  <div className="flex flex-col md:flex-row gap-4">
  ```

- Mobile navigation drawer:
  ```tsx
  function MobileNavDrawer({ isOpen, onClose }: Props) {
    return (
      <>
        {/* Overlay */}
        {isOpen && (
          <div
            className="fixed inset-0 bg-black bg-opacity-50 z-40"
            onClick={onClose}
          />
        )}

        {/* Drawer */}
        <div
          className={`fixed top-0 left-0 h-full w-64 bg-white shadow-lg z-50 transform transition-transform ${
            isOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <nav className="p-4">
            <Link to="/">Dashboard</Link>
            <Link to="/plans">Plans</Link>
            {/* More nav links */}
          </nav>
        </div>
      </>
    );
  }
  ```

- Kanban horizontal scroll:
  ```tsx
  function KanbanBoard() {
    return (
      <div className="overflow-x-auto">
        <div className="flex gap-4 min-w-max md:min-w-0">
          {columns.map(column => (
            <KanbanColumn key={column.id} column={column} />
          ))}
        </div>
      </div>
    );
  }
  ```

- Disable pinch-to-zoom (add to HTML head):
  ```html
  <meta
    name="viewport"
    content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no"
  />
  ```

- Test on real devices using BrowserStack or similar
- Use Chrome DevTools device toolbar for initial testing
- Consider iOS Safari safe areas for notched devices

## References

- Tailwind responsive design: https://tailwindcss.com/docs/responsive-design
- Touch target size: WCAG 2.5.5 (minimum 44x44px)
- Mobile-first CSS: https://web.dev/responsive-web-design-basics/
