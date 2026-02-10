# Phase 6: Dependency Management

## Status: MVP COMPLETE ✅

## Overview

This phase implements dependency visualization and management. Based on expert review findings (M-16: dependency graph too early, unvalidated), the phase has been restructured to prioritize the table view as the MVP feature, with graph visualizations deferred until user needs are validated.

## Goals

### MVP Goals (Tasks 6.1-6.3)
- Visualize work item dependencies in tabular format
- Enable adding and removing dependency relationships
- Display blockers for each work item
- Highlight blocked vs. unblocked work items
- Provide sortable, data-dense dependency analysis

### Post-MVP Goals (Tasks 6.4-6.5)
- Interactive flow diagram using ReactFlow (after table validation)
- Hierarchical tree view with expand/collapse (after table validation)

## MVP vs Post-MVP Prioritization

**Why Table View First?**
1. Lower implementation complexity (standard HTML table vs. graph layout algorithms)
2. Proven UX pattern familiar to all users
3. Mobile-friendly with horizontal scrolling
4. Enables immediate user feedback without heavy investment
5. Faster time to value

**When to Build Graph Visualizations?**
- After table view is deployed and validated with users
- When user feedback indicates demand for visual representations
- When product owner approves additional complexity investment
- When team has capacity for ReactFlow/tree implementation

## Tasks

### MVP (Core Dependency Features)
1. **01-dependency-table-view.md** - Tabular view with sortable columns (PRIMARY FEATURE) ✅ COMPLETE
2. **02-add-remove-dependencies.md** - UI for creating and deleting dependencies ✅ COMPLETE
3. **03-blockers-display.md** - Show blocking work items with status ✅ COMPLETE

### Post-MVP (Enhanced Visualizations)
4. **04-dependency-graph-flow.md** - Interactive flow diagram using ReactFlow (DEFERRED)
5. **05-dependency-tree-view.md** - Hierarchical tree view with expand/collapse (DEFERRED)

## Dependencies

### MVP Dependencies
- Phase 1: Foundation & Setup
- Phase 4: Work Items Management

### Post-MVP Dependencies
- Library: `reactflow` for interactive graph visualization (Task 6.4)
- Library: `dagre` for graph layout algorithms (Task 6.4)

## Acceptance Criteria

### MVP Acceptance Criteria

**Table View (Primary Feature):**
- [ ] Table columns: Work Item, Status, Priority, Depends On, Blocked By
- [ ] Sortable by any column with visual indicators
- [ ] "Depends On" shows count with expandable inline list
- [ ] "Blocked By" shows incomplete blockers count with red highlighting
- [ ] Click row to view work item details
- [ ] Add dependency button in toolbar
- [ ] Sticky table header on scroll
- [ ] Horizontally scrollable on mobile
- [ ] Empty state when no work items exist
- [ ] Loading skeleton with table structure

**Add/Remove Dependencies:**
- [ ] Add dependency modal with searchable dropdowns
- [ ] Shows dependency direction preview (B → A)
- [ ] Validates no circular dependencies
- [ ] Remove dependency confirmation modal
- [ ] Optimistic UI updates with rollback on error
- [ ] Success/error notifications

**Blockers Display:**
- [x] "Blockers" section in work item detail view
- [x] Shows list of blocking work items with status badges
- [x] Displays "No blockers" when unblocked
- [x] Shows transitive blockers with expandable chain
- [x] Blocker indicator badge on work item cards
- [x] "Show only blocked items" filter

**General:**
- [ ] Empty state when no dependencies exist
- [ ] Loading states during data fetching
- [ ] Mobile responsive layouts
- [ ] No TypeScript errors

### Post-MVP Acceptance Criteria (Deferred)

**Flow Diagram (Task 6.4):**
- [ ] Graph displays work items as nodes with title and status
- [ ] Edges show dependency direction (A depends on B: B → A)
- [ ] Nodes color-coded by status
- [ ] Interactive zoom and pan controls
- [ ] Auto-layout using ReactFlow Dagre algorithm
- [ ] Minimap for large graphs

**Tree View (Task 6.5):**
- [ ] Hierarchical tree shows work items grouped by dependencies
- [ ] Expand/collapse controls for branches
- [ ] Shows transitive dependencies recursively
- [ ] Visual indentation for depth
- [ ] "Expand All" / "Collapse All" buttons

## Verification

### MVP Verification

```bash
# Run dev server
pnpm dev

# Test workflow (MVP - Table View):
# 1. Navigate to /plans/:id/dependencies
# 2. Table view displays with all work items
# 3. Verify columns: Work Item, Status, Priority, Depends On, Blocked By
# 4. Click "Work Item" column header - table sorts alphabetically
# 5. Click "Blocked By" column - blocked items sort to top
# 6. Click "Depends On" count - inline list expands
# 7. Click work item title in list - detail modal opens
# 8. Click "Add Dependency" button
# 9. Select work item A from "From" dropdown
# 10. Select work item B from "To" dropdown
# 11. Preview shows: "A depends on B" with arrow B → A
# 12. Submit - table updates, A shows blocker
# 13. Click row - work item detail opens
# 14. "Blockers" section shows blocking work items
# 15. Complete work item B
# 16. A's blocker indicator disappears
# 17. Sort by "Blocked By" - A moves to unblocked section
```

### Post-MVP Verification (Deferred)

```bash
# Test workflow (Post-MVP - Graph Visualizations):
# After table view is validated with users:
# 1. Navigate to /plans/:id/dependencies
# 2. Switch to "Flow" tab
# 3. ReactFlow graph displays work items as nodes
# 4. Click edge - remove dependency
# 5. Switch to "Tree" tab
# 6. Hierarchical tree displays
# 7. Expand/collapse nodes to explore dependency chains
```

## Notes

### MVP Implementation Notes
- Table view uses standard HTML table with sortable columns
- Sticky header requires parent container with `overflow-y-auto` and explicit height
- Sortable columns use clear visual indicators (↑ ↓)
- Horizontal scrolling on mobile ensures all columns remain accessible
- Loading skeleton matches table structure for consistent UX
- Circular dependencies prevented by backend - show error message if attempted
- Optimistic updates with rollback on error for responsive UX

### Post-MVP Implementation Notes (Deferred)
- ReactFlow provides built-in zoom, pan, and layout algorithms
- Dagre layout algorithm for automatic graph positioning
- Tree view should handle cycles gracefully (shouldn't happen, but failsafe)
- Consider minimap for large graphs (ReactFlow addon)
- Graph performance: paginate or virtualize for plans with 100+ work items
- Add keyboard shortcuts for switching views (1/2/3)

### Estimated Duration

**MVP (Tasks 6.1-6.3):** 4-5 days
- Task 6.1 (Table View): 1.5-2 days
- Task 6.2 (Add/Remove): 1-1.5 days
- Task 6.3 (Blockers): 1.5-2 days

**Post-MVP (Tasks 6.4-6.5):** 5-6 days (deferred)
- Task 6.4 (ReactFlow): 3-3.5 days
- Task 6.5 (Tree View): 2-2.5 days

**Total MVP Duration:** 4-5 days (reduced from 9-11 days by deferring graph visualizations)
