# Task 9.1: Global Search

## Status: Deferred to Post-MVP

**This task will be implemented after MVP validation with users.**

After validating core planning functionality (Phases 0-4) with real users, return to this task to implement global search based on validated user needs and actual search patterns.

## Description

Implement a global search feature that searches across plans, epics, and work items with debounced input, highlighted results, and recent search history.

## Acceptance Criteria

- [ ] Create `GlobalSearch.tsx` component in header/toolbar
- [ ] Search input with icon (magnifying glass)
- [ ] Keyboard shortcut: Cmd/Ctrl+K opens search
- [ ] Debounced input (300ms delay) to reduce API calls
- [ ] Search calls `GET /api/plans/search?q={query}`
- [ ] Results page displays grouped results:
  - "Plans" section with matching plans
  - "Epics" section with matching epics
  - "Work Items" section with matching work items
- [ ] Each result shows:
  - Title with matched text highlighted
  - Description snippet (truncated to 100 chars)
  - Type badge (Plan, Epic, Work Item)
  - Plan name (for epics and work items)
- [ ] Click result navigates to detail view
- [ ] Empty state when no results:
  - Icon: 🔍
  - Message: "No results found for '{query}'"
  - Suggestion: "Try different keywords"
- [ ] Recent searches saved in localStorage (last 5)
- [ ] Recent searches dropdown below input
- [ ] Click recent search applies it
- [ ] Clear recent searches button
- [ ] Esc key closes search or clears input
- [ ] Loading indicator during search
- [ ] Mobile responsive (full-screen search on mobile)
- [ ] No TypeScript errors (`pnpm typecheck`)

## How It Contributes to the Overall Execution Plan

Global search enables quick discovery of plans, epics, and work items without navigating through hierarchies. This is essential for large projects with many entities.

## How It Applies DDD, Clean Architecture, Clean Code, and SOLID Principles

- **DDD**: Search queries across aggregates (Plan, Epic, WorkItem)
- **Clean Architecture**:
  - Component handles UI (presentation)
  - Search service aggregates results (application layer)
  - Full-text search in infrastructure layer
- **Clean Code**:
  - Extract debouncing to custom hook `useDebounce`
  - Clear result highlighting with utility function
  - Single responsibility per component
- **SOLID**:
  - **SRP**: Component displays search, hook manages query
  - **OCP**: Easy to add result types without changing UI
  - **DIP**: Component depends on search API interface

## Test Cases

```typescript
// Manual testing workflow
// 1. Navigate to any page
// 2. Press Cmd+K (Mac) or Ctrl+K (Windows/Linux)
// 3. Search input focuses and highlights
// 4. Search modal/overlay appears
// 5. Type "auth" in search input
// 6. Wait 300ms (debounce delay)
// 7. API call fires: GET /api/plans/search?q=auth
// 8. Results display grouped:
//    - Plans (1 result): "Authentication System"
//    - Epics (2 results): "Auth Epic", "User Auth"
//    - Work Items (5 results): "Implement auth API", "Auth tests", etc.
// 9. Matched text "auth" highlighted in yellow
// 10. Hover over result - background highlights
// 11. Click "Implement auth API" work item
// 12. Navigates to /plans/:id/work-items/:itemId
// 13. Search closes

// Recent searches
// 14. Press Cmd+K again
// 15. Recent searches dropdown shows:
//     - "auth" (last search)
// 16. Type new search "plan"
// 17. Wait for results
// 18. Close search
// 19. Reopen search
// 20. Recent searches now shows:
//     - "plan"
//     - "auth"
// 21. Click "auth" in recent searches
// 22. Search executes with "auth"
// 23. Results display

// Empty state
// 24. Search for "zzzznonexistent"
// 25. No results found
// 26. Empty state displays:
//     - 🔍 icon
//     - "No results found for 'zzzznonexistent'"
//     - "Try different keywords"

// Keyboard navigation
// 27. Press Cmd+K
// 28. Type search query
// 29. Press Esc - input clears
// 30. Press Esc again - search closes
// 31. Reopen, type query
// 32. Press Down arrow - focus moves to first result
// 33. Press Down arrow - focus moves to next result
// 34. Press Enter - navigates to focused result

// Loading state
// 35. Type query
// 36. Loading spinner appears immediately
// 37. Results load - spinner disappears

// Mobile responsive
// 38. Resize to mobile (375px)
// 39. Search button in header (icon only)
// 40. Click search button
// 41. Full-screen search modal opens
// 42. Search input auto-focuses
// 43. Results display in mobile layout
```

## Additional Notes

- Implementation structure:
  ```tsx
  function GlobalSearch() {
    const [isOpen, setIsOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [recentSearches, setRecentSearches] = useLocalStorage<string[]>(
      'recent-searches',
      []
    );

    const debouncedQuery = useDebounce(query, 300);

    const { data: results, isLoading } = useQuery({
      queryKey: ['search', debouncedQuery],
      queryFn: () => api.search(debouncedQuery),
      enabled: debouncedQuery.length >= 2,
    });

    useEffect(() => {
      const handleKeyDown = (e: KeyboardEvent) => {
        if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
          e.preventDefault();
          setIsOpen(true);
        }
        if (e.key === 'Escape') {
          if (query) {
            setQuery('');
          } else {
            setIsOpen(false);
          }
        }
      };

      document.addEventListener('keydown', handleKeyDown);
      return () => document.removeEventListener('keydown', handleKeyDown);
    }, [query]);

    const handleSearch = (searchQuery: string) => {
      setQuery(searchQuery);
      if (searchQuery && !recentSearches.includes(searchQuery)) {
        setRecentSearches([searchQuery, ...recentSearches].slice(0, 5));
      }
    };

    const clearRecentSearches = () => {
      setRecentSearches([]);
    };

    return (
      <>
        <button
          onClick={() => setIsOpen(true)}
          className="flex items-center gap-2 px-3 py-2 border rounded-lg"
        >
          <SearchIcon size={18} />
          <span className="hidden md:inline text-sm text-gray-600">
            Search...
          </span>
          <kbd className="hidden md:inline px-2 py-1 text-xs bg-gray-100 rounded">
            ⌘K
          </kbd>
        </button>

        {isOpen && (
          <SearchModal
            query={query}
            onQueryChange={handleSearch}
            results={results}
            isLoading={isLoading}
            recentSearches={recentSearches}
            onClearRecent={clearRecentSearches}
            onClose={() => setIsOpen(false)}
          />
        )}
      </>
    );
  }

  function SearchModal({
    query,
    onQueryChange,
    results,
    isLoading,
    recentSearches,
    onClearRecent,
    onClose,
  }: Props) {
    const navigate = useNavigate();

    const handleResultClick = (result: SearchResult) => {
      if (result.type === 'plan') {
        navigate(`/plans/${result.id}`);
      } else if (result.type === 'epic') {
        navigate(`/plans/${result.planId}/epics/${result.id}`);
      } else if (result.type === 'work_item') {
        navigate(`/plans/${result.planId}/work-items/${result.id}`);
      }
      onClose();
    };

    return (
      <div
        className="fixed inset-0 bg-black bg-opacity-50 flex items-start justify-center pt-20 z-50"
        onClick={onClose}
      >
        <div
          className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[600px] overflow-hidden"
          onClick={e => e.stopPropagation()}
        >
          <div className="p-4 border-b">
            <div className="relative">
              <SearchIcon
                className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                size={20}
              />
              <input
                type="text"
                value={query}
                onChange={e => onQueryChange(e.target.value)}
                placeholder="Search plans, epics, work items..."
                className="w-full pl-10 pr-4 py-2 border rounded-lg"
                autoFocus
              />
            </div>
          </div>

          <div className="overflow-y-auto max-h-[500px]">
            {!query && recentSearches.length > 0 && (
              <div className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-sm font-semibold text-gray-600">
                    Recent Searches
                  </h3>
                  <button
                    onClick={onClearRecent}
                    className="text-xs text-gray-500 hover:text-gray-700"
                  >
                    Clear
                  </button>
                </div>
                <div className="space-y-1">
                  {recentSearches.map((search, index) => (
                    <button
                      key={index}
                      onClick={() => onQueryChange(search)}
                      className="w-full text-left px-3 py-2 rounded hover:bg-gray-100"
                    >
                      <ClockIcon size={14} className="inline mr-2 text-gray-400" />
                      {search}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {isLoading && (
              <div className="flex items-center justify-center p-8">
                <LoadingSpinner />
              </div>
            )}

            {results && query && (
              <>
                {results.plans.length === 0 &&
                  results.epics.length === 0 &&
                  results.workItems.length === 0 && (
                    <EmptySearchResults query={query} />
                  )}

                {results.plans.length > 0 && (
                  <SearchResultGroup
                    title="Plans"
                    results={results.plans}
                    onClick={handleResultClick}
                    query={query}
                  />
                )}

                {results.epics.length > 0 && (
                  <SearchResultGroup
                    title="Epics"
                    results={results.epics}
                    onClick={handleResultClick}
                    query={query}
                  />
                )}

                {results.workItems.length > 0 && (
                  <SearchResultGroup
                    title="Work Items"
                    results={results.workItems}
                    onClick={handleResultClick}
                    query={query}
                  />
                )}
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  function highlightMatch(text: string, query: string): React.ReactNode {
    if (!query) return text;

    const regex = new RegExp(`(${query})`, 'gi');
    const parts = text.split(regex);

    return parts.map((part, index) =>
      regex.test(part) ? (
        <mark key={index} className="bg-yellow-200">
          {part}
        </mark>
      ) : (
        <span key={index}>{part}</span>
      )
    );
  }
  ```

- Custom debounce hook:
  ```typescript
  function useDebounce<T>(value: T, delay: number): T {
    const [debouncedValue, setDebouncedValue] = useState<T>(value);

    useEffect(() => {
      const timer = setTimeout(() => {
        setDebouncedValue(value);
      }, delay);

      return () => {
        clearTimeout(timer);
      };
    }, [value, delay]);

    return debouncedValue;
  }
  ```

- Backend API:
  ```typescript
  // GET /api/plans/search?q={query}
  interface SearchResponse {
    plans: Array<{
      id: string;
      type: 'plan';
      title: string;
      description: string;
    }>;
    epics: Array<{
      id: string;
      type: 'epic';
      title: string;
      description: string;
      planId: string;
      planName: string;
    }>;
    workItems: Array<{
      id: string;
      type: 'work_item';
      title: string;
      description: string;
      planId: string;
      planName: string;
    }>;
  }
  ```

- Consider adding search filters: type, status, date range
- Add search analytics to track popular queries
- Implement fuzzy search for typo tolerance

## References

- Backend API: `GET /api/plans/search`
- Keyboard shortcuts: Command palette pattern
- Lucide icons: Search, Clock for recent searches
