# Task 6.1: Dependency Table View (MVP Priority)

## Status: MVP Core Feature

This task has been prioritized as the primary dependency visualization for MVP. The table view provides immediate value with lower complexity than graph-based visualizations.

## Description

Implement a tabular view of work items with their dependency information. The table displays sortable columns including work item details, status, dependencies, and blockers, providing a data-dense view for analysis. This is the primary dependency visualization in the MVP - more advanced visualizations (ReactFlow graph, tree view) will be built only after validating this table view meets user needs.

## Acceptance Criteria

- [ ] Create `DependencyTableView.tsx` component
- [ ] Fetch dependency graph from `GET /api/plans/:id/dependency-graph`
- [ ] Table columns:
  - Work Item (title, clickable)
  - Status (badge)
  - Priority (badge)
  - Epic (title, clickable)
  - Depends On (count with expandable list)
  - Blocked By (incomplete blockers count)
- [ ] Sortable by any column (click header to sort)
- [ ] Sorting indicators (↑ ↓) on active column
- [ ] "Depends On" column shows count: "3 dependencies"
- [ ] Click count expands inline to show dependency list
- [ ] "Blocked By" column highlights blocked items in red
- [ ] Click row opens work item detail modal
- [ ] "Add Dependency" button in toolbar
- [ ] Empty state when no work items exist
- [ ] Loading skeleton with table structure
- [ ] Mobile: horizontally scrollable table
- [ ] Sticky table header on scroll
- [ ] No TypeScript errors (`pnpm typecheck`)

## How It Contributes to the Overall Execution Plan

The table view provides a comprehensive data view ideal for analysis, reporting, and identifying patterns across work items. It's particularly useful for sorting by blocked status to prioritize unblocking work.

**MVP Rationale:** Table view was prioritized over ReactFlow graph visualization because:
- Lower implementation complexity (standard HTML table vs. graph layout algorithms)
- Proven UX pattern familiar to all users
- Provides immediate value for dependency analysis
- Enables validation of user needs before investing in complex visualizations
- Mobile-friendly with horizontal scrolling (graphs are challenging on mobile)

## How It Applies DDD, Clean Architecture, Clean Code, and SOLID Principles

- **DDD**: Table displays work item attributes and relationships (domain data)
- **Clean Architecture**:
  - Table component handles presentation
  - Sorting logic isolated in utility functions
  - Data transformation delegated to mapper functions
- **Clean Code**:
  - Extract sorting to `useSortableTable` hook
  - Clear column definitions with type safety
  - Single responsibility per cell renderer
- **SOLID**:
  - **SRP**: Component renders table, hook manages sort state
  - **OCP**: Easy to add columns without changing table logic
  - **DIP**: Component depends on data interface, not concrete API

## Test Cases

```typescript
// Manual testing workflow
// 1. Navigate to /plans/:id/dependencies
// 2. Click "Table" tab
// 3. Table displays with all work items
// 4. Verify columns: Work Item, Status, Priority, Epic, Depends On, Blocked By
// 5. Click "Work Item" column header
// 6. Table sorts alphabetically by title
// 7. Click again - sorts in reverse order
// 8. Sorting indicator shows direction (↑ or ↓)
// 9. Click "Status" column header
// 10. Table sorts by status (draft → ready → in_progress → completed → blocked)
// 11. Click "Blocked By" column header
// 12. Blocked items (count > 0) sort to top
// 13. Verify "Depends On" shows count: "2 dependencies"
// 14. Click count - inline list expands
// 15. List shows: "Feature A", "Feature B"
// 16. Click work item title in list - detail modal opens
// 17. Click count again - list collapses
// 18. Verify "Blocked By" highlights blocked items (red text/bg)
// 19. Click table row - work item detail modal opens
// 20. Close modal - table remains with same sort
// 21. Resize window to mobile width
// 22. Table scrolls horizontally
// 23. Header remains sticky when scrolling down
// 24. Empty state: "No work items yet. Create your first task!"
```

## Additional Notes

- Implementation structure:
  ```tsx
  interface TableColumn<T> {
    key: string;
    header: string;
    sortable: boolean;
    render: (item: T) => React.ReactNode;
    sortFn?: (a: T, b: T) => number;
  }

  function DependencyTableView({ planId }: { planId: string }) {
    const { data: graphData, isLoading } = useQuery({
      queryKey: ['plans', planId, 'dependency-graph'],
      queryFn: () => api.getDependencyGraph(planId),
    });

    const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());

    const columns: TableColumn<DependencyGraphNode>[] = [
      {
        key: 'title',
        header: 'Work Item',
        sortable: true,
        render: node => (
          <button onClick={() => openWorkItemDetail(node.workItem.id)}>
            {node.workItem.title}
          </button>
        ),
        sortFn: (a, b) => a.workItem.title.localeCompare(b.workItem.title),
      },
      {
        key: 'status',
        header: 'Status',
        sortable: true,
        render: node => <StatusBadge status={node.workItem.status} />,
        sortFn: (a, b) => statusOrder.indexOf(a.workItem.status) - statusOrder.indexOf(b.workItem.status),
      },
      {
        key: 'priority',
        header: 'Priority',
        sortable: true,
        render: node => <PriorityBadge priority={node.workItem.priority} />,
        sortFn: (a, b) => priorityOrder.indexOf(a.workItem.priority) - priorityOrder.indexOf(b.workItem.priority),
      },
      {
        key: 'dependsOn',
        header: 'Depends On',
        sortable: true,
        render: node => {
          const dependencies = getDependencies(node.workItem.id, graphData);
          const isExpanded = expandedRows.has(node.workItem.id);

          return (
            <div>
              <button onClick={() => toggleRow(node.workItem.id)}>
                {dependencies.length} dependencies {isExpanded ? '▼' : '▶'}
              </button>
              {isExpanded && (
                <ul className="mt-2 space-y-1">
                  {dependencies.map(dep => (
                    <li key={dep.id}>{dep.title}</li>
                  ))}
                </ul>
              )}
            </div>
          );
        },
        sortFn: (a, b) => getDependencies(a.workItem.id, graphData).length - getDependencies(b.workItem.id, graphData).length,
      },
      {
        key: 'blockedBy',
        header: 'Blocked By',
        sortable: true,
        render: node => {
          const blockerCount = getIncompleteDependencies(node.workItem.id, graphData).length;
          return (
            <span className={blockerCount > 0 ? 'text-red-600 font-semibold' : ''}>
              {blockerCount > 0 ? `${blockerCount} blockers` : '—'}
            </span>
          );
        },
        sortFn: (a, b) => getIncompleteDependencies(a.workItem.id, graphData).length - getIncompleteDependencies(b.workItem.id, graphData).length,
      },
    ];

    const { sortedData, sortConfig, handleSort } = useSortableTable(
      graphData?.nodes || [],
      columns
    );

    return (
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50 sticky top-0">
            <tr>
              {columns.map(col => (
                <th
                  key={col.key}
                  onClick={() => col.sortable && handleSort(col.key)}
                  className={col.sortable ? 'cursor-pointer' : ''}
                >
                  {col.header}
                  {sortConfig.key === col.key && (
                    <span className="ml-2">
                      {sortConfig.direction === 'asc' ? '↑' : '↓'}
                    </span>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {sortedData.map(node => (
              <tr
                key={node.workItem.id}
                onClick={() => openWorkItemDetail(node.workItem.id)}
                className="hover:bg-gray-50 cursor-pointer"
              >
                {columns.map(col => (
                  <td key={col.key} className="px-4 py-3">
                    {col.render(node)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  // Custom hook for sortable table
  function useSortableTable<T>(
    data: T[],
    columns: TableColumn<T>[]
  ) {
    const [sortConfig, setSortConfig] = useState({ key: '', direction: 'asc' });

    const handleSort = (key: string) => {
      setSortConfig(prev => ({
        key,
        direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc',
      }));
    };

    const sortedData = useMemo(() => {
      if (!sortConfig.key) return data;

      const column = columns.find(col => col.key === sortConfig.key);
      if (!column?.sortFn) return data;

      const sorted = [...data].sort(column.sortFn);
      return sortConfig.direction === 'desc' ? sorted.reverse() : sorted;
    }, [data, sortConfig, columns]);

    return { sortedData, sortConfig, handleSort };
  }

  // Helper functions
  function getDependencies(workItemId: string, graph: DependencyGraph) {
    return graph.edges
      .filter(edge => edge.to === workItemId)
      .map(edge => graph.nodes.find(n => n.workItem.id === edge.from)?.workItem)
      .filter(Boolean);
  }

  function getIncompleteDependencies(workItemId: string, graph: DependencyGraph) {
    return getDependencies(workItemId, graph).filter(
      dep => dep.status !== 'completed'
    );
  }
  ```

- Status sort order: `['draft', 'ready', 'in_progress', 'completed', 'blocked']`
- Priority sort order: `['critical', 'high', 'medium', 'low']`
- Sticky header requires parent container with `overflow-y-auto` and explicit height
- Loading skeleton should match table structure with rows and columns
- Consider adding column visibility toggles for customization
- Add "Export to CSV" button for data export
- Virtualize table rows if 100+ items (react-window)

## References

- Table accessibility: https://www.w3.org/WAI/tutorials/tables/
- Sorting patterns: https://inclusive-components.design/data-tables/
- Backend API: `GET /api/plans/:id/dependency-graph`
