# Task 9.3: Filter Persistence via URL Params

## Status: Deferred to Post-MVP

**This task will be implemented after MVP validation with users.**

After validating core planning functionality (Phases 0-4) with real users, return to this task to implement filter persistence based on validated user workflows.

## Description

Implement filter persistence using URL query parameters, enabling shareable links, browser history navigation, and filter state restoration on page load.

## Acceptance Criteria

- [ ] Filters encoded in URL query params
- [ ] Format: `?status=ready,in_progress&priority=high&epic=123`
- [ ] URL updates when filters applied (no page reload)
- [ ] Use React Router's `useSearchParams` hook
- [ ] Filters restored from URL on page load
- [ ] Shareable links preserve filter state
- [ ] Browser back/forward buttons work correctly
- [ ] URL updates reflect filter changes
- [ ] Empty params removed from URL (clean URLs)
- [ ] Invalid params ignored gracefully
- [ ] URL encoding handles special characters
- [ ] Deep links navigate to filtered views
- [ ] Mobile: share button copies filtered URL
- [ ] No TypeScript errors (`pnpm typecheck`)

## How It Contributes to the Overall Execution Plan

URL-based filter persistence enables collaboration (share filtered views), bookmarking, and seamless navigation. It's essential for professional workflow tools.

## How It Applies DDD, Clean Architecture, Clean Code, and SOLID Principles

- **DDD**: URL represents application state (filter criteria)
- **Clean Architecture**:
  - URL handling isolated in custom hook
  - Component depends on filter abstraction
  - Router is infrastructure concern
- **Clean Code**:
  - Extract URL serialization to utility functions
  - Clear param naming conventions
  - Single source of truth (URL)
- **SOLID**:
  - **SRP**: Hook manages URL sync, component displays filters
  - **OCP**: Easy to add params without changing sync logic
  - **DIP**: Component depends on filter interface, not URL details

## Test Cases

```typescript
// Manual testing workflow
// 1. Navigate to /plans/:id/work-items
// 2. URL: /plans/123/work-items (no params)
// 3. Apply filters:
//    - Status: ready, in_progress
//    - Priority: high
//    - Epic: 456
// 4. Click "Apply Filters"
// 5. URL updates: /plans/123/work-items?status=ready,in_progress&priority=high&epic=456
// 6. Page does not reload (client-side navigation)
// 7. Work items list filters apply

// URL restoration
// 8. Refresh page (F5)
// 9. Filters restore from URL params
// 10. Filter panel shows selected filters
// 11. Work items list displays filtered results

// Shareable links
// 12. Copy URL from address bar
// 13. Open in new tab
// 14. Page loads with filters applied
// 15. Same filtered view as original tab

// Browser history
// 16. Apply filter: status=ready
// 17. URL: ?status=ready
// 18. Apply filter: priority=high
// 19. URL: ?status=ready&priority=high
// 20. Click browser back button
// 21. URL: ?status=ready
// 22. Filters update (priority removed)
// 23. Click browser forward button
// 24. URL: ?status=ready&priority=high
// 25. Filters restore

// Clear filters
// 26. Click "Clear Filters"
// 27. URL updates: /plans/123/work-items (params removed)
// 28. Clean URL without query string

// Invalid params
// 29. Manually edit URL: ?status=invalid,ready&priority=high
// 30. Page loads
// 31. Invalid "invalid" status ignored
// 32. Valid "ready" status applied
// 33. Console warning logged (optional)

// Special characters
// 34. Create epic with special title: "Epic & Test"
// 35. Apply epic filter
// 36. URL encodes: ?epic=456 (ID, not title)
// 37. URL remains readable

// Mobile share
// 38. Resize to mobile
// 39. Apply filters
// 40. Click share button (if available)
// 41. Filtered URL copied to clipboard
// 42. Notification: "Link copied"
// 43. Paste in message - shareable link works
```

## Additional Notes

- Implementation structure:
  ```tsx
  function useFilterParams() {
    const [searchParams, setSearchParams] = useSearchParams();

    const filters = useMemo<WorkItemFilters>(() => {
      const statusParam = searchParams.get('status');
      const priorityParam = searchParams.get('priority');
      const epicParam = searchParams.get('epic');

      return {
        statuses: statusParam
          ? (statusParam.split(',').filter(isValidStatus) as WorkItemStatus[])
          : [],
        priorities: priorityParam
          ? (priorityParam.split(',').filter(isValidPriority) as WorkItemPriority[])
          : [],
        epicId: epicParam || null,
      };
    }, [searchParams]);

    const updateFilters = useCallback(
      (newFilters: WorkItemFilters) => {
        const params = new URLSearchParams();

        if (newFilters.statuses.length > 0) {
          params.set('status', newFilters.statuses.join(','));
        }

        if (newFilters.priorities.length > 0) {
          params.set('priority', newFilters.priorities.join(','));
        }

        if (newFilters.epicId) {
          params.set('epic', newFilters.epicId);
        }

        setSearchParams(params, { replace: true });
      },
      [setSearchParams]
    );

    const clearFilters = useCallback(() => {
      setSearchParams(new URLSearchParams(), { replace: true });
    }, [setSearchParams]);

    return { filters, updateFilters, clearFilters };
  }

  // Usage in component
  function WorkItemsListPage() {
    const { filters, updateFilters, clearFilters } = useFilterParams();

    const { data: workItems } = useQuery({
      queryKey: ['plans', planId, 'work-items', filters],
      queryFn: () => api.getWorkItems(planId, filters),
    });

    return (
      <div>
        <WorkItemFiltersPanel
          filters={filters}
          onApplyFilters={updateFilters}
          onClearFilters={clearFilters}
        />
        <WorkItemsList items={workItems} />
      </div>
    );
  }

  // Validation helpers
  const VALID_STATUSES: WorkItemStatus[] = [
    'draft',
    'ready',
    'in_progress',
    'completed',
    'blocked',
  ];

  const VALID_PRIORITIES: WorkItemPriority[] = [
    'critical',
    'high',
    'medium',
    'low',
  ];

  function isValidStatus(value: string): value is WorkItemStatus {
    return VALID_STATUSES.includes(value as WorkItemStatus);
  }

  function isValidPriority(value: string): value is WorkItemPriority {
    return VALID_PRIORITIES.includes(value as WorkItemPriority);
  }
  ```

- URL param conventions:
  - Use singular names: `status`, not `statuses`
  - Use comma-separated values for arrays
  - Use IDs for entities, not titles
  - Keep params short and readable

- Deep linking support:
  ```tsx
  // Generate shareable link
  function generateFilteredLink(planId: string, filters: WorkItemFilters): string {
    const params = new URLSearchParams();

    if (filters.statuses.length > 0) {
      params.set('status', filters.statuses.join(','));
    }

    if (filters.priorities.length > 0) {
      params.set('priority', filters.priorities.join(','));
    }

    if (filters.epicId) {
      params.set('epic', filters.epicId);
    }

    const queryString = params.toString();
    return `${window.location.origin}/plans/${planId}/work-items${queryString ? `?${queryString}` : ''}`;
  }

  // Copy to clipboard
  async function handleShareFilters() {
    const link = generateFilteredLink(planId, filters);
    await navigator.clipboard.writeText(link);
    toast.success('Link copied to clipboard');
  }
  ```

- React Router configuration:
  ```tsx
  // Ensure router supports search params
  <BrowserRouter>
    <Routes>
      <Route path="/plans/:id/work-items" element={<WorkItemsListPage />} />
    </Routes>
  </BrowserRouter>
  ```

- URL encoding handled automatically by URLSearchParams
- Use `replace: true` in setSearchParams to avoid polluting browser history with every filter change
- Consider adding URL param version for future compatibility (e.g., `v=1`)

## References

- React Router: `useSearchParams` hook
- URLSearchParams API: https://developer.mozilla.org/en-US/docs/Web/API/URLSearchParams
- URL encoding: Automatic via URLSearchParams
