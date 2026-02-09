# Task 6.4: Dependency Graph Flow Diagram (Post-MVP Enhancement)

## Status: Deferred to Post-MVP

**Build this only after validating the table view (Task 6.1) meets user needs.**

This task has been deferred based on expert review findings (M-16: dependency graph too early, unvalidated). The ReactFlow graph visualization is a powerful feature but requires significant complexity investment. The MVP will validate user needs with the simpler table view first.

## Description

Implement an interactive flow diagram using ReactFlow to visualize work item dependencies as a directed graph. Nodes represent work items with status indicators, edges show dependency relationships, and users can interact with the graph to view details or modify dependencies.

**Post-MVP Validation Criteria:**
- Table view (Task 6.1) is complete and deployed
- User feedback indicates demand for visual graph representation
- Product owner approves investment in graph visualization
- Team capacity available for ReactFlow integration

## Acceptance Criteria

- [ ] Install `reactflow` library
- [ ] Create `DependencyGraphFlow.tsx` component
- [ [ ] Fetch dependency graph from `GET /api/plans/:id/dependency-graph`
- [ ] Display work items as nodes with:
  - Title (truncated to 30 chars)
  - Status badge (color-coded)
  - Blocked indicator (🚫 icon for blocked items)
- [ ] Display dependencies as edges with arrow direction (A depends on B: B → A)
- [ ] Node colors by status:
  - Draft: gray
  - Ready: blue
  - In Progress: yellow
  - Completed: green
  - Blocked: red
- [ ] Clicking node opens work item detail modal
- [ ] Clicking edge shows "Remove Dependency" tooltip/button
- [ ] "Add Dependency" button in toolbar opens form modal
- [ ] Form modal allows selecting from and to work items (dropdowns)
- [ ] Prevent circular dependencies (show error if detected)
- [ ] Auto-layout using ReactFlow's Dagre layout algorithm
- [ ] Zoom controls (zoom in, zoom out, fit view)
- [ ] Pan controls (drag canvas to move)
- [ ] Minimap for large graphs (100+ nodes)
- [ ] Loading skeleton while fetching graph
- [ ] Empty state when no work items exist
- [ ] Error handling for failed API calls
- [ ] No TypeScript errors (`pnpm typecheck`)

## How It Contributes to the Overall Execution Plan

The dependency graph flow provides visual clarity on work item relationships, making it easy to identify blockers, understand execution order, and spot potential bottlenecks. This is critical for teams managing complex plans with interdependent work.

## How It Applies DDD, Clean Architecture, Clean Code, and SOLID Principles

- **DDD**: Graph represents domain concept of dependency relationships between work items
- **Clean Architecture**:
  - ReactFlow handles presentation (UI framework)
  - API client handles data fetching (infrastructure)
  - Component orchestrates view logic (application)
- **Clean Code**:
  - Extract layout logic to custom hook `useGraphLayout`
  - Clear naming: `transformToGraphNodes`, not `convert`
  - Single responsibility per function
- **SOLID**:
  - **SRP**: Component renders graph, hooks manage data and layout
  - **OCP**: Easy to add new node types without changing graph logic
  - **DIP**: Component depends on graph data interface, not concrete API

## Test Cases

```typescript
// Manual testing workflow
// 1. Navigate to /plans/:id/dependencies
// 2. View defaults to Flow tab
// 3. Graph displays with work items as nodes
// 4. Verify node colors match status:
//    - Draft work items are gray
//    - Completed work items are green
//    - Blocked work items have red border with 🚫 icon
// 5. Verify edges show dependency direction (arrows point to dependents)
// 6. Click node - work item detail modal opens
// 7. Close modal - graph remains visible
// 8. Click edge - "Remove Dependency" button appears
// 9. Click remove button - confirmation modal
// 10. Confirm - dependency removed, graph updates
// 11. Click "Add Dependency" button
// 12. Select "Work Item A" from "From" dropdown
// 13. Select "Work Item B" from "To" dropdown (A depends on B)
// 14. Submit - edge appears, graph updates
// 15. Try to add circular dependency (B depends on A)
// 16. Error message: "Circular dependency detected"
// 17. Zoom in - nodes remain crisp
// 18. Zoom out - entire graph visible
// 19. Click "Fit View" - graph centers and scales to fit
// 20. Pan graph by dragging canvas
// 21. Test with 100+ work items - minimap appears
// 22. Test empty state (no work items) - shows "No work items yet"
```

## Additional Notes

- Implementation structure:
  ```tsx
  import ReactFlow, {
    Node,
    Edge,
    Controls,
    MiniMap,
    Background,
    useNodesState,
    useEdgesState,
  } from 'reactflow';
  import 'reactflow/dist/style.css';
  import dagre from 'dagre';

  function DependencyGraphFlow({ planId }: { planId: string }) {
    const { data: graphData, isLoading } = useQuery({
      queryKey: ['plans', planId, 'dependency-graph'],
      queryFn: () => api.getDependencyGraph(planId),
    });

    const { nodes, edges } = useGraphLayout(graphData);
    const [nodesState, setNodes, onNodesChange] = useNodesState(nodes);
    const [edgesState, setEdges, onEdgesChange] = useEdgesState(edges);

    const handleNodeClick = (event: React.MouseEvent, node: Node) => {
      openWorkItemDetail(node.id);
    };

    const handleEdgeClick = (event: React.MouseEvent, edge: Edge) => {
      openRemoveDependencyModal(edge);
    };

    return (
      <div className="h-full">
        <ReactFlow
          nodes={nodesState}
          edges={edgesState}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onNodeClick={handleNodeClick}
          onEdgeClick={handleEdgeClick}
          fitView
        >
          <Controls />
          <MiniMap />
          <Background />
        </ReactFlow>
      </div>
    );
  }

  // Custom hook for graph layout
  function useGraphLayout(graphData?: DependencyGraph) {
    return useMemo(() => {
      if (!graphData) return { nodes: [], edges: [] };

      const dagreGraph = new dagre.graphlib.Graph();
      dagreGraph.setDefaultEdgeLabel(() => ({}));
      dagreGraph.setGraph({ rankdir: 'TB' }); // Top to bottom

      // Add nodes
      const nodes: Node[] = graphData.nodes.map(node => ({
        id: node.workItem.id,
        type: 'custom',
        position: { x: 0, y: 0 }, // Will be set by layout
        data: {
          label: node.workItem.title,
          status: node.workItem.status,
          isBlocked: node.isBlocked,
        },
      }));

      nodes.forEach(node => {
        dagreGraph.setNode(node.id, { width: 180, height: 80 });
      });

      // Add edges
      const edges: Edge[] = graphData.edges.map(edge => ({
        id: `${edge.from}-${edge.to}`,
        source: edge.from,
        target: edge.to,
        type: 'smoothstep',
        animated: false,
      }));

      edges.forEach(edge => {
        dagreGraph.setEdge(edge.source, edge.target);
      });

      // Compute layout
      dagre.layout(dagreGraph);

      // Apply layout positions
      nodes.forEach(node => {
        const nodeWithPosition = dagreGraph.node(node.id);
        node.position = {
          x: nodeWithPosition.x - 90,
          y: nodeWithPosition.y - 40,
        };
      });

      return { nodes, edges };
    }, [graphData]);
  }
  ```

- Custom node component for styling:
  ```tsx
  const CustomNode = ({ data }: { data: NodeData }) => {
    const statusColors = {
      draft: 'bg-gray-200 border-gray-400',
      ready: 'bg-blue-200 border-blue-400',
      in_progress: 'bg-yellow-200 border-yellow-400',
      completed: 'bg-green-200 border-green-400',
      blocked: 'bg-red-200 border-red-600',
    };

    return (
      <div
        className={`px-4 py-2 rounded-lg border-2 ${statusColors[data.status]}`}
      >
        <div className="flex items-center gap-2">
          {data.isBlocked && <span>🚫</span>}
          <span className="font-semibold text-sm">{data.label}</span>
        </div>
        <StatusBadge status={data.status} />
      </div>
    );
  };
  ```

- ReactFlow requires container with explicit height (`h-full` or `h-screen`)
- Dagre layout algorithm provides good default positioning for directed graphs
- Consider memoizing layout computation for large graphs
- Add loading skeleton matching graph layout
- Prevent re-layout on every render (use `useMemo` with stable dependencies)

## References

- ReactFlow: https://reactflow.dev/
- Dagre layout: https://github.com/dagrejs/dagre
- Backend API: `GET /api/plans/:id/dependency-graph`
- Dependency graph DTO: `src/api/dto/planning.dto.ts`
