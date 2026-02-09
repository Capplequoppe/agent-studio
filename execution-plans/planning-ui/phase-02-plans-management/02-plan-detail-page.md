# Task 2.2: Plan Detail Page

## Description

Implement the plan detail page that displays comprehensive information about a single plan, including tabs for epics, work items, dependencies, and sync settings. This page serves as the hub for all plan-related operations.

## Acceptance Criteria

### Functional Requirements
- [ ] Create `frontend/src/pages/planning/PlanDetailPage.tsx`
- [ ] Fetch plan data using `usePlan(id)` hook from route params (Phase 1.3)
- [ ] Display plan header with:
  - Plan title (editable on click - opens edit modal, sanitized)
  - Plan description (editable, sanitized)
  - Created and updated timestamps (localized)
  - Status badge (active/completed/draft)
  - Action buttons: Edit, Delete, Export, Sync
- [ ] Tab navigation for sub-sections:
  - Epics (default tab)
  - Work Items
  - Kanban Board
  - Dependencies
  - Sync Settings
- [ ] Active tab highlight and URL synchronization (Phase 1.4)
- [ ] Summary statistics bar:
  - Total epics count
  - Total work items count
  - Completed work items count
  - Progress percentage
  - Blocked items count
  - Unblocked items count
- [ ] Loading state with skeleton UI (Phase 1.7)
- [ ] Error state with 404 handling for invalid plan ID (Phase 1.8)
- [ ] Breadcrumbs: "Plans" → "Plan Title"
- [ ] Mobile responsive (hamburger menu for tabs on mobile)

### Security Requirements (Phase 0.4)
- [ ] Plan title and description sanitized before rendering
- [ ] API calls authenticated (if auth enabled in Phase 0.8)
- [ ] No sensitive data in error messages

### Accessibility Requirements (WCAG 2.1 AA)
- [ ] Tab navigation keyboard accessible (Arrow keys, Home, End)
- [ ] Active tab announced by screen reader
- [ ] Breadcrumbs navigable with keyboard
- [ ] Action buttons have descriptive aria-labels
- [ ] Skip link to main content
- [ ] Focus management when tab changes
- [ ] ARIA tablist pattern for tab navigation

### Testing Requirements (Phase 0.6)
- [ ] Unit tests with React Testing Library:
  - Renders plan data correctly
  - Handles loading state with skeletons
  - Handles 404 error for invalid ID
  - Tab navigation updates URL
  - Statistics calculated correctly
  - Breadcrumb navigation works
- [ ] Test coverage ≥ 60%
- [ ] No TypeScript errors (`pnpm typecheck`)
- [ ] No linting errors (`pnpm lint`)

### Observability (Phase 0.3)
- [ ] Page view tracking for analytics
- [ ] Error tracking for failed plan fetches
- [ ] Performance monitoring for tab switches

## How It Contributes to the Overall Execution Plan

The plan detail page is the central workspace for managing a plan. It provides contextual information and navigation to all plan-related features (epics, work items, dependencies, sync). This page anchors the user's workflow.

## How It Applies DDD, Clean Architecture, Clean Code, and SOLID Principles

- **DDD**: Page represents the Plan aggregate root and provides navigation to its entities
- **Clean Architecture**:
  - Page is a thin presentation layer component
  - Business logic delegated to hooks and child components
  - Nested routes via `<Outlet />` for tab content
- **Clean Code**:
  - Page component orchestrates layout, child components handle content
  - Descriptive section names (PlanHeader, PlanStats, PlanTabs)
  - Keep render logic simple, extract complex JSX to sub-components
- **SOLID**:
  - **SRP**: PlanDetailPage renders layout, tabs render content
  - **OCP**: Easy to add new tabs without modifying page structure
  - **DIP**: Page depends on hooks, not API client

## Test Cases

### Unit Tests (Vitest + React Testing Library)
```typescript
// frontend/src/pages/planning/__tests__/PlanDetailPage.test.tsx
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PlanDetailPage } from '../PlanDetailPage';

describe('PlanDetailPage', () => {
  it('renders plan details from API data', async () => {
    // Mock usePlan hook
    // Assert title, description, stats render
  });

  it('shows skeleton UI during loading', () => {
    // Mock loading state
    // Assert skeleton visible
  });

  it('shows 404 error for invalid plan ID', async () => {
    // Mock 404 error
    // Assert error message displayed
  });

  it('navigates between tabs and updates URL', async () => {
    const user = userEvent.setup();
    // Click "Work Items" tab
    // Assert URL changes to /plans/:id/work-items
  });

  it('calculates statistics correctly', () => {
    // Mock plan with epics and work items
    // Assert stats match expected values
  });

  it('sanitizes plan title to prevent XSS', () => {
    // Mock plan with <script> in title
    // Assert script not executed
  });

  it('breadcrumb navigates to plans list', async () => {
    const user = userEvent.setup();
    // Click breadcrumb
    // Assert navigation to /plans
  });
});
```

### Accessibility Tests
```typescript
describe('PlanDetailPage Accessibility', () => {
  it('tab navigation works with keyboard', async () => {
    const user = userEvent.setup();
    // Tab to "Work Items" tab
    // Press Enter
    // Assert tab activated
  });

  it('announces active tab to screen reader', () => {
    // Assert aria-selected="true" on active tab
    // Assert aria-controls points to panel
  });

  it('skip link allows jumping to main content', async () => {
    const user = userEvent.setup();
    // Press Tab (focus skip link)
    // Press Enter
    // Assert focus moves to main content
  });
});
```

### Manual Testing Workflow
```bash
# 1. Navigate to /plans/:id with valid plan ID
# 2. Verify plan title and description display (no <script> tags)
# 3. Verify status badge shows correct status
# 4. Check summary stats (epic count, work item count, progress)
# 5. Click "Epics" tab - Epics content loads
# 6. Click "Work Items" tab - URL updates to /plans/:id/work-items
# 7. Click "Kanban Board" tab - Kanban view loads
# 8. Click "Dependencies" tab - Dependency graph loads
# 9. Press Arrow Right key - next tab activates
# 10. Press Home key - first tab activates
# 11. Press End key - last tab activates
# 12. Click "Edit" button - Edit modal opens
# 13. Click breadcrumb "Plans" - navigates to /plans
# 14. Navigate to /plans/invalid-uuid - 404 error displays
# 15. Resize window - tabs become hamburger menu on mobile
# 16. Test with screen reader - verify tab announcements
```

## Additional Notes

### Implementation Details
- Use `useParams()` to get plan ID from route
- Use `Navigate` from react-router-dom for redirect on 404
- Tab content loaded via nested routes with `<Outlet />` (Phase 1.4)
- Statistics calculated from plan data:
  ```typescript
  const stats = {
    totalEpics: plan.epics.length,
    totalWorkItems: plan.workItems.length,
    completedWorkItems: plan.workItems.filter(wi => wi.status === 'completed').length,
    progress: Math.round((completedWorkItems / totalWorkItems) * 100),
    blockedItems: plan.workItems.filter(wi => wi.status === 'blocked').length,
  };
  ```
- Breadcrumbs should update document title: `${plan.title} - Plans - Agent Manager`
- Action buttons (Edit, Delete, Export) implemented in Phase 2.3 and 7

### Accessibility (WCAG 2.1 AA)
- Implement ARIA tablist pattern:
  ```tsx
  <div role="tablist" aria-label="Plan sections">
    <button
      role="tab"
      aria-selected={activeTab === 'epics'}
      aria-controls="epics-panel"
      id="epics-tab"
    >
      Epics
    </button>
  </div>
  <div
    role="tabpanel"
    id="epics-panel"
    aria-labelledby="epics-tab"
    tabIndex={0}
  >
    {/* Epics content */}
  </div>
  ```
- Keyboard navigation:
  - Arrow Left/Right: Navigate between tabs
  - Home: First tab
  - End: Last tab
  - Tab: Focus into panel content
- Mobile tab navigation: consider bottom tab bar or hamburger menu with `aria-expanded`

### Security (Phase 0.4)
- Sanitize plan title and description:
  ```typescript
  import DOMPurify from 'dompurify';
  const sanitizedTitle = DOMPurify.sanitize(plan.title, { ALLOWED_TAGS: [] });
  ```
- Or rely on React's default escaping (no `dangerouslySetInnerHTML`)

### Error Handling (Phase 1.8)
- Wrap page in route-level error boundary
- Handle 404 gracefully:
  ```tsx
  if (!plan && !isLoading) {
    return <NotFoundError message="Plan not found" />;
  }
  ```
- Log errors to Sentry with plan ID context

### Performance
- Consider sticky header on scroll for better UX
- Lazy load tab content with `React.lazy()` if tabs are heavy
- Cache plan data with React Query (Phase 1.3) to avoid refetches

## References

- Nested routes example: https://reactrouter.com/en/main/start/tutorial#nested-routes
- Sticky header: https://tailwindcss.com/docs/position#sticky
