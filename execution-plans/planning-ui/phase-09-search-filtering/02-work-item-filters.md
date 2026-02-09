# Task 9.2: Work Item Filters

## Status: Deferred to Post-MVP

**This task will be implemented after MVP validation with users.**

After validating core planning functionality (Phases 0-4) with real users, return to this task to implement advanced filtering based on validated user needs. Basic filtering within views is included in MVP.

## Description

Implement a comprehensive filtering system for work items with multi-select status, priority, and epic filters. Filters combine with AND logic and update the work items list dynamically.

## Acceptance Criteria

- [ ] Create `WorkItemFilters.tsx` component
- [ ] Filter panel in work items list page sidebar or collapsible panel
- [ ] Status filter:
  - Multi-select checkboxes (draft, ready, in_progress, completed, blocked)
  - Select/deselect all option
- [ ] Priority filter:
  - Multi-select checkboxes (critical, high, medium, low)
  - Select/deselect all option
- [ ] Epic filter:
  - Single-select dropdown with all epics
  - Option: "All Epics" (no filter)
- [ ] "Apply Filters" button updates work items list
- [ ] "Clear Filters" button resets all filters
- [ ] Active filter count badge on filter button
- [ ] Filters combine with AND logic (all must match)
- [ ] Loading state while applying filters
- [ ] Empty result state with filter summary
- [ ] Mobile: collapsible filter panel with toggle button
- [ ] Desktop: fixed sidebar or expandable panel
- [ ] No TypeScript errors (`pnpm typecheck`)

## How It Contributes to the Overall Execution Plan

Filtering enables focused views on subsets of work items, helping teams concentrate on relevant tasks (e.g., high-priority ready items, blocked items).

## How It Applies DDD, Clean Architecture, Clean Code, and SOLID Principles

- **DDD**: Filters query work items by domain attributes (status, priority, epic)
- **Clean Architecture**:
  - Component handles UI (presentation)
  - Filtering logic delegated to API (application layer)
  - Domain model defines filterable attributes
- **Clean Code**:
  - Extract filter state management to custom hook
  - Clear filter component organization
  - Descriptive filter option labels
- **SOLID**:
  - **SRP**: Component displays filters, hook manages state
  - **OCP**: Easy to add filter types without changing UI
  - **DIP**: Component depends on filter data interface

## Test Cases

```typescript
// Manual testing workflow
// 1. Navigate to /plans/:id/work-items
// 2. Work items list displays all items (unfiltered)
// 3. Filter panel visible in sidebar (desktop) or collapsed (mobile)
// 4. Click "Filters" button - panel expands
// 5. Status filter shows checkboxes:
//    - ☐ Draft
//    - ☐ Ready
//    - ☐ In Progress
//    - ☐ Completed
//    - ☐ Blocked
// 6. Check "Ready" and "In Progress" boxes
// 7. Priority filter shows checkboxes:
//    - ☐ Critical
//    - ☐ High
//    - ☐ Medium
//    - ☐ Low
// 8. Check "High" box
// 9. Epic filter dropdown shows:
//    - "All Epics"
//    - "Epic 1"
//    - "Epic 2"
//    - etc.
// 10. Select "Epic 1"
// 11. Active filter badge shows: "3 filters"
// 12. Click "Apply Filters" button
// 13. Loading spinner shows briefly
// 14. Work items list updates
// 15. Only shows items matching:
//     - Status: Ready OR In Progress
//     - Priority: High
//     - Epic: Epic 1
// 16. Result count: "Showing 5 of 20 work items"

// Clear filters
// 17. Click "Clear Filters" button
// 18. All checkboxes uncheck
// 19. Epic dropdown resets to "All Epics"
// 20. Click "Apply Filters"
// 21. Full list displays (20 items)
// 22. Active filter badge hidden

// Select all
// 23. Click "Select All" in status filter
// 24. All status checkboxes check
// 25. Click "Select All" again - all uncheck
// 26. Same behavior for priority filter

// Empty results
// 27. Apply filters that match no items
//     - Status: Completed
//     - Priority: Critical
//     - Epic: Epic 1
// 28. Empty state displays:
//     - "No work items match your filters"
//     - Active filters summary: "Status: Completed, Priority: Critical, Epic: Epic 1"
//     - "Clear Filters" button

// Mobile responsive
// 29. Resize to mobile (375px)
// 30. Filter panel collapses by default
// 31. "Filters" button with badge shows: "Filters (3)"
// 32. Click button - full-screen filter modal opens
// 33. Apply filters - modal closes
// 34. List updates

// URL persistence (see Task 9.3)
// 35. Apply filters
// 36. URL updates with filter params
// 37. Refresh page - filters persist
```

## Additional Notes

- Implementation structure:
  ```tsx
  interface WorkItemFilters {
    statuses: WorkItemStatus[];
    priorities: WorkItemPriority[];
    epicId: string | null;
  }

  function WorkItemFiltersPanel({ planId }: Props) {
    const [filters, setFilters] = useState<WorkItemFilters>({
      statuses: [],
      priorities: [],
      epicId: null,
    });

    const { data: epics } = useQuery({
      queryKey: ['plans', planId, 'epics'],
      queryFn: () => api.getEpics(planId),
    });

    const activeFilterCount = useMemo(() => {
      let count = 0;
      if (filters.statuses.length > 0) count++;
      if (filters.priorities.length > 0) count++;
      if (filters.epicId) count++;
      return count;
    }, [filters]);

    const handleStatusToggle = (status: WorkItemStatus) => {
      setFilters(prev => ({
        ...prev,
        statuses: prev.statuses.includes(status)
          ? prev.statuses.filter(s => s !== status)
          : [...prev.statuses, status],
      }));
    };

    const handleSelectAllStatuses = () => {
      const allStatuses: WorkItemStatus[] = [
        'draft',
        'ready',
        'in_progress',
        'completed',
        'blocked',
      ];
      setFilters(prev => ({
        ...prev,
        statuses: prev.statuses.length === allStatuses.length ? [] : allStatuses,
      }));
    };

    const handleClearFilters = () => {
      setFilters({
        statuses: [],
        priorities: [],
        epicId: null,
      });
    };

    const handleApplyFilters = () => {
      // Update query params (see Task 9.3)
      // Or trigger filtered query
      queryClient.setQueryData(['work-items', 'filters'], filters);
    };

    return (
      <div className="bg-white border rounded-lg p-4 space-y-6">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">
            Filters
            {activeFilterCount > 0 && (
              <span className="ml-2 px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded">
                {activeFilterCount}
              </span>
            )}
          </h3>
          <button
            onClick={handleClearFilters}
            className="text-sm text-gray-600 hover:text-gray-900"
          >
            Clear All
          </button>
        </div>

        <div className="space-y-4">
          {/* Status Filter */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium">Status</label>
              <button
                onClick={handleSelectAllStatuses}
                className="text-xs text-blue-600 hover:underline"
              >
                Select All
              </button>
            </div>
            <div className="space-y-2">
              {STATUS_OPTIONS.map(status => (
                <label key={status.value} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={filters.statuses.includes(status.value)}
                    onChange={() => handleStatusToggle(status.value)}
                  />
                  <StatusBadge status={status.value} />
                  <span className="text-sm">{status.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Priority Filter */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium">Priority</label>
              <button
                onClick={handleSelectAllPriorities}
                className="text-xs text-blue-600 hover:underline"
              >
                Select All
              </button>
            </div>
            <div className="space-y-2">
              {PRIORITY_OPTIONS.map(priority => (
                <label key={priority.value} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={filters.priorities.includes(priority.value)}
                    onChange={() => handlePriorityToggle(priority.value)}
                  />
                  <PriorityBadge priority={priority.value} />
                  <span className="text-sm">{priority.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Epic Filter */}
          <div>
            <label className="block text-sm font-medium mb-2">Epic</label>
            <select
              value={filters.epicId || ''}
              onChange={e =>
                setFilters(prev => ({
                  ...prev,
                  epicId: e.target.value || null,
                }))
              }
              className="w-full"
            >
              <option value="">All Epics</option>
              {epics?.map(epic => (
                <option key={epic.id} value={epic.id}>
                  {epic.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          onClick={handleApplyFilters}
          className="w-full px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          Apply Filters
        </button>
      </div>
    );
  }

  const STATUS_OPTIONS = [
    { value: 'draft' as const, label: 'Draft' },
    { value: 'ready' as const, label: 'Ready' },
    { value: 'in_progress' as const, label: 'In Progress' },
    { value: 'completed' as const, label: 'Completed' },
    { value: 'blocked' as const, label: 'Blocked' },
  ];

  const PRIORITY_OPTIONS = [
    { value: 'critical' as const, label: 'Critical' },
    { value: 'high' as const, label: 'High' },
    { value: 'medium' as const, label: 'Medium' },
    { value: 'low' as const, label: 'Low' },
  ];
  ```

- Backend API with filter params:
  ```typescript
  // GET /api/plans/:id/work-items?statuses=ready,in_progress&priorities=high&epicId=123
  interface GetWorkItemsParams {
    statuses?: string; // Comma-separated
    priorities?: string; // Comma-separated
    epicId?: string;
  }
  ```

- Filter state management hook:
  ```typescript
  function useWorkItemFilters() {
    const [filters, setFilters] = useState<WorkItemFilters>({
      statuses: [],
      priorities: [],
      epicId: null,
    });

    const applyFilter = (key: keyof WorkItemFilters, value: any) => {
      setFilters(prev => ({ ...prev, [key]: value }));
    };

    const clearFilters = () => {
      setFilters({ statuses: [], priorities: [], epicId: null });
    };

    return { filters, applyFilter, clearFilters };
  }
  ```

- Empty result state with filter summary:
  ```tsx
  function EmptyFilteredResults({ filters }: Props) {
    return (
      <div className="text-center py-12">
        <div className="text-5xl mb-4">🔍</div>
        <h3 className="text-xl font-semibold mb-2">
          No work items match your filters
        </h3>
        <div className="text-sm text-gray-600 space-y-1">
          {filters.statuses.length > 0 && (
            <p>Status: {filters.statuses.join(', ')}</p>
          )}
          {filters.priorities.length > 0 && (
            <p>Priority: {filters.priorities.join(', ')}</p>
          )}
          {filters.epicId && <p>Epic: {getEpicName(filters.epicId)}</p>}
        </div>
        <button onClick={clearFilters} className="mt-4 text-blue-600">
          Clear Filters
        </button>
      </div>
    );
  }
  ```

- Consider adding saved filter presets (e.g., "My High Priority", "Blocked Items")
- Add filter result count before applying (e.g., "23 results")
- Persist filter collapsed state in localStorage

## References

- Backend API: `GET /api/plans/:id/work-items` with query params
- Filter persistence: See Task 9.3
- React Query with params: Use queryKey with filter values
