# Frontend Engineer Review: Planning UI

## Executive Summary

This execution plan provides a comprehensive approach to building a Planning UI with React, TypeScript, and TanStack Query. However, I've identified **23 critical and major issues** that would cause implementation problems or result in poor user experience. Key concerns include React Query cache invalidation patterns, missing performance optimizations for large datasets, insufficient error boundary granularity, accessibility gaps, and several architectural decisions that violate React best practices.

## Plan-Level Findings

### Finding P-1: Missing React Query Cache Key Strategy Documentation
- **Severity**: critical
- **Description**: The plan mentions query keys but doesn't define a consistent cache key strategy. Inconsistent cache keys will cause data inconsistencies, stale UI, and difficult-to-debug cache invalidation issues. For example, Phase 1 Task 3 mentions `['plans']` and `['plans', id]` but doesn't address nested relationships like `['plans', id, 'epics']` vs `['epics', epicId]` - which should be used? This ambiguity will lead to cache invalidation bugs.
- **Recommendation**: Add a comprehensive cache key strategy document to Phase 1. Define hierarchical keys: `['plans']` → `['plans', planId]` → `['plans', planId, 'epics']` → `['plans', planId, 'work-items']`. Document when to use `invalidateQueries` vs `setQueryData` for optimistic updates. Specify that mutations should invalidate parent keys: deleting an epic should invalidate `['plans', planId]` to refresh the plan.

### Finding P-2: No Performance Strategy for Large Plans (100+ Work Items)
- **Severity**: critical
- **Description**: The plan mentions virtualization in Phase 10 as an afterthought, but many components (Kanban board, work item lists, dependency graphs) will break with 100+ items. ReactFlow will become sluggish, drag-and-drop will lag, and filtering will be slow without proper optimization. The Kanban board in Phase 5 loads ALL work items into memory with no pagination.
- **Recommendation**: Introduce pagination/virtualization strategy in Phase 1. Update Phase 5 to use `react-window` for Kanban columns immediately, not as Phase 10 polish. Add server-side pagination endpoints in acceptance criteria. Limit ReactFlow dependency graph to 50 nodes by default with zoom-to-detail on demand.

### Finding P-3: Optimistic Updates Missing Rollback UX
- **Severity**: major
- **Description**: Multiple tasks mention "optimistic updates with rollback on error" but don't specify user feedback when rollbacks occur. Silent rollbacks cause confusion - users think their action succeeded but the UI reverts. Phase 2 Task 4 (plan deletion), Phase 5 Task 2 (drag-drop), and Phase 4 status transitions all have this gap.
- **Recommendation**: Add requirement for toast notifications on rollback: "Failed to update status. Changes reverted." Include retry button in error toast. Document rollback UX pattern in Phase 1 as a reusable component.

### Finding P-4: @hello-pangea/dnd Chosen Without Bundle Size Consideration
- **Severity**: major
- **Description**: `@hello-pangea/dnd` is ~150KB minified. The plan includes drag-and-drop in two places (epic reordering in Phase 3, Kanban in Phase 5). Modern approaches using native HTML Drag and Drop API with `react-beautiful-dnd` would be lighter and avoid deprecated libraries.
- **Recommendation**: Evaluate native HTML5 drag-and-drop with `@dnd-kit/core` (30KB) instead. If sticking with `@hello-pangea/dnd`, add it to Phase 1 dependencies and justify the bundle cost. Consider if drag-and-drop is necessary for mobile - the plan disables it on mobile anyway, so the bundle weight only benefits desktop users.

### Finding P-5: No Global Error Boundary Strategy
- **Severity**: major
- **Description**: Phase 10 mentions error boundaries but doesn't specify granularity. A single top-level error boundary will crash the entire app if one component fails. The plan needs boundaries at route level, widget level, and critical component level.
- **Recommendation**: Add Phase 1 Task 6: "Error Boundary Architecture". Implement: (1) Root error boundary for catastrophic failures, (2) Route-level boundaries to isolate page crashes, (3) Widget-level boundaries for Dashboard (Phase 8), (4) Modal boundaries to prevent modal crashes from affecting parent. Define recovery strategies per level.

### Finding P-6: Missing TypeScript Strict Mode Configuration
- **Severity**: major
- **Description**: Phase 1 Task 1 defines TypeScript types but doesn't specify compiler strictness. Without `strict: true`, the types provide false confidence. The existing backend uses `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes` - the frontend should match.
- **Recommendation**: Update Phase 1 Task 1 to require `tsconfig.json` with `strict: true`, `noUncheckedIndexedAccess: true`, `exactOptionalPropertyTypes: true`. This will surface issues early: optional props must be handled explicitly, array access must check for undefined.

### Finding P-7: React Query DevTools Left as Dev Dependency
- **Severity**: minor
- **Description**: Phase 1 lists `@tanstack/react-query-devtools --save-dev` but doesn't specify tree-shaking. If incorrectly imported, DevTools will ship to production, adding 200KB+ to bundle.
- **Recommendation**: Update Phase 1 Task 3 to document conditional import: `const ReactQueryDevtools = process.env.NODE_ENV === 'development' ? require('@tanstack/react-query-devtools').ReactQueryDevtools : null;`. Vite will tree-shake this correctly.

### Finding P-8: Markdown Rendering Security Risk (XSS)
- **Severity**: critical
- **Description**: Phase 4 Task 2 uses `react-markdown` to render user-provided work item bodies. If work item body contains malicious markdown (e.g., `<img src=x onerror=alert(1)>`), it could execute JavaScript. The plan doesn't mention sanitization.
- **Recommendation**: Add to Phase 4 Task 2: Install `rehype-sanitize` plugin for `react-markdown`. Configure: `rehypePlugins={[rehypeSanitize]}` to strip dangerous HTML. Add acceptance criterion: "Markdown rendering sanitizes HTML tags to prevent XSS."

### Finding P-9: Missing Debounce for Filter Changes
- **Severity**: major
- **Description**: Phase 9 Task 2 implements multi-select filters but doesn't debounce API calls. If a user rapidly checks/unchecks status filters, it will fire an API call per click. This creates unnecessary backend load and race conditions.
- **Recommendation**: Add requirement to Phase 9 Task 2: Debounce filter changes by 300ms before applying. Update URL params optimistically but delay API call. Document that filter state updates immediately (UI) but query executes after debounce.

### Finding P-10: Routing Structure Missing 404 Handling
- **Severity**: major
- **Description**: Phase 1 Task 4 mentions "404 handling for invalid routes" but doesn't specify implementation. React Router v6 requires explicit catch-all routes. Without this, invalid URLs like `/plans/unknown` fall through to blank pages.
- **Recommendation**: Add to Phase 1 Task 4: Define catch-all route `<Route path="*" element={<NotFoundPage />} />` at root level. For invalid plan IDs, use `usePlan(id)` query status - if `error.status === 404`, render inline 404 message in `PlanDetailPage`.

### Finding P-11: Dependency Graph Edge Cases Not Addressed
- **Severity**: major
- **Description**: Phase 6 Task 1 (ReactFlow dependency graph) doesn't handle edge cases: (1) disconnected nodes (work items with no dependencies), (2) empty graph (no work items), (3) circular dependency detection (should be prevented by backend but UI needs fallback). The layout algorithm may fail silently.
- **Recommendation**: Add acceptance criteria to Phase 6 Task 1: "Handle disconnected nodes by clustering at bottom of graph", "Show empty state when no work items exist", "Display error banner if circular dependencies detected (fallback for backend bug)". Test with 0, 1, 2, 10, 100 nodes.

### Finding P-12: Mobile Drag-and-Drop Fallback Inadequate
- **Severity**: major
- **Description**: Multiple tasks (Phase 3 Task 3, Phase 5 Task 2) disable drag-and-drop on mobile but only Phase 3 mentions "keyboard navigation alternative (move up/down buttons)". On mobile, users have no way to reorder epics or change work item status via Kanban. This breaks core workflows.
- **Recommendation**: Phase 5 Task 2 must add mobile fallback: "On mobile, show status transition buttons on Kanban cards (Ready → In Progress → Completed)". Phase 3 Task 3 should add "Move Up/Down" buttons on epic cards visible on mobile. Don't just disable features - provide alternatives.

### Finding P-13: Work Item Detail Modal Memory Leak Risk
- **Severity**: major
- **Description**: Phase 4 Task 2 implements work item detail modal with markdown rendering. If user rapidly clicks through many work items, each modal render may allocate memory for markdown AST parsing. React markdown parsers can be expensive (1-5ms per render). With 100 work items, this could cause jank.
- **Recommendation**: Add to Phase 4 Task 2: Memoize markdown rendering with `useMemo(() => <ReactMarkdown>{body}</ReactMarkdown>, [body])`. Add acceptance criterion: "Modal rendering does not cause memory leaks when opening/closing 50+ times." Test with React DevTools Profiler.

### Finding P-14: Search Debounce Creates Stale Results Race Condition
- **Severity**: major
- **Description**: Phase 9 Task 1 debounces search input by 300ms. If user types "plan" then quickly changes to "epic", two queries fire: `?q=plan` (after 300ms) and `?q=epic` (after another 300ms). If "plan" query is slower, it will overwrite "epic" results. This is a classic race condition.
- **Recommendation**: Update Phase 9 Task 1 to use React Query's built-in query cancellation. When a new query starts, React Query cancels the previous request. Add acceptance criterion: "Rapidly typing search query shows only results for final query value, not intermediate values."

### Finding P-15: Sync Conflict Resolution Uses Naive Diff
- **Severity**: major
- **Description**: Phase 7 Task 3 shows side-by-side diff for conflict resolution but the implementation example uses simple `<pre>{localValue}</pre>` rendering. For multi-line text (work item descriptions), this is unreadable. The optional `diffWords` suggestion only works for single-line text.
- **Recommendation**: Update Phase 7 Task 3 to require `diff` library with `diffLines` (not `diffWords`) for multi-line fields. Display line-by-line diff with +/- indicators like GitHub. For single-line fields (title, status), use inline diff. Add acceptance criterion: "Conflicts for multi-line fields show line-by-line diff view."

### Finding P-16: Dashboard Widgets Missing Stale Time Configuration
- **Severity**: minor
- **Description**: Phase 8 adds dashboard widgets that poll backend every render. Without stale time configuration, widgets will refetch on every navigation back to dashboard. This wastes bandwidth and server resources.
- **Recommendation**: Add to Phase 8 Task 1, 2, 3: Configure React Query with `staleTime: 60000` (1 minute) for dashboard widgets. Add `refetchInterval: false` to prevent polling. Only refetch on explicit user action (refresh button) or navigation back to dashboard after 1 minute.

### Finding P-17: Accessibility Audit Deferred to Final Phase
- **Severity**: major
- **Description**: Phase 10 Task 4 bundles all accessibility work at the end. By then, 40+ components are built without accessibility. Retrofitting ARIA labels, keyboard navigation, and focus management is 10x harder than building it in from the start.
- **Recommendation**: Split accessibility requirements across all phases. Phase 1 Task 5 should include accessible base components (Button with aria-label, Modal with focus trap). Each component task should have accessibility acceptance criteria (e.g., Phase 3 Task 1: "Epic list keyboard navigable with arrow keys").

### Finding P-18: Form Validation Strategy Inconsistent
- **Severity**: major
- **Description**: Phase 2 Task 3 shows manual form validation with `validate()` function. Phase 4 Task 3 mentions "react-hook-form (optional)". Mixing validation strategies causes inconsistency - some forms validate on blur, others on submit. Error display will be inconsistent.
- **Recommendation**: Choose ONE form library in Phase 1. If using `react-hook-form`, apply it to ALL forms (plan, epic, work item). If doing manual validation, create reusable `useFormValidation` hook in Phase 1 Task 5. Document validation UX: validate on blur for required fields, on submit for others.

### Finding P-19: Kanban Board Missing Column Limits
- **Severity**: minor
- **Description**: Phase 5 Task 1 defines 7 status columns (Draft, Ready, In Progress, Completed, Failed, Blocked, Cancelled). If a plan has 100 work items all in "In Progress", that column will overflow and break layout. No max height or scroll defined.
- **Recommendation**: Add to Phase 5 Task 1: "Each Kanban column has max-height with scroll when overflow." Set max-height to `calc(100vh - 200px)` to account for header. Add visual indicator when column is scrolled (fade at top/bottom). Limit columns to 50 cards by default with "Load More" button.

### Finding P-20: Import/Export Paths Not Validated Against Path Traversal
- **Severity**: critical
- **Description**: Phase 7 Task 4 and 5 allow users to input filesystem paths for markdown export/import. The plan mentions "validate path (no `..`)" but doesn't specify backend enforcement. A malicious user could export to `../../../etc/passwd` or import from sensitive directories.
- **Recommendation**: Export/import MUST be backend operations (not frontend). Add to Phase 7 Task 4, 5: "Export/import endpoints validate paths server-side. Reject paths with `..`, paths outside project root, and paths in sensitive directories (.env, node_modules, .git)." Match backend's `MarkdownPlanStorage` validation.

### Finding P-21: No Loading Skeleton for ReactFlow Graph
- **Severity**: minor
- **Description**: Phase 6 Task 1 mentions "loading skeleton while fetching graph" but doesn't specify what it looks like. ReactFlow has complex DOM structure - a generic spinner will cause layout shift when graph loads.
- **Recommendation**: Add acceptance criterion to Phase 6 Task 1: "Loading skeleton shows placeholder nodes in grid pattern matching final graph layout." Use 6-8 gray boxes arranged in 2 rows while loading. This prevents layout shift and gives users visual feedback.

### Finding P-22: Bundle Size Target Unrealistic for Feature Set
- **Severity**: minor
- **Description**: Phase 10 sets bundle size target of 500KB gzipped. With the planned dependencies (React 18, React Router, TanStack Query, ReactFlow, @hello-pangea/dnd, react-markdown, date-fns, axios), the minimum bundle is ~400KB. Adding application code, Tailwind CSS, and Lucide icons will easily exceed 500KB.
- **Recommendation**: Revise Phase 10 bundle target to 700KB gzipped (realistic for this feature set) OR eliminate heavy dependencies: replace ReactFlow with simpler Canvas-based graph, replace @hello-pangea/dnd with CSS-only reordering, replace date-fns with native Intl.DateTimeFormat. Run preliminary bundle analysis after Phase 1 to establish baseline.

### Finding P-23: Vite Configuration Not Specified
- **Severity**: major
- **Description**: The plan assumes Vite is already configured but doesn't verify build settings. Missing configuration will cause issues: CORS proxy for backend API, code splitting strategy, environment variable handling, and build optimization.
- **Recommendation**: Add Phase 1 Task 6: "Vite Configuration". Set `server.proxy` to forward `/api` to `http://localhost:3005`. Configure `build.rollupOptions.output.manualChunks` for vendor splitting (React, ReactFlow, etc.). Define env variables (`VITE_API_BASE_URL`). Set `build.target: 'esnext'` for modern browsers.

## Phase-by-Phase Review

### Phase 1: Foundation & Setup

#### Task 01-typescript-types.md: TypeScript Types and Interfaces
- **Status**: findings
- **Findings**:
  1. Missing `readonly` modifiers on arrays in interfaces. Plan mentions "Use readonly for arrays that shouldn't be mutated" but doesn't enforce it in acceptance criteria. Add: "Arrays in types must use `readonly WorkItem[]` to prevent accidental mutation."
  2. No discriminated unions for variant types. If `WorkItem` can have different metadata shapes based on template, it should use discriminated union: `{ template: 'generic', metadata: undefined } | { template: 'execution-plan', metadata: ExecutionPlanMetadata }`.
  3. Test cases only check compilation, not runtime validation. Add: "Type guards validate API responses match interfaces (e.g., `isWorkItem(data)` checks required fields)."

#### Task 02-api-client.md: API Client for Planning Endpoints
- **Status**: findings
- **Findings**:
  1. Date transformation uses response interceptor on ALL responses. This is inefficient - only planning API returns date strings. Add: "Date transformation only applies to `/api/plans/*` endpoints, not global interceptor."
  2. Error handling doesn't distinguish between network errors (offline) and API errors (400, 500). Add: "Error responses include type: 'network' | 'api' | 'timeout' for different retry strategies."
  3. No request cancellation strategy. If user navigates away from page, in-flight requests should cancel. Add: "Use axios CancelToken to abort requests when component unmounts."

#### Task 03-react-query-hooks.md: React Query Hooks
- **Status**: findings
- **Findings**:
  1. Optimistic update example shows manual `queryClient.setQueryData` but doesn't handle array updates correctly. If updating work item in array, must map over array: `old?.map(item => item.id === variables.id ? variables : item)`.
  2. `staleTime` values hard-coded in task notes. Should be configured in `queryClient` defaults, not per-hook. Move to Phase 1 Task 6 (config).
  3. No guidance on when to use `useQuery` vs `useSuspenseQuery`. For critical data (plan detail), suspense improves UX. Add: "Use `useSuspenseQuery` for plan detail page to eliminate loading spinner."

#### Task 04-routing-structure.md: Routing Structure
- **Status**: findings
- **Findings**:
  1. Nested route example uses `<Navigate to="epics" replace />` as index route. This causes double-render on first navigation. Better: make `/plans/:id` redirect to `/plans/:id/epics` at route definition level, not with Navigate component.
  2. No route prefetching. When user hovers over plan card, prefetch plan detail query. Add: "Use `queryClient.prefetchQuery` on plan card hover to preload data."
  3. Lazy loading with React.lazy mentioned in notes but not in acceptance criteria. Add: "All route components loaded with React.lazy and Suspense."

#### Task 05-base-components.md: Base Layout Components and Utilities
- **Status**: findings
- **Findings**:
  1. Modal component uses React Portal but doesn't specify portal target. Should render to `document.body`, not a random div. Add: "Modal renders to `document.body` via `createPortal(children, document.body)`."
  2. Button component variants defined but no loading state. Add: "Button accepts `isLoading` prop, displays spinner and disables when true."
  3. Form validation functions return error messages as strings. Better to return structured errors: `{ field: 'title', message: '...', code: 'REQUIRED' }` for i18n support.

### Phase 2: Plans Management

#### Task 01-plans-list-page.md: Plans List Page
- **Status**: findings
- **Findings**:
  1. Progress calculation `(completedCount / totalCount) * 100` fails when totalCount is 0. Add: "Progress shows 0% when no work items exist, not NaN."
  2. Skeleton cards mentioned but count not specified. Should match expected plan count (3-6 skeletons) not infinite scroll. Add: "Show 6 skeleton cards during initial load."
  3. Sort controls use dropdown but don't persist selection. Add: "Sort preference saved to localStorage and restored on page load."

#### Task 02-plan-detail-page.md: Plan Detail Page
- **Status**: findings
- **Findings**:
  1. Plan header with "editable on click" is bad UX - unclear it's editable. Add: Edit icon button next to title, not inline editing.
  2. Summary statistics calculate blocked items from work item status, but "blocked" is computed from dependencies, not a status. Fix: "Blocked items count queries dependency graph API, not status field."
  3. Breadcrumbs hard-coded. Should use routing context to generate automatically. Add: "Breadcrumbs generate from route hierarchy, not manual array."

#### Task 03-plan-form.md: Plan Form (Create/Edit)
- **Status**: findings
- **Findings**:
  1. Form pre-fills for edit mode but doesn't handle server updates during edit (race condition). If user opens edit form, another user updates the plan, first user's save will overwrite. Add: "Edit form uses optimistic concurrency (version/updatedAt check)."
  2. Character count shown but not enforced. Add: "Input fields use `maxLength` attribute to prevent exceeding limit."
  3. "Dirty form detection" mentioned in notes but not in acceptance criteria. Add: "Browser warns 'Unsaved changes' when navigating away from dirty form."

#### Task 04-plan-deletion.md: Plan Deletion
- **Status**: findings
- **Findings**:
  1. Cascading deletion warning shows epic/work item count but not dependencies. If plan has 100+ dependencies, warn: "This will also delete X dependencies."
  2. Optimistic removal example has bug: if multiple mutations happen before onError, context might be stale. Use mutation ID to track context. Add: "Optimistic updates use unique mutation ID for rollback context."
  3. Soft delete mentioned in notes but not implemented. If this is future work, mark it clearly. If immediate, add acceptance criteria.

### Phase 3: Epics Management

#### Task 01-epic-list-component.md: Epic List Component
- **Status**: pass
- **Findings**: None. Task is well-specified with clear acceptance criteria.

#### Task 02-epic-form.md: Epic Form
- **Status**: findings
- **Findings**:
  1. Parent epic dropdown doesn't prevent circular references (epic as its own parent). Add: "Parent epic dropdown excludes current epic and its descendants."
  2. Order field mentioned but not in form. How do users set order? Add: "Order field auto-calculated based on current position, user can override."

#### Task 03-epic-reordering.md: Epic Reordering with Drag-and-Drop
- **Status**: findings
- **Findings**:
  1. Order recalculation sends multiple API calls (one per epic). This is inefficient. Add: "Reordering sends single bulk update with all new orders: `PUT /api/plans/:id/epics/order` with `{ orders: [{ id, order }] }`."
  2. Nested epic drag constraint "prevent dragging outside parent scope" not specified. What happens if user tries? Show error toast? Disable drop zone? Add: "Nested epics cannot be dragged to top level - drop zone shows 'invalid' cursor."

#### Task 04-nested-epics.md: Nested Epics
- **Status**: findings
- **Findings**:
  1. Nesting depth limit "2-3 levels" is vague. Choose one. Add: "Maximum nesting depth: 3 levels (epic → sub-epic → sub-sub-epic)."
  2. Expand/collapse state not persisted. If user collapses parent epic, navigates away, returns, it's expanded again. Add: "Expand/collapse state persists to localStorage per plan."

### Phase 4: Work Items Management

#### Task 01-work-item-list.md: Work Item List
- **Status**: findings
- **Findings**:
  1. Filter by epic uses dropdown but doesn't support multi-select. User may want to see multiple epics. Add: "Epic filter supports multi-select to filter by multiple epics."
  2. No infinite scroll or pagination. Plan assumes all work items fit in memory. Add: "Work item list uses virtualization (react-window) when 50+ items."

#### Task 02-work-item-detail.md: Work Item Detail Modal
- **Status**: findings (see Finding P-8, P-13 above)
- **Findings**:
  1. Markdown body renders with `react-markdown` but no mention of GFM tables. If work items use tables, they won't render. Add: "Markdown rendering supports GFM tables, task lists, and strikethrough."
  2. "Start" button disabled but tooltip not specified. Add: "Disabled 'Start' button shows tooltip: 'Task integration coming soon. Use API to start work items.'"

#### Task 03-work-item-form.md: Work Item Form
- **Status**: findings
- **Findings**:
  1. Body field "supports markdown input with preview" but preview tab switching not specified. Add: "Markdown input has two tabs: Write (textarea) and Preview (rendered markdown)."
  2. Acceptance criteria field allows array but UI not specified. Add: "Acceptance criteria input allows adding multiple items with + button, removing with - button."

#### Task 04-status-transitions.md: Status Transitions
- **Status**: findings
- **Findings**:
  1. Status validation "should validate current status before allowing action" but errors not handled. If validation fails (stale status), what happens? Add: "Status transition shows error toast if work item status changed since page load. Prompts user to refresh."
  2. Transitions defined but state machine not enforced. Can user go from "completed" to "ready"? Add: "Status transitions only allow forward progression: draft → ready → in_progress → completed/failed/cancelled. Backward transitions disabled."

#### Task 05-priority-badges.md: Priority Badges
- **Status**: pass
- **Findings**: None. Simple component with clear requirements.

### Phase 5: Kanban Board

#### Task 01-kanban-layout.md: Kanban Layout
- **Status**: findings (see Finding P-19 above)
- **Findings**:
  1. 7 columns is too many for mobile. Add: "On mobile (<768px), Kanban shows 3 columns at a time with horizontal scroll pagination (← Prev | Next →)."
  2. Board displays "work items in that status" but doesn't filter by epic initially. Add: "Kanban board defaults to showing all epics, filter dropdown at top."

#### Task 02-drag-drop-functionality.md: Drag-and-Drop Functionality
- **Status**: findings (see Finding P-12 above)
- **Findings**:
  1. "In Progress" drop disabled with tooltip but implementation detail missing. Add: "Droppable for 'In Progress' column has `isDropDisabled={true}` prop."
  2. Rollback on error uses `invalidateQueries` which refetches all cards. Better to use optimistic update with snapshot. Add: "Rollback reverts only the dragged card, not entire board."

#### Task 03-kanban-card.md: Kanban Card
- **Status**: findings
- **Findings**:
  1. Card shows "title, priority badge, epic tag" but no status badge. Status is implicit from column but should still be shown for clarity. Add: "Card includes small status badge for redundancy (color-coded)."
  2. Blocked items have "blocked indicator icon" but no explanation what it is. Add: "Blocked items show 🚫 icon with tooltip listing blockers."

#### Task 04-epic-filtering.md: Epic Filtering
- **Status**: findings
- **Findings**:
  1. Epic filter "dropdown shows all epics + 'All Epics'" but doesn't specify behavior when epic deleted. If user filters by Epic A then Epic A is deleted, what happens? Add: "If filtered epic deleted, reset filter to 'All Epics'."
  2. Filter state not in URL. Add: "Epic filter ID stored in URL query param: `?epic=123`. Shareable links preserve filter."

### Phase 6: Dependency Management

#### Task 01-dependency-graph-flow.md: Dependency Graph Flow Diagram
- **Status**: findings (see Finding P-11 above)
- **Findings**:
  1. ReactFlow `fitView` called on every render. This resets zoom on any state change. Add: "`fitView` only called on initial load, not on updates."
  2. Minimap shows "for large graphs (100+ nodes)" but 100 nodes will crash Dagre layout. Add: "Graph limited to 50 nodes. If more, show message: 'Graph too large. Apply filters to reduce nodes.'"

#### Task 02-dependency-tree-view.md: Dependency Tree View
- **Status**: findings
- **Findings**:
  1. "Hierarchical tree shows work items grouped by blockers" - unclear structure. Is this root → blockers → leaf nodes? Add diagram showing tree structure.
  2. Expand/collapse state not managed. Add: "Tree nodes start collapsed, expand on click. State persists during session (not across page loads)."

#### Task 03-dependency-table-view.md: Dependency Table View
- **Status**: findings
- **Findings**:
  1. Table sortable but no default sort specified. Add: "Table sorts by 'Blocked By' count descending by default (most blocked first)."
  2. "Expandable list" for dependencies not specified. Inline expansion? Modal? Add: "Clicking 'Depends On' count expands inline row showing list of dependency titles."

#### Task 04-add-remove-dependencies.md: Add/Remove Dependencies
- **Status**: findings
- **Findings**:
  1. "Add Dependency" form has two dropdowns (from/to) but doesn't prevent duplicate dependencies. Add: "Form validates dependency doesn't already exist before submitting."
  2. Remove dependency requires "confirm delete" but acceptance criteria doesn't specify. Add: "Clicking edge shows 'Remove Dependency' button. Clicking button shows confirmation: 'Remove dependency?' with Cancel/Confirm."

#### Task 05-blockers-display.md: Blockers Display
- **Status**: findings
- **Findings**:
  1. "Show blocking work items with status" but doesn't specify sorting. Are blockers sorted by priority? Add: "Blockers sorted by priority (critical > high > medium > low), then by status (in_progress > ready > draft)."
  2. Transitive blockers mentioned but UI not specified. If A blocks B blocks C, does C show A as transitive blocker? Add: "Blocker list shows direct blockers only. Tooltip shows 'X transitive blockers' with expand option."

### Phase 7: Sync & Import/Export

#### Task 01-sync-configuration.md: Sync Configuration
- **Status**: findings
- **Findings**:
  1. "Test Connection" button validates credentials but doesn't specify what happens on failure. Add: "Test Connection shows error message if invalid token or unreachable project. Displays specific error from backend."
  2. Settings "persist per plan (stored in Plan entity remoteRef)" but form isn't disabled during save. Add: "Form disabled during save operation. Success toast shows 'Sync settings saved'."

#### Task 02-publish-pull-ui.md: Publish/Pull UI
- **Status**: findings
- **Findings**:
  1. Progress indicator shows "publishing status" but no details. Is it per-entity? Add: "Progress shows current step: 'Publishing epics... (3/10)' then 'Publishing work items... (15/50)'."
  2. "Success notification with remote URL" but URL not clickable. Add: "Success notification includes clickable link to remote project/milestone."

#### Task 03-conflict-resolution.md: Conflict Resolution UI
- **Status**: findings (see Finding P-15 above)
- **Findings**:
  1. Conflict modal "lists all conflicting entities" but no pagination. If 50 conflicts, modal is unusable. Add: "Conflict modal paginates: show 10 conflicts per page with Next/Prev buttons."
  2. "Closing modal without resolving leaves conflicts unresolved" but how does user know conflicts exist? Add: "Plan card shows 'X conflicts' badge. Clicking opens conflict modal."

#### Task 04-markdown-export.md: Markdown Export
- **Status**: findings (see Finding P-20 above)
- **Findings**:
  1. Export "downloads or writes to filesystem" - which one? Downloads work in browser, filesystem write requires backend. Add: "Export triggers browser download of .zip file containing markdown directory structure."
  2. Path defaults to `execution-plans/[plan-name]` but plan name may have invalid characters. Add: "Plan name sanitized for filename: spaces→hyphens, special chars removed."

#### Task 05-markdown-import.md: Markdown Import
- **Status**: findings (see Finding P-20 above)
- **Findings**:
  1. Import "browse or type path" - browse requires file picker API. Add: "Import uses file picker dialog (directory mode) to select markdown directory."
  2. "Preview shows plan title, epic count, work item count" but doesn't validate structure. Add: "Preview shows validation errors if structure invalid (missing README, invalid work items). Import button disabled until valid."

### Phase 8: Dashboard Integration

#### Task 01-plan-overview-cards.md: Plan Overview Cards
- **Status**: findings (see Finding P-16 above)
- **Findings**:
  1. "Dashboard displays top 5 active plans" but "active" not defined. Is it by last updated? Most work items? Add: "Active plans = plans with in_progress work items, sorted by most recent update."
  2. Cards show "progress bar" but no percentage label. Add: "Progress bar includes percentage text: '45% complete (15/33 work items)'."

#### Task 02-unblocked-items-widget.md: Unblocked Items Widget
- **Status**: findings
- **Findings**:
  1. Widget lists "up to 10 unblocked work items" but doesn't specify sort order. Add: "Unblocked items sorted by priority descending, then by created date ascending (oldest first)."
  2. "View All" link navigates to "filtered view (unblocked items)" but this view doesn't exist in earlier phases. Add to Phase 4: unblocked filter in work item list.

#### Task 03-activity-feed.md: Activity Feed
- **Status**: findings
- **Findings**:
  1. "Timeline shows last 20 status changes" but no real-time updates. Add: "Activity feed polls backend every 30 seconds for updates (refetchInterval: 30000)."
  2. "Entries grouped by date (Today, Yesterday, This Week)" but no indication of actual dates. Add: "Each group shows date header: 'Today (Feb 9)', 'Yesterday (Feb 8)', 'Feb 5-7'."

### Phase 9: Search & Filtering

#### Task 01-global-search.md: Global Search
- **Status**: findings (see Finding P-14 above)
- **Findings**:
  1. Recent searches "saved in localStorage (last 5)" but no expiration. Add: "Recent searches expire after 30 days. Clear on logout."
  2. Search requires "minimum 2 characters" (enabled condition) but acceptance criteria doesn't specify. Add: "Search disabled and shows 'Type at least 2 characters' when query < 2 chars."

#### Task 02-work-item-filters.md: Work Item Filters
- **Status**: findings (see Finding P-9 above)
- **Findings**:
  1. "Apply Filters" button requires click but modern UX applies immediately. Remove button, apply on change. Add: "Filters apply automatically on change (debounced 300ms)."
  2. "Active filter count badge on filter button" but doesn't distinguish between filter types. Add: "Badge shows total count: '3 filters active'. Tooltip shows breakdown: 'Status: 2, Priority: 1'."

#### Task 03-filter-persistence.md: Filter Persistence
- **Status**: findings
- **Findings**:
  1. Filters "encoded in URL query params" but doesn't specify encoding for multi-select. Use comma-separated or multiple params? Add: "Multi-select filters comma-separated: `?status=ready,in_progress&priority=high`."
  2. "Browser back/forward buttons work correctly" assumes URL updates on every filter change. This pollutes history. Add: "Filters update URL with `replaceState` (not `pushState`) to avoid history pollution."

### Phase 10: Polish & Mobile

#### Task 01-mobile-responsive.md: Mobile Responsive
- **Status**: findings
- **Findings**:
  1. Touch target size "min 44x44px" conflicts with Kanban card design which may be compact. Add: "Kanban cards on mobile have min-height 60px for touch-friendly drag."
  2. "Swipe gestures for mobile navigation" mentioned but not specified. Which gestures? Add: "Swipe left/right on Kanban board changes epic filter (carousel pattern)."

#### Task 02-loading-error-states.md: Loading & Error States
- **Status**: findings
- **Findings**:
  1. "Error boundaries catch component errors" but no error reporting. Add: "Error boundaries log errors to console (dev) and Sentry (production) with component stack."
  2. "Optimistic UI for mutations with instant feedback" contradicts "loading overlays". Clarify: optimistic updates show instant change, loading overlays only for initial data fetch.

#### Task 03-empty-states.md: Empty States
- **Status**: findings
- **Findings**:
  1. Empty states have "primary action button" but button labels not specified. Add examples: "Create your first plan", "Add an epic", "Import from markdown".
  2. Empty search results say "Try different keywords" but no suggestions. Add: "Show recent searches or popular searches as suggestions."

#### Task 04-accessibility-ux.md: Accessibility, UX Polish, and Performance
- **Status**: findings (see Finding P-17 above)
- **Findings**:
  1. Lighthouse score targets (>90) are strict. Many sites with good accessibility score 80-85. Add: "Lighthouse accessibility score >85 (stretch goal: 90)."
  2. Bundle size measured "gzipped" but modern CDNs use Brotli. Add: "Bundle size measured gzipped AND Brotli-compressed. Targets: 500KB gzip, 450KB Brotli."
  3. Code splitting "for routes (React.lazy)" but doesn't split vendor bundles. Add: "Vendor splitting: React bundle, ReactFlow bundle, Markdown bundle as separate chunks."

## Summary Statistics

- **Tasks reviewed**: 42 tasks across 10 phases
- **Findings by severity**:
  - Critical: 4 (P-1 cache keys, P-2 performance, P-8 XSS, P-20 path traversal)
  - Major: 15 (P-3 rollback UX, P-4 bundle size, P-5 error boundaries, P-6 TypeScript, P-9 debounce, P-10 404s, P-11 graph edge cases, P-12 mobile fallbacks, P-13 memory leaks, P-14 search races, P-15 diff, P-17 accessibility, P-18 validation, P-23 Vite config)
  - Minor: 4 (P-7 devtools, P-16 stale time, P-19 column limits, P-21 skeleton, P-22 bundle target)
  - Suggestions: 0 (all issues require action)

## Recommendations Summary

1. **Immediate Actions Before Phase 1**:
   - Define React Query cache key strategy (P-1)
   - Add Vite configuration task (P-23)
   - Set TypeScript strict mode (P-6)
   - Choose form validation library (P-18)

2. **Architectural Changes**:
   - Add error boundary hierarchy to Phase 1 (P-5)
   - Introduce pagination/virtualization earlier (P-2)
   - Split accessibility requirements across all phases (P-17)

3. **Security Fixes**:
   - Add markdown sanitization (P-8)
   - Add path traversal validation (P-20)

4. **UX Improvements**:
   - Define rollback UX pattern (P-3)
   - Add mobile drag alternatives (P-12)
   - Improve conflict resolution diff (P-15)

5. **Performance Optimizations**:
   - Add debouncing for filters and search (P-9, P-14)
   - Limit dependency graph size (P-2, P-11)
   - Configure React Query stale times (P-16)

This execution plan is comprehensive but requires significant refinement before implementation. The core architecture is sound, but the devil is in the details - cache invalidation, error handling, performance optimization, and accessibility need more specification. I recommend addressing all Critical and Major findings before starting Phase 1.
