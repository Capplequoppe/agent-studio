# Task 5.4: Epic Filtering for Kanban Board

## Description

Implement epic filtering for the kanban board, allowing users to focus on work items from a specific epic or view all items across epics.

## Acceptance Criteria

- [x] Epic filter dropdown in board toolbar
- [x] Dropdown shows:
  - "All Epics" option (default, shows all work items)
  - List of all plan epics
  - Epic work item count in parentheses
- [x] Selecting epic filters board to show only items from that epic
- [x] Column count badges update to reflect filtered items
- [x] Empty columns show "No items in [Epic Name]" message
- [x] Filter selection persists in URL query param
- [x] Filter state restored from URL on page load
- [x] Clear filter button (X icon) to reset to "All Epics"
- [x] Loading state while filtering (debounced) - Note: Filtering is instant via useMemo, no debouncing needed
- [x] Mobile responsive dropdown
- [x] No TypeScript errors (`pnpm typecheck`)

## How It Contributes to the Overall Execution Plan

Epic filtering allows teams to focus on specific phases of the plan, reducing visual clutter and improving workflow management for complex plans with many work items.

## How It Applies DDD, Clean Architecture, Clean Code, and SOLID Principles

- **DDD**: Filter operates on WorkItem-Epic relationship within Plan aggregate
- **Clean Architecture**:
  - Filter is presentation concern (UI state)
  - Filtering logic can be extracted to utility
  - URL params managed by routing layer
- **Clean Code**:
  - Single responsibility: filter controls selection
  - Clear naming: epicFilter, not filter
  - Extract filter logic to useMemo
- **SOLID**:
  - **SRP**: Filter component handles selection, board handles display
  - **OCP**: Easy to add new filter types (priority, assignee)
  - **DIP**: Component depends on Epic interface

## Test Cases

```typescript
// Manual testing workflow
// 1. Navigate to kanban board
// 2. Verify "All Epics" selected by default
// 3. All work items visible across columns
// 4. Click filter dropdown - epic list appears
// 5. Select "Phase 1" epic
// 6. Board filters to show only Phase 1 items
// 7. Column counts update
// 8. Empty columns show "No items in Phase 1"
// 9. Verify URL updates: ?epic=phase1-id
// 10. Copy URL, open in new tab
// 11. Filter restored from URL
// 12. Click clear filter (X) - resets to "All Epics"
// 13. URL updates to remove param
// 14. Drag item between columns while filtered
// 15. Status updates correctly
// 16. Test on mobile - dropdown works
```

## Additional Notes

- Filter implementation:
  ```tsx
  function KanbanBoardPage() {
    const [searchParams, setSearchParams] = useSearchParams();
    const epicFilter = searchParams.get('epic') || 'all';

    const filteredWorkItems = useMemo(() => {
      if (epicFilter === 'all') return workItems;
      return workItems.filter(wi => wi.epicRef === epicFilter);
    }, [workItems, epicFilter]);

    const handleEpicChange = (epicId: string) => {
      if (epicId === 'all') {
        searchParams.delete('epic');
      } else {
        searchParams.set('epic', epicId);
      }
      setSearchParams(searchParams);
    };

    return (
      <div>
        <div className="toolbar">
          <Select
            value={epicFilter}
            onChange={handleEpicChange}
            options={[
              { value: 'all', label: 'All Epics' },
              ...epics.map(epic => ({
                value: epic.id,
                label: `${epic.title} (${workItems.filter(wi => wi.epicRef === epic.id).length})`,
              })),
            ]}
          />
          {epicFilter !== 'all' && (
            <button onClick={() => handleEpicChange('all')}>Clear Filter</button>
          )}
        </div>

        <KanbanBoard workItems={filteredWorkItems} />
      </div>
    );
  }
  ```
- Dropdown should show epic count dynamically
- Consider adding epic color coding (future enhancement)
- Filter could support multiple epic selection (future enhancement)
- URL param persistence enables shareable filtered views

## References

- React Router search params: https://reactrouter.com/en/main/hooks/use-search-params
- Dropdown patterns: https://tailwindui.com/components/application-ui/elements/dropdowns
