# Planning UI - Execution Plan

## Status: Phases 0-10 Complete ✅

**Last Updated:** 2026-02-11
**Review Status:** Accepted 119 findings (27 critical, 92 major)
**Architectural Decisions:** All 3 critical decisions made (see DECISIONS.md)
**Phase 0:** ✅ **COMPLETE** - All 11 tasks complete (operational foundation established)
**Phase 1:** ✅ **COMPLETE** - All 8 tasks complete (foundation & setup established)
**Phase 2:** ✅ **COMPLETE** - All 4 tasks complete (plans management established)
**Phase 3:** ✅ **COMPLETE** - All 4 tasks complete (epics management established)
**Phase 4:** ✅ **COMPLETE** - All 5 tasks complete (work items management established)
**Phase 5:** ✅ **COMPLETE** - All 4 tasks complete (kanban board established)
**Phase 6:** ✅ **COMPLETE** - All 3 MVP tasks complete (dependency management established)
**Phase 7:** ✅ **COMPLETE** - All 5 tasks complete (sync & import/export established, 185 tests passing)
**Phase 8:** ✅ **COMPLETE** - All 3 tasks complete (dashboard integration established, 169 tests passing)
**Phase 9:** ✅ **COMPLETE** - All 3 tasks complete (search & filtering established, 232 tests passing)
**Phase 10:** ⚠️ **MOSTLY COMPLETE** - 3.5 of 4 tasks complete (polish & mobile established, 134 tests passing, Task 10.1 needs Modal test fixes)

## Overview

This execution plan implements a comprehensive frontend UI for the Planning Bounded Context in the Agent Identity Manager. It provides a full-featured interface for managing execution plans, epics, work items, dependencies, and remote synchronization with GitLab/GitHub.

**Major Revision:** Phase 0 added to address critical operational and architectural foundations identified by expert panel review.

## Architecture

### Technology Stack

- **React 18** - Component library
- **TypeScript** - Type safety
- **Vite** - Build tool and dev server
- **TanStack React Query** - Server state management and caching
- **React Router** - Client-side routing
- **Axios** - HTTP client
- **Tailwind CSS** - Utility-first styling
- **Lucide React** - Icon library
- **React Beautiful DnD** (to be added) - Drag-and-drop for Kanban
- **ReactFlow** (to be added) - Interactive graph visualization

### Key Design Decisions

1. **Deployment:** Web Application (browser-based, ZIP import/export) ✅
2. **Authentication:** JWT with backend auth endpoints ✅
3. **Task Integration:** Disabled button with tooltip (defer full integration to post-MVP) ✅
4. **Component-Based Architecture** - Reusable, composable components following React best practices
5. **Server State Management** - TanStack React Query for caching, optimistic updates, and background refetching
6. **Optimistic UI** - Immediate feedback with rollback on errors (multi-user safe without WebSockets)
7. **Mobile-First Responsive** - Tailwind breakpoints for tablet/mobile support
8. **Modular Routing** - Nested routes with React Router for clean URL structure
9. **Type Safety** - Full TypeScript coverage with strict mode
10. **Custom Hooks** - Encapsulate business logic in reusable hooks
11. **Separation of Concerns** - Clear boundaries between API layer, state management, UI components

See `DECISIONS.md` for detailed rationale and migration paths.

### Feature Set

**Core Views:**
- Plans list with overview cards
- Plan detail with nested epics and work items
- Kanban board with drag-and-drop status transitions
- Dependency graph (flow diagram, tree view, table view)
- Work item detail modal with markdown rendering
- Epic management with ordering and nesting
- Sync management with conflict resolution
- Import/export markdown functionality

**User Workflows:**
1. **Create from scratch** - Build new plans, add epics and work items
2. **Import markdown** - Import existing execution plans, edit in UI
3. **Daily execution** - View unblocked items, start work, track progress
4. **Sync with remote** - Publish/pull to GitLab/GitHub, resolve conflicts

**Dashboard Integration:**
- Plan overview cards with progress indicators
- Unblocked work items widget (quick access)
- Recent activity feed (status changes, completions)

## Phases

| Phase | Name | Tasks | Description | Scope | Status |
|-------|------|-------|-------------|-------|--------|
| **0** | **Operational Foundation** | **11** | **CI/CD, observability, security, testing infrastructure** | **MVP** | **✅ Complete** |
| **1** | **Foundation & Setup** | **8** | **TypeScript types, API client, routing, error boundaries (REVISED)** | **MVP** | **✅ Complete** |
| **2** | **Plans Management** | **4** | **Plans list, detail, create/edit forms, deletion** | **MVP** | **✅ Complete** |
| **3** | **Epics Management** | **4** | **Epic components, forms, reordering, nesting** | **MVP** | **✅ Complete** |
| **4** | **Work Items Management** | **5** | **Work item list, detail, forms, status transitions (REVISED)** | **MVP** | **✅ Complete** |
| **5** | **Kanban Board** | **4** | **Board layout, drag-and-drop, mobile fallbacks (REVISED)** | **Enhancement** | **✅ Complete** |
| **6** | **Dependency Management** | **3** | **Table view, add/remove UI (ReactFlow deferred)** | **Enhancement** | **✅ Complete** |
| **7** | **Sync & Import/Export** | **5** | **Markdown ZIP download/upload, sync UI (REVISED)** | **Enhancement** | **✅ Complete** |
| **8** | **Dashboard Integration** | **3** | **Plan cards, unblocked widget, activity feed** | **Post-MVP** | **✅ Complete** |
| **9** | **Search & Filtering** | **3** | **Search work items, filters, persistence** | **Post-MVP** | **✅ Complete** |
| **10** | **Polish & Mobile** | **4** | **Responsive layout, loading/error states, accessibility** | **Post-MVP** | **⚠️ 90% Complete** |

### MVP Scope (Phases 0-4) ✅ COMPLETE
**Timeline:** 6-8 weeks | **Deliverable:** Core CRUD for plans, epics, work items with operational infrastructure

### Enhancement Scope (Phases 5-7) ✅ COMPLETE
**Timeline:** +3-4 weeks | **Deliverable:** Kanban workflow, dependency tracking, markdown I/O, remote sync

### Post-MVP Scope (Phases 8-10)
**Phase 8:** ✅ **COMPLETE** - Dashboard integration (169 tests passing)
**Phase 9:** ✅ **COMPLETE** - Search & filtering (232 tests passing)
**Phase 10:** ⚠️ **MOSTLY COMPLETE** - Polish & mobile (134 tests passing, 90% complete)
**Timeline:** +2-3 weeks after MVP validation | **Deliverable:** Dashboard widgets, global search, polish

**All 11 phases substantially complete!** Only minor work remaining in Phase 10 Task 10.1.

**Note:** Build these phases only after validating MVP (Phases 0-4) with users. User feedback from MVP deployment will inform the design and priority of these features.

## Files to Create (~80+ files)

### API Layer (`frontend/src/api/`)
- `planning-client.ts` - Axios client for planning endpoints
- `types.ts` - TypeScript interfaces matching backend DTOs
- `hooks/usePlans.ts` - React Query hooks for plans
- `hooks/useEpics.ts` - React Query hooks for epics
- `hooks/useWorkItems.ts` - React Query hooks for work items
- `hooks/useDependencies.ts` - React Query hooks for dependencies
- `hooks/useSync.ts` - React Query hooks for sync operations

### Pages (`frontend/src/pages/planning/`)
- `PlansPage.tsx` - Plans list view
- `PlanDetailPage.tsx` - Single plan detail with tabs
- `KanbanBoardPage.tsx` - Kanban board view
- `DependencyGraphPage.tsx` - Dependency visualization

### Components (`frontend/src/components/planning/`)

**Plans:**
- `PlanCard.tsx` - Plan overview card
- `PlanForm.tsx` - Create/edit plan form
- `PlanList.tsx` - List of plans with filtering

**Epics:**
- `EpicCard.tsx` - Epic display card
- `EpicForm.tsx` - Create/edit epic form
- `EpicList.tsx` - List of epics with drag-to-reorder
- `EpicHierarchy.tsx` - Nested epic tree view

**Work Items:**
- `WorkItemCard.tsx` - Work item card for lists/kanban
- `WorkItemDetail.tsx` - Work item detail modal
- `WorkItemForm.tsx` - Create/edit work item form
- `WorkItemList.tsx` - Filterable work item list
- `WorkItemStatusBadge.tsx` - Status indicator badge
- `WorkItemPriorityBadge.tsx` - Priority indicator badge

**Kanban:**
- `KanbanBoard.tsx` - Main kanban board layout
- `KanbanColumn.tsx` - Status column with work items
- `KanbanCard.tsx` - Draggable work item card
- `KanbanFilters.tsx` - Epic/priority filters

**Dependencies:**
- `DependencyGraph.tsx` - Container with view switcher
- `DependencyFlowDiagram.tsx` - Interactive flow diagram (ReactFlow)
- `DependencyTreeView.tsx` - Hierarchical tree view
- `DependencyTableView.tsx` - Tabular view with blockers
- `DependencyForm.tsx` - Add dependency UI
- `BlockersList.tsx` - Display blocker work items

**Sync:**
- `SyncPanel.tsx` - Sync configuration and actions
- `SyncConflictModal.tsx` - Conflict resolution UI
- `SyncStatus.tsx` - Sync status indicator
- `ImportExportPanel.tsx` - Markdown import/export

**Dashboard Widgets:**
- `PlanOverviewWidget.tsx` - Dashboard plan cards
- `UnblockedItemsWidget.tsx` - Quick access to unblocked items
- `ActivityFeedWidget.tsx` - Recent changes timeline

**Shared:**
- `SearchBar.tsx` - Search input with debounce
- `FilterPanel.tsx` - Multi-select filters
- `EmptyState.tsx` - Empty state placeholder
- `LoadingSpinner.tsx` - Loading indicator
- `ErrorBoundary.tsx` - Error handling wrapper

### Utilities (`frontend/src/utils/planning/`)
- `formatters.ts` - Date/status formatting helpers
- `validators.ts` - Form validation rules
- `constants.ts` - Enums and constants

### Styles (`frontend/src/styles/planning/`)
- Custom Tailwind components for planning UI

### Tests (`frontend/src/__tests__/planning/`)
- Unit tests for components (Vitest + React Testing Library)
- Integration tests for user workflows

## Verification Criteria

1. **TypeScript**: All code strictly typed with no `any` types
2. **Build**: `pnpm build` passes with no errors
3. **Lint**: `pnpm lint` passes (Biome)
4. **Tests**: Component unit tests and integration tests pass
5. **Responsive**: Works on desktop (1920px), tablet (768px), mobile (375px)
6. **Accessibility**: Keyboard navigation and semantic HTML
7. **Performance**: React Query caching, optimistic updates, lazy loading
8. **User Workflows**: All 4 primary workflows functional end-to-end
9. **Multi-User**: Optimistic UI with conflict detection and recovery
10. **Dashboard**: Widgets display correct data and update reactively

## Dependencies to Add

```bash
pnpm add react-beautiful-dnd @hello-pangea/dnd
pnpm add reactflow
pnpm add react-markdown remark-gfm
pnpm add date-fns
pnpm add clsx
pnpm add @tanstack/react-query-devtools --save-dev
```

## Architecture Principles

- **Clean Code**: Self-documenting component names, small focused functions
- **SOLID**: Single Responsibility (one component = one concern)
- **DRY**: Reusable hooks, shared components, utility functions
- **Separation of Concerns**: API → Query Hooks → Components → UI
- **Type Safety**: Leverage TypeScript for compile-time guarantees
- **Progressive Enhancement**: Core functionality first, enhancements later
- **Accessibility First**: Semantic HTML, ARIA labels, keyboard support
