# Task 8.1: Plan Overview Cards on Dashboard

## Status: Deferred to Post-MVP

**This task will be implemented after MVP validation with users.**

After validating core planning functionality (Phases 0-4) with real users, return to this task to implement dashboard integration based on validated user needs.

## Description

Implement plan overview cards on the main Dashboard that display key metrics for active plans including title, description, progress, and navigation links. Provides quick visibility into planning status.

## Acceptance Criteria

- [ ] Create `PlanOverviewCard.tsx` component
- [ ] Create `PlanOverviewSection.tsx` section for Dashboard
- [ ] Fetch active plans from `GET /api/plans`
- [ ] Display top 5 most recently updated plans
- [ ] Each card shows:
  - Plan title (truncated to 60 chars)
  - Description (truncated to 120 chars with "...")
  - Progress bar with completion percentage
  - Completion formula: (completed work items / total work items) × 100
  - Epic count badge
  - Work item count badge
  - Last updated timestamp (relative, e.g., "2 hours ago")
- [ ] Card hover state with elevation
- [ ] Click card navigates to `/plans/:id`
- [ ] "View All Plans" link at bottom navigates to `/plans`
- [ ] Empty state when no plans exist:
  - Illustration or icon
  - Message: "No plans yet. Start planning!"
  - "Create Plan" button
- [ ] Loading skeleton with card placeholders
- [ ] Mobile responsive (cards stack vertically)
- [ ] No TypeScript errors (`pnpm typecheck`)

## How It Contributes to the Overall Execution Plan

Dashboard integration brings planning visibility to the main application entry point, helping teams stay aware of plan status without navigating deep into the planning section.

## How It Applies DDD, Clean Architecture, Clean Code, and SOLID Principles

- **DDD**: Cards display plan aggregate summary data
- **Clean Architecture**:
  - Component handles presentation (UI)
  - React Query handles data fetching (infrastructure)
  - Progress calculation is pure function (domain logic)
- **Clean Code**:
  - Extract progress calculation to `calculatePlanProgress` utility
  - Clear component hierarchy: Section → Card
  - Descriptive prop names
- **SOLID**:
  - **SRP**: Card displays single plan, section displays collection
  - **OCP**: Easy to add card decorations without changing layout
  - **DIP**: Component depends on plan data interface

## Test Cases

```typescript
// Manual testing workflow
// 1. Navigate to / (Dashboard)
// 2. "Plans" section displays below existing dashboard content
// 3. Section title: "Plans" with count badge (5)
// 4. 5 plan cards display in grid (3 columns on desktop)
// 5. Each card shows:
//    - Plan title: "Planning Bounded Context"
//    - Description: "Implement planning domain with DDD..."
//    - Progress bar: 65% complete (green)
//    - Badge: "11 Epics"
//    - Badge: "65 Work Items"
//    - "Updated 3 hours ago"
// 6. Hover over card - elevation increases (shadow)
// 7. Click card - navigates to /plans/:id
// 8. Browser back button - return to dashboard
// 9. Progress bar color varies by completion:
//    - 0-33%: red
//    - 34-66%: yellow
//    - 67-100%: green
// 10. Click "View All Plans" link - navigates to /plans
// 11. Verify most recently updated plans appear first

// Empty state
// 12. Delete all plans (via API or direct DB)
// 13. Refresh dashboard
// 14. Empty state displays:
//     - Icon or illustration
//     - "No plans yet. Start planning!"
//     - "Create Plan" button
// 15. Click "Create Plan" - navigates to /plans/new

// Loading state
// 16. Kill backend temporarily
// 17. Refresh dashboard
// 18. Loading skeleton displays with 5 card placeholders
// 19. Skeleton cards have animated shimmer effect
// 20. Restore backend - cards load

// Mobile responsive
// 21. Resize window to 375px (mobile)
// 22. Cards stack vertically (1 column)
// 23. Touch-friendly card size (min 44px height)
// 24. Progress bar remains readable
// 25. Badges stack if needed
```

## Additional Notes

- Implementation structure:
  ```tsx
  function PlanOverviewSection() {
    const { data: plans, isLoading, isError } = useQuery({
      queryKey: ['plans'],
      queryFn: api.getPlans,
      select: plans =>
        plans
          .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
          .slice(0, 5),
    });

    if (isLoading) {
      return <PlanOverviewSkeleton />;
    }

    if (isError) {
      return <ErrorState message="Failed to load plans" />;
    }

    if (!plans || plans.length === 0) {
      return <EmptyPlansState />;
    }

    return (
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold">
            Plans
            <span className="ml-2 text-sm font-normal text-gray-600">
              ({plans.length})
            </span>
          </h2>
          <Link to="/plans" className="text-blue-600 hover:underline">
            View All Plans →
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {plans.map(plan => (
            <PlanOverviewCard key={plan.id} plan={plan} />
          ))}
        </div>
      </section>
    );
  }

  function PlanOverviewCard({ plan }: { plan: Plan }) {
    const navigate = useNavigate();
    const progress = calculatePlanProgress(plan);

    const progressColor =
      progress >= 67 ? 'bg-green-500' : progress >= 34 ? 'bg-yellow-500' : 'bg-red-500';

    return (
      <div
        onClick={() => navigate(`/plans/${plan.id}`)}
        className="p-4 bg-white rounded-lg border border-gray-200 shadow-sm hover:shadow-md transition-shadow cursor-pointer"
      >
        <h3 className="text-lg font-semibold truncate" title={plan.title}>
          {plan.title}
        </h3>

        <p className="text-sm text-gray-600 mt-2 line-clamp-2">
          {plan.description || 'No description'}
        </p>

        <div className="mt-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-gray-500">
            <span>Progress</span>
            <span>{progress}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className={`h-2 rounded-full transition-all ${progressColor}`}
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <div className="mt-4 flex items-center gap-2 flex-wrap">
          <span className="inline-flex items-center px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded">
            {plan.epics.length} Epics
          </span>
          <span className="inline-flex items-center px-2 py-1 text-xs font-medium bg-purple-100 text-purple-800 rounded">
            {plan.workItems.length} Work Items
          </span>
        </div>

        <p className="text-xs text-gray-500 mt-3">
          Updated {formatRelativeTime(plan.updatedAt)}
        </p>
      </div>
    );
  }

  function calculatePlanProgress(plan: Plan): number {
    const total = plan.workItems.length;
    if (total === 0) return 0;

    const completed = plan.workItems.filter(
      wi => wi.status === 'completed'
    ).length;

    return Math.round((completed / total) * 100);
  }

  function EmptyPlansState() {
    const navigate = useNavigate();

    return (
      <div className="flex flex-col items-center justify-center py-12 px-4">
        <div className="text-6xl mb-4">📋</div>
        <h3 className="text-xl font-semibold mb-2">No plans yet</h3>
        <p className="text-gray-600 mb-6">Start planning your next project!</p>
        <button
          onClick={() => navigate('/plans/new')}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          Create Plan
        </button>
      </div>
    );
  }

  function PlanOverviewSkeleton() {
    return (
      <div className="space-y-4">
        <div className="h-8 bg-gray-200 rounded w-32 animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="p-4 bg-white rounded-lg border animate-pulse">
              <div className="h-6 bg-gray-200 rounded w-3/4 mb-2" />
              <div className="h-4 bg-gray-200 rounded w-full mb-1" />
              <div className="h-4 bg-gray-200 rounded w-2/3 mb-4" />
              <div className="h-2 bg-gray-200 rounded w-full mb-4" />
              <div className="flex gap-2">
                <div className="h-6 bg-gray-200 rounded w-16" />
                <div className="h-6 bg-gray-200 rounded w-20" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }
  ```

- React Query configuration for dashboard:
  ```typescript
  {
    queryKey: ['plans'],
    queryFn: api.getPlans,
    staleTime: 60000, // 1 minute
    cacheTime: 300000, // 5 minutes
    refetchInterval: 120000, // Auto-refresh every 2 minutes
  }
  ```

- Progress calculation is pure function (testable)
- Consider adding "Quick Actions" dropdown on card (Archive, Export, etc.)
- For plans with no work items, show "0%" with neutral color (gray)
- Add keyboard navigation (Tab through cards, Enter to open)
- Consider lazy loading cards below fold for performance

## References

- Backend API: `GET /api/plans`
- Dashboard page: `src/pages/Dashboard.tsx`
- Relative time formatting: `date-fns` library
