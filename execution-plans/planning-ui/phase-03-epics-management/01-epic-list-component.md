# Task 3.1: Epic List Component

## Description

Implement the epic list component that displays all epics for a plan with status indicators, work item counts, and completion progress. Support basic sorting and filtering by status.

## Acceptance Criteria

### Functional Requirements
- [ ] Create `frontend/src/components/planning/EpicList.tsx`
- [ ] Display epics in vertical list format
- [ ] Each epic card shows:
  - Epic title (sanitized for XSS)
  - Description (truncated to 2 lines, sanitized)
  - Status badge (draft, active, completed, cancelled)
  - Order number
  - Work item count (total and completed)
  - Progress bar with percentage
  - Parent epic indicator (if nested)
- [ ] "Create Epic" button at top
- [ ] Empty state when plan has no epics
- [ ] Status filter dropdown (All, Draft, Active, Completed, Cancelled)
- [ ] Sort by order (ascending, default)
- [ ] Loading skeleton during fetch (from Phase 1.7)
- [ ] Clicking epic card expands details or navigates to epic view
- [ ] Action menu on each card (Edit, Delete)
- [ ] Mobile responsive (stacked layout)

### Security Requirements (Phase 0.4)
- [ ] Epic titles and descriptions sanitized (prevent XSS)
- [ ] No inline scripts in rendered content
- [ ] API calls use environment variable (VITE_API_BASE_URL)

### Accessibility Requirements (WCAG 2.1 AA)
- [ ] Epic cards keyboard navigable (Tab, Enter to open)
- [ ] Status filter dropdown keyboard accessible
- [ ] Screen reader announces epic count and filter state
- [ ] Focus visible indicators on interactive elements
- [ ] Color contrast ratio ≥ 4.5:1 for text and badges
- [ ] Status conveyed by text, not just color (icon + label)
- [ ] Action menu accessible via keyboard (Space/Enter to open)
- [ ] Epic cards use semantic HTML (list items, headings)

### Testing Requirements (Phase 0.6)
- [ ] Unit tests with React Testing Library:
  - Renders epic cards from plan context
  - Handles empty state
  - Handles loading state with skeletons
  - Status filter updates display
  - Sort by order works correctly
  - Progress calculation is accurate
  - Action menu opens/closes
- [ ] Test coverage ≥ 60%
- [ ] No TypeScript errors (`pnpm typecheck`)
- [ ] No linting errors (`pnpm lint`)

### Observability (Phase 0.3)
- [ ] Error tracking for failed epic fetches
- [ ] Performance monitoring for list rendering (100+ epics)

## How It Contributes to the Overall Execution Plan

The epic list is the primary view for organizing work into phases/milestones. It provides an overview of the plan's structure and enables users to navigate to specific epics for detailed work item management.

## How It Applies DDD, Clean Architecture, Clean Code, and SOLID Principles

- **DDD**: EpicList displays Epic entities from Plan aggregate
- **Clean Architecture**:
  - Component fetches epics via plan context (already loaded in parent)
  - Pure presentation component with data passed as props
- **Clean Code**:
  - Extract EpicCard as separate component
  - Single level of abstraction in render
  - Descriptive variable names (`filteredEpics`, not `data`)
- **SOLID**:
  - **SRP**: EpicList renders list, EpicCard renders single epic
  - **OCP**: Easy to add new filters without changing list logic
  - **DIP**: Component depends on Epic interface, not concrete implementation

## Test Cases

```typescript
// Manual testing workflow
// 1. Navigate to /plans/:id (Epics tab default)
// 2. Verify epic list displays
// 3. Check each epic shows status, counts, progress
// 4. Create plan with 5 epics (different statuses)
// 5. Verify progress bars match completion
// 6. Filter by "Active" - only active epics show
// 7. Filter by "All" - all epics show
// 8. Click epic card - details expand or navigate
// 9. Hover epic card - action menu appears
// 10. Click "Edit" - edit modal opens
// 11. Empty plan - verify empty state displays
// 12. Resize window - verify mobile layout
```

## Additional Notes

### Implementation Details
- Epic data comes from plan context (already fetched in PlanDetailPage Phase 2.2)
- Pass epics as prop: `<EpicList epics={plan.epics} planId={plan.id} />`
- Progress calculation:
  ```typescript
  const epicWorkItems = plan.workItems.filter(wi => wi.epicRef === epic.id);
  const completed = epicWorkItems.filter(wi => wi.status === 'completed').length;
  const progress = epicWorkItems.length > 0
    ? (completed / epicWorkItems.length) * 100
    : 0;
  ```
- Status colors (Tailwind):
  - Draft: gray-500
  - Active: blue-500
  - Completed: green-500
  - Cancelled: red-500
- Consider virtual scrolling for 100+ epics (react-window)
- Expandable cards vs. navigation to separate view (decide based on UX testing)

### Security (Phase 0.4)
- Sanitize epic titles and descriptions:
  ```typescript
  import DOMPurify from 'dompurify';
  const sanitizedTitle = DOMPurify.sanitize(epic.title, { ALLOWED_TAGS: [] });
  ```
- Or use text content only (React escapes by default):
  ```tsx
  <h3>{epic.title}</h3> {/* Safe - React escapes */}
  ```

### Accessibility Best Practices
- Use semantic HTML with proper ARIA:
  ```tsx
  <ul role="list" aria-label="Epics">
    <li>
      <article
        role="button"
        tabIndex={0}
        aria-label={`Epic: ${epic.title}, status: ${epic.status}, ${progress}% complete`}
        onKeyDown={(e) => e.key === 'Enter' && handleEpicClick(epic)}
      >
        <h3>{epic.title}</h3>
        <span className="sr-only">Status: </span>
        <span className="badge">{epic.status}</span>
      </article>
    </li>
  </ul>
  ```
- Status badges should have both icon and text:
  ```tsx
  <span className="status-badge">
    <CheckIcon aria-hidden="true" />
    <span>Completed</span>
  </span>
  ```
- Announce filter changes:
  ```tsx
  <div role="status" aria-live="polite">
    Showing {filteredEpics.length} {statusFilter === 'all' ? '' : statusFilter} epics
  </div>
  ```

### Error Handling (Phase 1.8)
- Wrap component in section-level error boundary
- Display user-friendly error messages
- Log errors to Sentry (Phase 0.3):
  ```typescript
  Sentry.captureException(error, {
    tags: { component: 'EpicList', planId },
  });
  ```

### Performance
- Use virtualization for 100+ epics:
  ```typescript
  import { FixedSizeList } from 'react-window';

  <FixedSizeList
    height={600}
    itemCount={epics.length}
    itemSize={120}
    width="100%"
  >
    {({ index, style }) => (
      <div style={style}>
        <EpicCard epic={epics[index]} />
      </div>
    )}
  </FixedSizeList>
  ```

## References

- List patterns: https://tailwindui.com/components/application-ui/lists/stacked-lists
