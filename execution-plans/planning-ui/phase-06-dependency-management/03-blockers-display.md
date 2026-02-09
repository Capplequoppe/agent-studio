# Task 6.3: Blockers Display

## Description

Implement UI components to display blocking work items for each work item. Show which incomplete dependencies are preventing a work item from being started, with status indicators and quick navigation to blocker details.

## Acceptance Criteria

- [ ] Add "Blockers" section to work item detail view
- [ ] Fetch blockers from `GET /api/plans/:id/work-items/:workItemId/blockers`
- [ ] Display when work item is blocked:
  - Section title: "🚫 Blocked by X items"
  - List of blocking work items with status badges
  - Each blocker clickable to view its details
- [ ] Display when work item is unblocked:
  - Section title: "✅ No blockers"
  - Message: "This work item is ready to start"
- [ ] Show transitive blockers (blockers of blockers):
  - Expandable "View all blockers in chain" link
  - Shows complete dependency chain recursively
  - Visual indentation for blocker depth
- [ ] Add blocker indicator to work item cards:
  - Badge: "Blocked by 3" in red
  - Tooltip on hover shows blocker titles
- [ ] Add blocker filter to work item list:
  - Checkbox: "Show only blocked items"
  - Combines with other filters
- [ ] Blockers update in real-time when dependencies change
- [ ] Loading state while fetching blockers
- [ ] Empty state when no blockers exist
- [ ] Mobile responsive layout
- [ ] No TypeScript errors (`pnpm typecheck`)

## How It Contributes to the Overall Execution Plan

The blockers display helps teams quickly identify what's preventing work from progressing. This visibility is crucial for unblocking work and maintaining velocity.

## How It Applies DDD, Clean Architecture, Clean Code, and SOLID Principles

- **DDD**: Blockers represent domain concept of incomplete dependencies
- **Clean Architecture**:
  - Component handles presentation (UI)
  - API client handles data fetching (infrastructure)
  - Business logic (transitive blockers) in domain layer
- **Clean Code**:
  - Clear visual distinction between blocked/unblocked states
  - Extract transitive blocker logic to utility function
  - Descriptive component names: `BlockersSection`, not `Blocked`
- **SOLID**:
  - **SRP**: Component displays blockers, API client fetches data
  - **OCP**: Easy to add blocker visualizations without changing fetch logic
  - **DIP**: Component depends on blocker data interface

## Test Cases

```typescript
// Manual testing workflow
// 1. Navigate to /plans/:id
// 2. Create work item A
// 3. Create work item B
// 4. Add dependency: A depends on B
// 5. Open work item A detail view
// 6. "Blockers" section shows: "🚫 Blocked by 1 item"
// 7. Blocker list shows: "Work Item B" with status badge (draft)
// 8. Click "Work Item B" - opens detail modal for B
// 9. Close modal - return to A's detail view
// 10. Update B's status to "completed"
// 11. Blockers section updates: "✅ No blockers"
// 12. Message: "This work item is ready to start"

// Test transitive blockers
// 13. Create work item C
// 14. Add dependency: B depends on C
// 15. Update B's status to "ready" (not completed)
// 16. Open work item A detail view
// 17. Blockers section: "🚫 Blocked by 1 item"
// 18. Direct blocker: "Work Item B" (status: ready)
// 19. Click "View all blockers in chain" link
// 20. Expanded view shows:
//     - Work Item B (ready) - direct blocker
//       - Work Item C (draft) - blocker of B
// 21. Indentation shows depth of blocker chain

// Test blocker indicator on cards
// 22. Navigate to work items list
// 23. Work item A card shows badge: "Blocked by 1" (red)
// 24. Hover over badge - tooltip: "Blocked by: Work Item B"
// 25. Work item B card shows no blocker badge

// Test blocker filter
// 26. Check "Show only blocked items" filter
// 27. List shows only work item A
// 28. Uncheck filter - all items visible
// 29. Complete work item B
// 30. Check filter again - no items shown (none blocked)
```

## Additional Notes

- Implementation structure:
  ```tsx
  function BlockersSection({ planId, workItemId }: Props) {
    const { data: blockers, isLoading } = useQuery({
      queryKey: ['plans', planId, 'work-items', workItemId, 'blockers'],
      queryFn: () => api.getWorkItemBlockers(planId, workItemId),
    });

    const [showTransitive, setShowTransitive] = useState(false);

    const directBlockers = blockers?.filter(b => b.depth === 0) || [];
    const transitiveBlockers = blockers?.filter(b => b.depth > 0) || [];

    const isBlocked = directBlockers.length > 0;

    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          {isBlocked ? (
            <>
              <span className="text-2xl">🚫</span>
              <h3 className="text-lg font-semibold text-red-600">
                Blocked by {directBlockers.length} item{directBlockers.length !== 1 ? 's' : ''}
              </h3>
            </>
          ) : (
            <>
              <span className="text-2xl">✅</span>
              <h3 className="text-lg font-semibold text-green-600">No blockers</h3>
            </>
          )}
        </div>

        {isBlocked ? (
          <div className="space-y-2">
            <p className="text-sm text-gray-600">
              Complete these work items to unblock this task:
            </p>
            {directBlockers.map(blocker => (
              <BlockerItem key={blocker.id} blocker={blocker} depth={0} />
            ))}

            {transitiveBlockers.length > 0 && (
              <button
                onClick={() => setShowTransitive(!showTransitive)}
                className="text-sm text-blue-600 hover:underline"
              >
                {showTransitive ? 'Hide' : 'View all blockers in chain'} (
                {transitiveBlockers.length} transitive)
              </button>
            )}

            {showTransitive &&
              transitiveBlockers.map(blocker => (
                <BlockerItem key={blocker.id} blocker={blocker} depth={blocker.depth} />
              ))}
          </div>
        ) : (
          <p className="text-sm text-gray-600">
            This work item is ready to start.
          </p>
        )}
      </div>
    );
  }

  function BlockerItem({ blocker, depth }: Props) {
    return (
      <div
        className="flex items-center gap-3 p-3 bg-gray-50 rounded hover:bg-gray-100"
        style={{ marginLeft: `${depth * 20}px` }}
      >
        <button
          onClick={() => openWorkItemDetail(blocker.id)}
          className="flex-1 text-left font-medium"
        >
          {blocker.title}
        </button>
        <StatusBadge status={blocker.status} />
        {depth > 0 && (
          <span className="text-xs text-gray-500">
            (level {depth} blocker)
          </span>
        )}
      </div>
    );
  }

  // Blocker indicator badge for work item cards
  function WorkItemCard({ workItem, planId }: Props) {
    const { data: isBlocked } = useQuery({
      queryKey: ['plans', planId, 'work-items', workItem.id, 'blocked'],
      queryFn: () => api.isWorkItemBlocked(planId, workItem.id),
    });

    return (
      <div className="card">
        <h3>{workItem.title}</h3>
        {isBlocked?.isBlocked && (
          <div className="relative">
            <span
              className="inline-flex items-center px-2 py-1 text-xs font-semibold bg-red-100 text-red-800 rounded"
              title={isBlocked.blockerTitles.join(', ')}
            >
              🚫 Blocked by {isBlocked.blockerCount}
            </span>
          </div>
        )}
      </div>
    );
  }
  ```

- Backend API responses:
  ```typescript
  // GET /api/plans/:id/work-items/:workItemId/blockers
  interface BlockersResponse {
    workItemId: string;
    blockers: Array<{
      id: string;
      title: string;
      status: WorkItemStatus;
      depth: number; // 0 for direct blockers, 1+ for transitive
    }>;
  }

  // GET /api/plans/:id/work-items/:workItemId/blocked
  interface BlockedStatusResponse {
    workItemId: string;
    isBlocked: boolean;
    blockerCount: number;
    blockerTitles: string[];
  }
  ```

- Real-time updates: Use React Query's `refetchInterval` or WebSocket subscriptions
- For large blocker chains (10+ levels), limit display to first 5 levels with "Show more" button
- Blocker filter checkbox in work item list filter panel:
  ```tsx
  <label>
    <input
      type="checkbox"
      checked={showOnlyBlocked}
      onChange={e => setShowOnlyBlocked(e.target.checked)}
    />
    Show only blocked items
  </label>
  ```

- Consider adding "Blockers" column to table view (similar to "Blocked By" but with list)
- Add quick action: "View blocker" button on blocker badge for instant navigation

## References

- Backend APIs:
  - `GET /api/plans/:id/work-items/:workItemId/blockers`
  - `GET /api/plans/:id/work-items/:workItemId/blocked`
- Blocker data structures: `src/api/dto/planning.dto.ts`
- Real-time updates: React Query refetchInterval or WebSocket
