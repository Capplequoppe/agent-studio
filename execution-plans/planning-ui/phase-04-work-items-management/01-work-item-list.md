# Task 4.1: Work Item List Component

## Description

Implement the work item list component that displays all work items for a plan or epic. Support filtering by epic, status, and priority with a clean tabular or card-based layout.

## Acceptance Criteria

- [ ] Create `frontend/src/components/planning/WorkItemList.tsx`
- [ ] Display work items in table/card layout (switchable view)
- [ ] Table columns:
  - Title (with link to detail)
  - Status badge
  - Priority badge
  - Epic name
  - Acceptance criteria count
  - Created date
- [ ] Card layout shows same information in stacked format
- [ ] Filter by epic dropdown (shows all epics + "All Epics")
- [ ] Filter by status multi-select (draft, ready, in_progress, completed, etc.)
- [ ] Filter by priority multi-select (low, medium, high, critical)
- [ ] "Create Work Item" button at top
- [ ] Empty state when no work items match filters
- [ ] Loading skeleton during fetch
- [ ] Pagination for 50+ work items
- [ ] Clicking row/card opens work item detail modal
- [ ] Mobile responsive (cards on mobile, table on desktop)
- [ ] No TypeScript errors (`pnpm typecheck`)

## How It Contributes to the Overall Execution Plan

The work item list is the primary view for browsing and managing tasks within a plan. Effective filtering and display helps users quickly find and act on specific work items.

## How It Applies DDD, Clean Architecture, Clean Code, and SOLID Principles

- **DDD**: WorkItemList displays WorkItem entities filtered by business rules
- **Clean Architecture**:
  - Component receives work items via plan context
  - Filtering logic can be extracted to utility functions
  - Pure presentation component
- **Clean Code**:
  - Extract WorkItemRow/WorkItemCard as separate components
  - Descriptive filter function names
  - Single level of abstraction per render function
- **SOLID**:
  - **SRP**: List renders items, filters handle selection
  - **OCP**: Easy to add new filter types
  - **DIP**: Component depends on WorkItem interface

## Test Cases

```typescript
// Manual testing workflow
// 1. Navigate to /plans/:id/work-items
// 2. Verify work item list displays (table view default)
// 3. Click view toggle - switches to card layout
// 4. Create work items in different epics
// 5. Filter by epic - list updates
// 6. Filter by status (multiple selections) - list updates
// 7. Filter by priority - list updates
// 8. Apply multiple filters - all conditions apply (AND logic)
// 9. Clear filters - all items show
// 10. Click work item row - detail modal opens
// 11. Create 60 work items - pagination appears
// 12. Navigate to page 2 - next items load
// 13. Empty plan - empty state displays
// 14. Resize window - switches to card view on mobile
```

## Additional Notes

- Work items come from plan context: `plan.workItems`
- Filtering implementation:
  ```typescript
  const filteredWorkItems = useMemo(() => {
    let filtered = workItems;

    if (epicFilter && epicFilter !== 'all') {
      filtered = filtered.filter(wi => wi.epicRef === epicFilter);
    }

    if (statusFilters.length > 0) {
      filtered = filtered.filter(wi => statusFilters.includes(wi.status));
    }

    if (priorityFilters.length > 0) {
      filtered = filtered.filter(wi => priorityFilters.includes(wi.priority));
    }

    return filtered;
  }, [workItems, epicFilter, statusFilters, priorityFilters]);
  ```
- Pagination: use `react-table` or manual implementation with `slice()`
- Table should be sortable by column (click header to sort)
- Consider virtual scrolling for 100+ items (react-window)
- Filter state persists in URL query params (Phase 9)
- Alternative view: grouped by epic with expand/collapse

## References

- Table patterns: https://tailwindui.com/components/application-ui/lists/tables
- Pagination: https://www.w3.org/WAI/ARIA/apg/patterns/table/
