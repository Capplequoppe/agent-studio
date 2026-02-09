# Task 2.1: Plans List Page

## Description

Implement the plans list page that displays all execution plans with overview cards, summary statistics, and navigation to plan details. Support sorting and basic filtering of plans.

## Acceptance Criteria

### Functional Requirements
- [ ] Create `frontend/src/pages/planning/PlansPage.tsx`
- [ ] Display all plans in a responsive grid layout (3 columns on desktop, 2 on tablet, 1 on mobile)
- [ ] Each plan card shows:
  - Plan title (truncated if long, sanitized for XSS)
  - Description (truncated to 2 lines, sanitized)
  - Created and updated timestamps (relative format, localized)
  - Epic count badge
  - Work item count badge
  - Progress bar (completed work items / total)
  - Status indicator (active, completed, or draft based on progress)
- [ ] "Create Plan" button in page header
- [ ] Sort controls (dropdown): "Recently Updated", "Recently Created", "Alphabetical"
- [ ] Loading state with skeleton cards during fetch (from Phase 1.7)
- [ ] Empty state when no plans exist with call-to-action
- [ ] Error state with retry button (uses error boundary from Phase 1.8)
- [ ] Clicking card navigates to `/plans/:id`
- [ ] Hover effects on cards
- [ ] Mobile responsive layout

### Security Requirements (Phase 0.4)
- [ ] Plan titles and descriptions sanitized (prevent XSS)
- [ ] No inline scripts in rendered content
- [ ] API calls use environment variable from Phase 0.2 (VITE_API_BASE_URL)

### Accessibility Requirements (WCAG 2.1 AA)
- [ ] Plan cards are keyboard navigable (Tab, Enter to open)
- [ ] "Create Plan" button has descriptive aria-label
- [ ] Sort dropdown is keyboard accessible
- [ ] Screen reader announces card count ("Showing 5 plans")
- [ ] Focus visible indicators on interactive elements
- [ ] Color contrast ratio ≥ 4.5:1 for text
- [ ] Plan cards use semantic HTML (article, heading levels)

### Testing Requirements (Phase 0.6)
- [ ] Unit tests with React Testing Library:
  - Renders plan cards from mock data
  - Handles empty state
  - Handles loading state with skeletons
  - Handles error state
  - Sort controls update order
  - Navigation on card click
- [ ] Test coverage ≥ 60% for UI components
- [ ] No TypeScript errors (`pnpm typecheck`)
- [ ] No linting errors (`pnpm lint`)

### Observability (Phase 0.3)
- [ ] Error tracking with Sentry for failed API calls
- [ ] Performance monitoring for page load time

## How It Contributes to the Overall Execution Plan

The plans list page is the entry point to the Planning UI. It provides an overview of all execution plans and enables users to navigate to specific plans or create new ones. This is the first major user-facing feature after the foundation.

## How It Applies DDD, Clean Architecture, Clean Code, and SOLID Principles

- **DDD**: PlansPage is a presentation component that displays the Plan aggregate list
- **Clean Architecture**:
  - Page depends on hooks (application layer), not directly on API
  - Business logic (sorting, filtering) in hooks or utility functions
  - UI rendering separated from data fetching
- **Clean Code**:
  - Component broken into smaller sub-components (PlanCard, PlanCardSkeleton)
  - Descriptive variable names (`sortedPlans`, not `data`)
  - Single level of abstraction per function
- **SOLID**:
  - **SRP**: PlansPage renders list, PlanCard renders single card
  - **OCP**: Easy to add new sort options without changing page logic
  - **DIP**: Page depends on usePlans hook interface

## Test Cases

### Unit Tests (Vitest + React Testing Library)
```typescript
// frontend/src/pages/planning/__tests__/PlansPage.test.tsx
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PlansPage } from '../PlansPage';

describe('PlansPage', () => {
  it('renders plan cards from API data', async () => {
    // Mock usePlans hook to return test data
    // Assert cards render with correct titles
  });

  it('shows skeleton loaders during fetch', () => {
    // Mock loading state
    // Assert skeleton cards visible
  });

  it('shows empty state when no plans exist', async () => {
    // Mock empty plans array
    // Assert empty state message and CTA visible
  });

  it('navigates to plan detail on card click', async () => {
    const user = userEvent.setup();
    // Render with mock router
    // Click card
    // Assert navigation to /plans/:id
  });

  it('sorts plans alphabetically', async () => {
    const user = userEvent.setup();
    // Render with multiple plans
    // Click sort dropdown, select "Alphabetical"
    // Assert cards reordered
  });

  it('sanitizes plan titles to prevent XSS', () => {
    // Mock plan with <script> tag in title
    // Assert script not executed, rendered as text
  });
});
```

### Integration Tests
```typescript
// Test full workflow with mocked API
describe('PlansPage Integration', () => {
  it('creates plan and shows in list', async () => {
    // Click "Create Plan"
    // Fill form
    // Submit
    // Assert new card appears
  });
});
```

### Manual Testing Workflow
```bash
# 1. Navigate to /plans
# 2. Verify page title "Execution Plans" displays
# 3. Verify "Create Plan" button visible with aria-label
# 4. Create 3 test plans via API or UI
# 5. Verify 3 plan cards display in grid
# 6. Check each card shows title, description, counts
# 7. Verify progress bar matches completion percentage
# 8. Change sort to "Alphabetical" - cards reorder
# 9. Click plan card with mouse - navigates to plan detail
# 10. Tab to plan card, press Enter - navigates to plan detail
# 11. Delete all plans - empty state displays
# 12. Resize window - verify mobile responsive layout
# 13. Test with screen reader - verify announcements
```

## Additional Notes

### Implementation Details
- Use `usePlans()` hook from Phase 1.3 for data fetching with React Query
- Progress calculation: `(completedCount / totalCount) * 100`
- Status determination:
  - Draft: 0% complete
  - Active: 1-99% complete
  - Completed: 100% complete
- Truncate text with CSS:
  ```css
  .line-clamp-2 {
    overflow: hidden;
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
  }
  ```
- Skeleton cards should match real card dimensions (use Phase 1.7 skeleton components)
- Use React Query's `staleTime` to avoid unnecessary refetches

### Security (Phase 0.4)
- Sanitize plan titles and descriptions before rendering:
  ```typescript
  import DOMPurify from 'dompurify';

  const sanitizedTitle = DOMPurify.sanitize(plan.title, {
    ALLOWED_TAGS: [], // Strip all HTML
  });
  ```
- Or use text content only (no HTML rendering):
  ```typescript
  <h3>{plan.title}</h3> {/* React escapes by default */}
  ```

### Accessibility Best Practices
- Use semantic HTML: `<main>`, `<article>`, `<h1>`, `<h2>`
- Plan card structure:
  ```tsx
  <article
    role="button"
    tabIndex={0}
    aria-label={`Plan: ${plan.title}`}
    onKeyDown={(e) => e.key === 'Enter' && navigate(`/plans/${plan.id}`)}
  >
  ```
- Announce sort changes:
  ```tsx
  <div role="status" aria-live="polite">
    Showing {plans.length} plans, sorted by {sortBy}
  </div>
  ```

### Error Handling (Phase 1.8)
- Wrap page in error boundary from Phase 1.8
- Display user-friendly error messages, not raw API errors
- Log errors to Sentry (Phase 0.3) with context:
  ```typescript
  Sentry.captureException(error, {
    tags: { component: 'PlansPage', action: 'fetch' },
  });
  ```

### Performance
- Consider adding quick actions on hover (Edit, Delete icons)
- Use virtualization for 100+ plans (react-window)
- Lazy load images if plan cards include thumbnails

## References

- Design inspiration: Trello boards list, Notion databases
- Tailwind grid: https://tailwindcss.com/docs/grid-template-columns
