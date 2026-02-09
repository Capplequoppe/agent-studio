# Task 6.5: Dependency Tree View (Post-MVP Enhancement)

## Status: Deferred to Post-MVP

**Build this only after validating the table view (Task 6.1) meets user needs.**

This task has been deferred based on expert review findings (M-16: dependency graph too early, unvalidated). The tree view provides a hierarchical perspective but adds complexity beyond the MVP scope. The table view will validate user needs first.

## Description

Implement a hierarchical tree view that displays work items organized by their dependency relationships. The tree shows transitive dependencies with expand/collapse controls, making it easy to understand blocker chains.

**Post-MVP Validation Criteria:**
- Table view (Task 6.1) is complete and deployed
- User feedback indicates demand for hierarchical dependency visualization
- Product owner approves investment in tree view features
- Team capacity available for recursive tree implementation

## Acceptance Criteria

- [ ] Create `DependencyTreeView.tsx` component
- [ ] Fetch dependency graph from `GET /api/plans/:id/dependency-graph`
- [ ] Build hierarchical tree structure from graph:
  - Root nodes are unblocked work items (leaf nodes in dependency chain)
  - Child nodes are work items that depend on parent
  - Show transitive dependencies recursively
- [ ] Each tree node displays:
  - Work item title
  - Status badge
  - Blocked indicator if applicable
  - Expand/collapse icon for nodes with children
- [ ] Expand/collapse functionality:
  - Click icon or node to toggle
  - Collapsed nodes show child count badge
  - Expanded nodes show full subtree
- [ ] "Expand All" / "Collapse All" buttons in toolbar
- [ ] Click work item title opens detail modal
- [ ] Tree indentation shows dependency depth
- [ ] Empty state when no dependencies exist
- [ ] Handles cycles gracefully (shouldn't happen, but show warning if detected)
- [ ] Loading state while building tree
- [ ] Mobile responsive (touch-friendly targets, horizontal scroll if needed)
- [ ] No TypeScript errors (`pnpm typecheck`)

## How It Contributes to the Overall Execution Plan

The tree view provides a clear hierarchical perspective on dependencies, making it easy to trace blocker chains from root causes to affected work items. This is valuable for understanding "what's blocking what" and prioritizing work.

## How It Applies DDD, Clean Architecture, Clean Code, and SOLID Principles

- **DDD**: Tree represents transitive dependency relationships (domain concept)
- **Clean Architecture**:
  - Tree building algorithm isolated in utility function
  - Component handles presentation only
  - Data fetching delegated to React Query
- **Clean Code**:
  - Recursive tree building with clear base case
  - Extract tree traversal to `buildDependencyTree` utility
  - Descriptive naming: `expandedNodes`, not `open`
- **SOLID**:
  - **SRP**: Component renders tree, utility builds structure
  - **OCP**: Easy to add node decorations without changing tree logic
  - **LSP**: Tree nodes can be any work item type

## Test Cases

```typescript
// Manual testing workflow
// 1. Navigate to /plans/:id/dependencies
// 2. Click "Tree" tab
// 3. Tree view displays with root nodes at top
// 4. Root nodes are unblocked work items (no blockers)
// 5. Click expand icon on node with dependencies
// 6. Child nodes appear indented below parent
// 7. Child nodes show work items that depend on parent
// 8. Verify status badges display correctly
// 9. Click collapse icon - children hide
// 10. Collapsed node shows badge: "3 dependencies"
// 11. Click "Expand All" button
// 12. All nodes with children expand
// 13. Full dependency tree visible
// 14. Click "Collapse All" button
// 15. All nodes collapse to root level
// 16. Click work item title - detail modal opens
// 17. Test with deep dependency chain (5+ levels)
// 18. Verify indentation clearly shows depth
// 19. Test empty state (no dependencies)
// 20. Message: "No dependencies. Add dependencies to visualize blockers."
// 21. Test on mobile - touch targets are 44x44px minimum
```

## Additional Notes

- Implementation structure:
  ```tsx
  interface TreeNode {
    workItem: WorkItem;
    isBlocked: boolean;
    children: TreeNode[];
    depth: number;
  }

  function buildDependencyTree(graph: DependencyGraph): TreeNode[] {
    // Find root nodes (unblocked work items)
    const unblockedIds = graph.nodes
      .filter(node => !node.isBlocked)
      .map(node => node.workItem.id);

    // Build tree recursively
    const buildNode = (workItemId: string, depth = 0): TreeNode => {
      const node = graph.nodes.find(n => n.workItem.id === workItemId);
      if (!node) throw new Error('Work item not found in graph');

      // Find dependents (work items that depend on this one)
      const dependentIds = graph.edges
        .filter(edge => edge.from === workItemId)
        .map(edge => edge.to);

      return {
        workItem: node.workItem,
        isBlocked: node.isBlocked,
        depth,
        children: dependentIds.map(id => buildNode(id, depth + 1)),
      };
    };

    return unblockedIds.map(id => buildNode(id));
  }

  function DependencyTreeView({ planId }: { planId: string }) {
    const { data: graphData, isLoading } = useQuery({
      queryKey: ['plans', planId, 'dependency-graph'],
      queryFn: () => api.getDependencyGraph(planId),
    });

    const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set());

    const tree = useMemo(
      () => (graphData ? buildDependencyTree(graphData) : []),
      [graphData]
    );

    const toggleNode = (nodeId: string) => {
      setExpandedNodes(prev => {
        const next = new Set(prev);
        if (next.has(nodeId)) {
          next.delete(nodeId);
        } else {
          next.add(nodeId);
        }
        return next;
      });
    };

    const expandAll = () => {
      const allIds = new Set<string>();
      const traverse = (nodes: TreeNode[]) => {
        nodes.forEach(node => {
          if (node.children.length > 0) {
            allIds.add(node.workItem.id);
            traverse(node.children);
          }
        });
      };
      traverse(tree);
      setExpandedNodes(allIds);
    };

    const collapseAll = () => {
      setExpandedNodes(new Set());
    };

    return (
      <div className="space-y-4">
        <div className="flex gap-2">
          <button onClick={expandAll}>Expand All</button>
          <button onClick={collapseAll}>Collapse All</button>
        </div>
        <div className="space-y-2">
          {tree.map(node => (
            <TreeNodeComponent
              key={node.workItem.id}
              node={node}
              isExpanded={expandedNodes.has(node.workItem.id)}
              onToggle={toggleNode}
            />
          ))}
        </div>
      </div>
    );
  }

  function TreeNodeComponent({ node, isExpanded, onToggle }: Props) {
    const hasChildren = node.children.length > 0;

    return (
      <div>
        <div
          className="flex items-center gap-2 p-2 hover:bg-gray-100 rounded"
          style={{ paddingLeft: `${node.depth * 24}px` }}
        >
          {hasChildren && (
            <button onClick={() => onToggle(node.workItem.id)}>
              {isExpanded ? <ChevronDown /> : <ChevronRight />}
            </button>
          )}
          {node.isBlocked && <span className="text-red-600">🚫</span>}
          <button
            className="flex-1 text-left"
            onClick={() => openWorkItemDetail(node.workItem.id)}
          >
            {node.workItem.title}
          </button>
          <StatusBadge status={node.workItem.status} />
          {!isExpanded && hasChildren && (
            <span className="text-xs text-gray-500">
              {node.children.length} dependencies
            </span>
          )}
        </div>
        {isExpanded &&
          node.children.map(child => (
            <TreeNodeComponent
              key={child.workItem.id}
              node={child}
              isExpanded={expandedNodes.has(child.workItem.id)}
              onToggle={onToggle}
            />
          ))}
      </div>
    );
  }
  ```

- Tree building is expensive - memoize with `useMemo`
- Cycle detection for safety (shouldn't happen if backend enforces DAG):
  ```typescript
  function detectCycle(graph: DependencyGraph): boolean {
    const visited = new Set<string>();
    const recStack = new Set<string>();

    const hasCycle = (nodeId: string): boolean => {
      visited.add(nodeId);
      recStack.add(nodeId);

      const neighbors = graph.edges
        .filter(e => e.from === nodeId)
        .map(e => e.to);

      for (const neighbor of neighbors) {
        if (!visited.has(neighbor) && hasCycle(neighbor)) {
          return true;
        } else if (recStack.has(neighbor)) {
          return true;
        }
      }

      recStack.delete(nodeId);
      return false;
    };

    for (const node of graph.nodes) {
      if (!visited.has(node.workItem.id)) {
        if (hasCycle(node.workItem.id)) return true;
      }
    }

    return false;
  }
  ```

- For very large trees (100+ nodes), consider virtualization with `react-window`
- Empty state: Show when `graph.edges.length === 0`
- Persist expanded state in localStorage for better UX

## References

- Tree view patterns: https://www.w3.org/WAI/ARIA/apg/patterns/treeview/
- Backend API: `GET /api/plans/:id/dependency-graph`
- Lucide icons: ChevronRight, ChevronDown for expand/collapse
