# Task 8.3: Activity Feed

## Status: Deferred to Post-MVP

**This task will be implemented after MVP validation with users.**

After validating core planning functionality (Phases 0-4) with real users, return to this task to implement activity tracking based on validated user needs.

## Description

Implement a dashboard activity feed that displays a timeline of recent work item status changes, providing visibility into team progress and recent completions.

## Acceptance Criteria

- [ ] Create `ActivityFeed.tsx` component
- [ ] Widget title: "Recent Activity" with refresh button
- [ ] Fetch activity from `GET /api/plans/activity` (or derive from plans)
- [ ] Display last 20 status change events
- [ ] Each entry shows:
  - Work item title (clickable)
  - Status transition (e.g., "ready → in_progress")
  - Timestamp (relative, e.g., "2 hours ago")
  - Plan name (smaller, gray)
- [ ] Group entries by date:
  - "Today"
  - "Yesterday"
  - "This Week"
  - "Earlier"
- [ ] Status transition formatting:
  - Old status badge → arrow → new status badge
  - Color-coded by new status
- [ ] Click entry navigates to work item detail
- [ ] Auto-refresh every 30 seconds (React Query refetchInterval)
- [ ] Empty state when no activity:
  - Icon: 📊
  - Message: "No recent activity"
- [ ] Loading skeleton matching timeline structure
- [ ] Scroll container with max height (400px)
- [ ] Mobile responsive (full-width on mobile)
- [ ] No TypeScript errors (`pnpm typecheck`)

## How It Contributes to the Overall Execution Plan

The activity feed provides team awareness and transparency into work progress. It helps identify what's moving, what's stuck, and who's completing work.

## How It Applies DDD, Clean Architecture, Clean Code, and SOLID Principles

- **DDD**: Activity represents domain events (work item status changed)
- **Clean Architecture**:
  - Component handles presentation (UI)
  - Activity query aggregates events (application layer)
  - Status changes are domain events
- **Clean Code**:
  - Extract date grouping to utility function
  - Clear activity entry formatting
  - Descriptive component names
- **SOLID**:
  - **SRP**: Component displays feed, entry displays single event
  - **OCP**: Easy to add activity types without changing layout
  - **DIP**: Component depends on activity data interface

## Test Cases

```typescript
// Manual testing workflow
// 1. Navigate to / (Dashboard)
// 2. "Recent Activity" widget displays
// 3. Title: "Recent Activity" with refresh icon
// 4. Timeline displays last 20 events
// 5. Events grouped by date:
//    - "Today" section with 5 events
//    - "Yesterday" section with 8 events
//    - "This Week" section with 7 events
// 6. Each event shows:
//    - Title: "Implement API client"
//    - Status: "ready → in_progress" (badges with arrow)
//    - Time: "2 hours ago"
//    - Plan: "Planning UI" (gray)
// 7. Hover over event - background highlights
// 8. Click event - navigates to work item detail
// 9. Browser back - return to dashboard

// Status transition formatting
// 10. Verify status badges show old → new:
//     - "draft → ready" (gray → blue)
//     - "ready → in_progress" (blue → yellow)
//     - "in_progress → completed" (yellow → green)
//     - "completed → blocked" (green → red)
// 11. Arrow between badges clearly visible

// Auto-refresh
// 12. Make status change via API (update work item)
// 13. Wait 30 seconds
// 14. Feed auto-refreshes
// 15. New activity appears at top under "Today"

// Manual refresh
// 16. Make status change via API
// 17. Click refresh button immediately
// 18. Feed updates with new activity

// Empty state
// 19. Clear all work items or activity
// 20. Refresh dashboard
// 21. Empty state displays:
//     - 📊 icon
//     - "No recent activity"

// Date grouping
// 22. Verify date groupings:
//     - Activity from today appears under "Today"
//     - Activity from yesterday under "Yesterday"
//     - Activity from 2-7 days ago under "This Week"
//     - Activity older than 7 days under "Earlier"

// Scrolling
// 23. Add 30+ activity events
// 24. Widget height limited to 400px
// 25. Scroll bar appears
// 26. Smooth scrolling through timeline

// Mobile responsive
// 27. Resize to mobile (375px)
// 28. Widget takes full width
// 29. Entries stack cleanly
// 30. Status badges remain readable
```

## Additional Notes

- Implementation structure:
  ```tsx
  interface ActivityEvent {
    id: string;
    workItemId: string;
    workItemTitle: string;
    planId: string;
    planName: string;
    oldStatus: WorkItemStatus;
    newStatus: WorkItemStatus;
    timestamp: Date;
  }

  function ActivityFeed() {
    const { data: events, isLoading, refetch } = useQuery({
      queryKey: ['activity'],
      queryFn: api.getActivity,
      select: events => events.slice(0, 20),
      refetchInterval: 30000, // Auto-refresh every 30 seconds
    });

    if (isLoading) {
      return <ActivityFeedSkeleton />;
    }

    if (!events || events.length === 0) {
      return <EmptyActivityState />;
    }

    const groupedEvents = groupByDate(events);

    return (
      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">Recent Activity</h3>
          <button
            onClick={() => refetch()}
            className="text-gray-600 hover:text-gray-900"
            title="Refresh"
          >
            <RefreshIcon size={18} />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto space-y-4">
          {Object.entries(groupedEvents).map(([dateGroup, events]) => (
            <div key={dateGroup}>
              <h4 className="text-xs font-semibold text-gray-500 uppercase mb-2">
                {dateGroup}
              </h4>
              <div className="space-y-2">
                {events.map(event => (
                  <ActivityEntry key={event.id} event={event} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  function ActivityEntry({ event }: { event: ActivityEvent }) {
    const navigate = useNavigate();

    return (
      <div
        onClick={() => navigate(`/plans/${event.planId}/work-items/${event.workItemId}`)}
        className="p-3 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <p className="font-medium truncate" title={event.workItemTitle}>
              {event.workItemTitle}
            </p>
            <div className="flex items-center gap-2 mt-1">
              <StatusBadge status={event.oldStatus} size="small" />
              <span className="text-gray-400">→</span>
              <StatusBadge status={event.newStatus} size="small" />
            </div>
            <p className="text-xs text-gray-500 mt-1">{event.planName}</p>
          </div>
          <span className="text-xs text-gray-500 flex-shrink-0">
            {formatRelativeTime(event.timestamp)}
          </span>
        </div>
      </div>
    );
  }

  function groupByDate(events: ActivityEvent[]): Record<string, ActivityEvent[]> {
    const now = new Date();
    const today = startOfDay(now);
    const yesterday = startOfDay(subDays(now, 1));
    const weekAgo = startOfDay(subDays(now, 7));

    const groups: Record<string, ActivityEvent[]> = {
      Today: [],
      Yesterday: [],
      'This Week': [],
      Earlier: [],
    };

    events.forEach(event => {
      const eventDate = startOfDay(event.timestamp);

      if (isSameDay(eventDate, today)) {
        groups.Today.push(event);
      } else if (isSameDay(eventDate, yesterday)) {
        groups.Yesterday.push(event);
      } else if (eventDate >= weekAgo) {
        groups['This Week'].push(event);
      } else {
        groups.Earlier.push(event);
      }
    });

    // Remove empty groups
    return Object.fromEntries(
      Object.entries(groups).filter(([_, events]) => events.length > 0)
    );
  }

  function EmptyActivityState() {
    return (
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <div className="flex flex-col items-center justify-center text-center">
          <div className="text-5xl mb-3">📊</div>
          <h3 className="text-lg font-semibold mb-1">No recent activity</h3>
          <p className="text-sm text-gray-600">
            Work item status changes will appear here.
          </p>
        </div>
      </div>
    );
  }

  function ActivityFeedSkeleton() {
    return (
      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <div className="h-6 bg-gray-200 rounded w-40 mb-4 animate-pulse" />
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i}>
              <div className="h-4 bg-gray-200 rounded w-20 mb-2 animate-pulse" />
              <div className="space-y-2">
                {[...Array(2)].map((_, j) => (
                  <div key={j} className="p-3 rounded-lg animate-pulse">
                    <div className="h-5 bg-gray-200 rounded w-3/4 mb-2" />
                    <div className="h-4 bg-gray-200 rounded w-1/2" />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }
  ```

- Backend API (derived from plans):
  ```typescript
  // GET /api/plans/activity
  interface ActivityResponse {
    events: Array<{
      id: string; // Unique event ID
      workItemId: string;
      workItemTitle: string;
      planId: string;
      planName: string;
      oldStatus: WorkItemStatus;
      newStatus: WorkItemStatus;
      timestamp: string; // ISO 8601
      userId?: string; // If user tracking enabled
    }>;
  }
  ```

- If backend doesn't have activity endpoint, derive from work items:
  ```typescript
  // Client-side activity derivation
  function deriveActivity(plans: Plan[]): ActivityEvent[] {
    const events: ActivityEvent[] = [];

    plans.forEach(plan => {
      plan.workItems.forEach(wi => {
        if (wi.statusHistory) {
          wi.statusHistory.forEach(change => {
            events.push({
              id: `${wi.id}-${change.timestamp}`,
              workItemId: wi.id,
              workItemTitle: wi.title,
              planId: plan.id,
              planName: plan.title,
              oldStatus: change.oldStatus,
              newStatus: change.newStatus,
              timestamp: change.timestamp,
            });
          });
        }
      });
    });

    return events.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  }
  ```

- Consider adding filters: by plan, by status type, by date range
- Add user avatars if user tracking enabled
- Consider pagination for very long history
- Add "Load More" button to fetch older activity beyond 20 items

## References

- Backend API: `GET /api/plans/activity` (or derive from plans)
- Date utilities: `date-fns` library (isSameDay, subDays, startOfDay)
- Status badge: Phase 1 shared components
