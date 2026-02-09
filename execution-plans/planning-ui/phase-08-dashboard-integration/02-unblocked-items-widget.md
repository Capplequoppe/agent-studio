# Task 8.2: Unblocked Work Items Widget

## Status: Deferred to Post-MVP

**This task will be implemented after MVP validation with users.**

After validating core planning functionality (Phases 0-4) with real users, return to this task to implement dashboard widgets based on validated user needs.

## Description

Implement a dashboard widget that displays unblocked work items across all plans, providing a prioritized list of tasks ready to be worked on. Helps teams identify next actions quickly.

## Acceptance Criteria

- [ ] Create `UnblockedItemsWidget.tsx` component
- [ ] Widget title: "Ready to Work On" with count badge
- [ ] Fetch unblocked items from `GET /api/plans/unblocked-items`
- [ ] Display up to 10 unblocked work items
- [ ] Each item shows:
  - Work item title (truncated to 50 chars)
  - Plan name (smaller text, gray)
  - Priority badge (critical, high, medium, low)
  - Status badge (should be "ready" or "draft")
- [ ] Sort by priority (critical → high → medium → low)
- [ ] Click item opens work item detail modal
- [ ] "View All" link navigates to `/plans/work-items?status=ready&blocked=false`
- [ ] Empty state when no unblocked items:
  - Icon: ✅
  - Message: "All tasks are blocked or complete!"
  - Encouragement: "Great job staying on top of dependencies."
- [ ] Loading skeleton matching list structure
- [ ] Refresh button in widget header
- [ ] Mobile responsive (full-width on mobile)
- [ ] No TypeScript errors (`pnpm typecheck`)

## How It Contributes to the Overall Execution Plan

The unblocked items widget surfaces actionable work, reducing friction in finding the next task to start. This is high-value for daily workflow and productivity.

## How It Applies DDD, Clean Architecture, Clean Code, and SOLID Principles

- **DDD**: Widget queries work items across plan aggregates
- **Clean Architecture**:
  - Component handles presentation (UI)
  - Query endpoint aggregates across plans (application layer)
  - Blocked status computed from dependencies (domain logic)
- **Clean Code**:
  - Extract priority sorting to utility function
  - Clear component naming: Widget, not Section
  - Single responsibility per component
- **SOLID**:
  - **SRP**: Widget displays list, modal displays detail
  - **OCP**: Easy to add filtering options without changing widget
  - **DIP**: Component depends on unblocked items API interface

## Test Cases

```typescript
// Manual testing workflow
// 1. Navigate to / (Dashboard)
// 2. "Ready to Work On" widget displays in dashboard grid
// 3. Title shows count: "Ready to Work On (7)"
// 4. List displays up to 10 items
// 5. Each item shows:
//    - Title: "Implement authentication API"
//    - Plan: "Planning Bounded Context" (gray, smaller)
//    - Priority: "High" (orange badge)
//    - Status: "Ready" (blue badge)
// 6. Items sorted by priority:
//    - Critical items first (red badges)
//    - High items second (orange badges)
//    - Medium items third (yellow badges)
//    - Low items last (gray badges)
// 7. Hover over item - background highlights
// 8. Click item - work item detail modal opens
// 9. Modal shows full work item details
// 10. Close modal - return to dashboard
// 11. Click "View All" link
// 12. Navigates to /plans/work-items?status=ready&blocked=false
// 13. Filtered work items list displays

// Empty state
// 14. Complete or block all work items
// 15. Refresh dashboard
// 16. Widget shows empty state:
//     - ✅ icon
//     - "All tasks are blocked or complete!"
//     - "Great job staying on top of dependencies."

// Refresh functionality
// 17. Add new unblocked work item via API
// 18. Click refresh button in widget header
// 19. List updates with new item

// Loading state
// 20. Kill backend
// 21. Refresh dashboard
// 22. Widget shows loading skeleton
// 23. Skeleton matches list item structure
// 24. Restore backend - items load

// Priority color coding
// 25. Verify badge colors:
//     - Critical: red (bg-red-100 text-red-800)
//     - High: orange (bg-orange-100 text-orange-800)
//     - Medium: yellow (bg-yellow-100 text-yellow-800)
//     - Low: gray (bg-gray-100 text-gray-800)

// Mobile responsive
// 26. Resize to mobile (375px)
// 27. Widget takes full width
// 28. Items stack cleanly
// 29. Text remains readable
// 30. Touch targets large enough (44px min)
```

## Additional Notes

- Implementation structure:
  ```tsx
  function UnblockedItemsWidget() {
    const { data: unblockedItems, isLoading, refetch } = useQuery({
      queryKey: ['unblocked-items'],
      queryFn: api.getUnblockedItems,
      select: items => sortByPriority(items).slice(0, 10),
    });

    if (isLoading) {
      return <UnblockedItemsSkeleton />;
    }

    if (!unblockedItems || unblockedItems.length === 0) {
      return <EmptyUnblockedState />;
    }

    return (
      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">
            Ready to Work On
            <span className="ml-2 px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded">
              {unblockedItems.length}
            </span>
          </h3>
          <button
            onClick={() => refetch()}
            className="text-gray-600 hover:text-gray-900"
            title="Refresh"
          >
            <RefreshIcon size={18} />
          </button>
        </div>

        <div className="space-y-2">
          {unblockedItems.map(item => (
            <UnblockedWorkItemCard key={item.id} item={item} />
          ))}
        </div>

        <Link
          to="/plans/work-items?status=ready&blocked=false"
          className="block mt-4 text-sm text-blue-600 hover:underline text-center"
        >
          View All →
        </Link>
      </div>
    );
  }

  interface UnblockedWorkItem {
    id: string;
    title: string;
    planId: string;
    planName: string;
    priority: WorkItemPriority;
    status: WorkItemStatus;
  }

  function UnblockedWorkItemCard({ item }: { item: UnblockedWorkItem }) {
    const [isModalOpen, setIsModalOpen] = useState(false);

    return (
      <>
        <div
          onClick={() => setIsModalOpen(true)}
          className="p-3 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1 min-w-0">
              <p className="font-medium truncate" title={item.title}>
                {item.title}
              </p>
              <p className="text-xs text-gray-500 mt-1">{item.planName}</p>
            </div>
            <div className="flex items-center gap-1 flex-shrink-0">
              <PriorityBadge priority={item.priority} />
              <StatusBadge status={item.status} />
            </div>
          </div>
        </div>

        {isModalOpen && (
          <WorkItemDetailModal
            planId={item.planId}
            workItemId={item.id}
            isOpen={isModalOpen}
            onClose={() => setIsModalOpen(false)}
          />
        )}
      </>
    );
  }

  function sortByPriority(items: UnblockedWorkItem[]): UnblockedWorkItem[] {
    const priorityOrder: Record<WorkItemPriority, number> = {
      critical: 0,
      high: 1,
      medium: 2,
      low: 3,
    };

    return [...items].sort((a, b) => {
      return priorityOrder[a.priority] - priorityOrder[b.priority];
    });
  }

  function EmptyUnblockedState() {
    return (
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <div className="flex flex-col items-center justify-center text-center">
          <div className="text-5xl mb-3">✅</div>
          <h3 className="text-lg font-semibold mb-1">
            All tasks are blocked or complete!
          </h3>
          <p className="text-sm text-gray-600">
            Great job staying on top of dependencies.
          </p>
        </div>
      </div>
    );
  }

  function UnblockedItemsSkeleton() {
    return (
      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <div className="h-6 bg-gray-200 rounded w-48 mb-4 animate-pulse" />
        <div className="space-y-2">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="p-3 rounded-lg animate-pulse">
              <div className="h-5 bg-gray-200 rounded w-3/4 mb-2" />
              <div className="h-4 bg-gray-200 rounded w-1/3" />
            </div>
          ))}
        </div>
      </div>
    );
  }
  ```

- Backend API:
  ```typescript
  // GET /api/plans/unblocked-items
  interface UnblockedItemsResponse {
    workItems: Array<{
      id: string;
      title: string;
      planId: string;
      planName: string;
      priority: WorkItemPriority;
      status: WorkItemStatus;
      epicRef?: string;
    }>;
  }
  ```

- Priority badge colors:
  ```tsx
  function PriorityBadge({ priority }: { priority: WorkItemPriority }) {
    const config = {
      critical: 'bg-red-100 text-red-800',
      high: 'bg-orange-100 text-orange-800',
      medium: 'bg-yellow-100 text-yellow-800',
      low: 'bg-gray-100 text-gray-800',
    };

    return (
      <span className={`px-2 py-1 text-xs font-medium rounded ${config[priority]}`}>
        {priority}
      </span>
    );
  }
  ```

- Consider adding filters: by plan, by epic, by priority
- Add quick actions: "Start Work Item" button (updates status to in_progress)
- Persist widget collapsed state in localStorage
- Auto-refresh every 2 minutes to catch new unblocked items

## References

- Backend API: `GET /api/plans/unblocked-items`
- Work item detail modal: Phase 4 components
- Lucide icons: RefreshCw for refresh button
