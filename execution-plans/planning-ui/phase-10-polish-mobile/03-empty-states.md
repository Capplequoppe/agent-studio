# Task 10.3: Empty States

## Status: Deferred to Post-MVP

**This task will be implemented after MVP validation with users.**

After validating core planning functionality (Phases 0-4) with real users, return to this task to implement comprehensive empty states based on validated user needs. Basic empty states are included in MVP phases.

## Description

Implement helpful and visually appealing empty states for all views in the Planning UI. Each empty state includes an icon or illustration, descriptive message, and clear call-to-action to guide users.

## Acceptance Criteria

- [ ] Empty state for plans list:
  - Icon: 📋
  - Message: "No plans yet. Create your first plan!"
  - CTA: "Create Plan" button
- [ ] Empty state for epics list:
  - Icon: 🎯
  - Message: "No epics yet. Add an epic to organize work items."
  - CTA: "Add Epic" button
- [ ] Empty state for work items list:
  - Icon: ✅
  - Message: "No work items yet. Create your first task!"
  - CTA: "Add Work Item" button
- [ ] Empty state for kanban columns:
  - Icon: 📦
  - Message: "No items in this status."
  - CTA: Drag items here or use filters
- [ ] Empty state for dependencies:
  - Icon: 🔗
  - Message: "No dependencies yet. Add dependencies to track blockers."
  - CTA: "Add Dependency" button
- [ ] Empty state for search results:
  - Icon: 🔍
  - Message: "No results found for '{query}'"
  - Suggestion: "Try different keywords"
  - CTA: "Clear Search" button
- [ ] Empty state for filtered results:
  - Icon: 📊
  - Message: "No items match your filters"
  - Active filters summary
  - CTA: "Clear Filters" button
- [ ] Empty state for activity feed:
  - Icon: 📊
  - Message: "No recent activity"
  - Explanation: "Work item changes will appear here."
- [ ] Empty state for unblocked items widget:
  - Icon: ✅
  - Message: "All tasks are blocked or complete!"
  - Encouragement: "Great job staying on top of dependencies."
- [ ] All empty states visually consistent
- [ ] Icons large and colorful (not just gray)
- [ ] Messages friendly and encouraging
- [ ] CTAs direct users to logical next action
- [ ] Mobile responsive layout
- [ ] No TypeScript errors (`pnpm typecheck`)

## How It Contributes to the Overall Execution Plan

Empty states turn potentially confusing blank pages into onboarding opportunities. They guide users toward productive actions and make the UI feel polished and complete.

## How It Applies DDD, Clean Architecture, Clean Code, and SOLID Principles

- **DDD**: Empty states don't alter domain logic
- **Clean Architecture**:
  - Empty states are UI concern (presentation layer)
  - Reusable across views
  - No business logic in empty state components
- **Clean Code**:
  - Consistent empty state structure
  - Reusable `EmptyState` component
  - Clear, actionable messaging
- **SOLID**:
  - **SRP**: Component displays empty state, parent handles action
  - **OCP**: Easy to customize per context without changing base component
  - **DIP**: Components use empty state abstraction

## Test Cases

```typescript
// Manual testing workflow - Plans list
// 1. Delete all plans (or start fresh)
// 2. Navigate to /plans
// 3. Empty state displays:
//    - Large 📋 icon centered
//    - Heading: "No plans yet"
//    - Message: "Create your first plan to get started!"
//    - "Create Plan" button (blue, prominent)
// 4. Click "Create Plan" - navigates to /plans/new
// 5. Create plan - redirects to plan detail
// 6. Navigate back to /plans - list shows 1 plan

// Manual testing workflow - Epics list
// 7. Navigate to /plans/:id (plan with no epics)
// 8. Empty state displays:
//    - Icon: 🎯
//    - Message: "No epics yet. Add an epic to organize work items."
//    - "Add Epic" button
// 9. Click "Add Epic" - modal opens
// 10. Create epic - modal closes, epic appears in list

// Manual testing workflow - Work items list
// 11. Navigate to /plans/:id/work-items (plan with no work items)
// 12. Empty state displays:
//    - Icon: ✅
//    - Message: "No work items yet. Create your first task!"
//    - "Add Work Item" button
// 13. Click button - creation modal opens

// Manual testing workflow - Kanban empty column
// 14. Navigate to /plans/:id/board
// 15. "Blocked" column has no items
// 16. Empty state in column:
//    - Smaller icon: 📦
//    - Text: "No blocked items"
//    - Subtle hint: "Items will appear here when dependencies are incomplete"

// Manual testing workflow - Dependencies
// 17. Navigate to /plans/:id/dependencies
// 18. Plan has no dependencies
// 19. Empty state displays:
//    - Icon: 🔗
//    - Message: "No dependencies yet. Add dependencies to track blockers."
//    - "Add Dependency" button

// Manual testing workflow - Search results
// 20. Press Cmd+K (open search)
// 21. Search for "zzzznonexistent"
// 22. Empty state displays:
//    - Icon: 🔍
//    - Message: "No results found for 'zzzznonexistent'"
//    - Suggestion: "Try different keywords"
//    - "Clear Search" button

// Manual testing workflow - Filtered results
// 23. Navigate to /plans/:id/work-items
// 24. Apply filters: Status=Completed, Priority=Critical
// 25. No items match
// 26. Empty state displays:
//    - Icon: 📊
//    - Message: "No items match your filters"
//    - Filter summary: "Status: Completed, Priority: Critical"
//    - "Clear Filters" button
// 27. Click "Clear Filters" - full list appears

// Manual testing workflow - Activity feed
// 28. Navigate to / (Dashboard with no activity)
// 29. Activity feed widget shows empty state:
//    - Icon: 📊
//    - Message: "No recent activity"
//    - Explanation: "Work item status changes will appear here."

// Visual consistency check
// 30. Visit all empty states
// 31. Verify consistent styling:
//     - Icons same size (text-6xl or 4rem)
//     - Headings same size (text-xl or text-2xl)
//     - Messages same color (text-gray-600)
//     - CTAs same style (px-4 py-2, rounded)
// 32. Verify mobile responsive (icons scale down)
```

## Additional Notes

- Reusable empty state component:
  ```tsx
  interface EmptyStateProps {
    icon: string; // Emoji or icon component
    title: string;
    message: string;
    action?: {
      label: string;
      onClick: () => void;
    };
    secondary?: {
      label: string;
      onClick: () => void;
    };
  }

  function EmptyState({ icon, title, message, action, secondary }: EmptyStateProps) {
    return (
      <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
        <div className="text-6xl mb-4">{icon}</div>
        <h3 className="text-xl font-semibold mb-2">{title}</h3>
        <p className="text-gray-600 mb-6 max-w-md">{message}</p>
        {action && (
          <button
            onClick={action.onClick}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            {action.label}
          </button>
        )}
        {secondary && (
          <button
            onClick={secondary.onClick}
            className="mt-2 text-sm text-gray-600 hover:text-gray-900"
          >
            {secondary.label}
          </button>
        )}
      </div>
    );
  }
  ```

- Usage examples:
  ```tsx
  // Plans list empty state
  <EmptyState
    icon="📋"
    title="No plans yet"
    message="Create your first plan to get started with organizing your work."
    action={{
      label: "Create Plan",
      onClick: () => navigate('/plans/new'),
    }}
  />

  // Search results empty state
  <EmptyState
    icon="🔍"
    title={`No results found for "${query}"`}
    message="Try different keywords or check your spelling."
    action={{
      label: "Clear Search",
      onClick: () => setQuery(''),
    }}
  />

  // Filtered results empty state
  function EmptyFilteredResults({ filters, onClearFilters }: Props) {
    const filterSummary = [
      filters.statuses.length > 0 && `Status: ${filters.statuses.join(', ')}`,
      filters.priorities.length > 0 && `Priority: ${filters.priorities.join(', ')}`,
      filters.epicId && `Epic: ${getEpicName(filters.epicId)}`,
    ]
      .filter(Boolean)
      .join(', ');

    return (
      <EmptyState
        icon="📊"
        title="No items match your filters"
        message={filterSummary}
        action={{
          label: "Clear Filters",
          onClick: onClearFilters,
        }}
      />
    );
  }

  // Kanban column empty state (compact)
  function EmptyKanbanColumn({ status }: Props) {
    return (
      <div className="flex flex-col items-center justify-center py-8 px-4 text-center text-gray-400">
        <div className="text-4xl mb-2">📦</div>
        <p className="text-sm">No {status} items</p>
      </div>
    );
  }
  ```

- Empty state with illustration (if using SVG):
  ```tsx
  function EmptyStateIllustration() {
    return (
      <div className="w-64 h-64 mb-4">
        <svg viewBox="0 0 200 200">
          {/* Custom illustration */}
        </svg>
      </div>
    );
  }
  ```

- Alternative: Use Lucide React icons instead of emojis:
  ```tsx
  import { Clipboard, Target, CheckCircle, Link, Search } from 'lucide-react';

  <EmptyState
    icon={<Clipboard size={64} className="text-gray-400" />}
    title="No plans yet"
    message="Create your first plan to get started."
  />
  ```

- Empty state messaging guidelines:
  - Title: Short, factual (e.g., "No plans yet")
  - Message: Explain why empty and what to do next
  - CTA: Action verb (Create, Add, Import, etc.)
  - Tone: Friendly and encouraging, not technical
  - Avoid negative language ("Nothing here", "You have no...")

- Consider adding empty state animations (Lottie)
- Test empty states during onboarding flow
- Update empty states based on user feedback

## References

- Empty state patterns: https://uxdesign.cc/empty-state-pages-best-practices-a2e48e2c0ea
- Material Design empty states: https://m2.material.io/design/communication/empty-states.html
- Lucide React icons: https://lucide.dev/
