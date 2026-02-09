# Task 5.1: Kanban Board Layout

## Description

Implement the kanban board layout with status columns, column headers with counts, and responsive horizontal scrolling. Create the foundation for drag-and-drop functionality.

## Acceptance Criteria

- [ ] Create `frontend/src/pages/planning/KanbanBoardPage.tsx`
- [ ] Create `frontend/src/components/planning/KanbanColumn.tsx`
- [ ] Display 7 columns for work item statuses:
  - Draft
  - Ready
  - In Progress
  - Completed
  - Failed
  - Blocked
  - Cancelled
- [ ] Column headers show:
  - Status name
  - Work item count badge
  - Color-coded border/background
- [ ] Columns have fixed width (280px) and equal height
- [ ] Board scrolls horizontally on overflow
- [ ] Empty columns show "No items" placeholder
- [ ] Board height adjusts to viewport (full-height layout)
- [ ] Column styling matches status colors
- [ ] Sticky column headers on vertical scroll
- [ ] Mobile responsive (horizontal scroll, touch-friendly)
- [ ] No TypeScript errors (`pnpm typecheck`)

## How It Contributes to the Overall Execution Plan

The kanban board provides a visual workflow view of work items organized by status. This layout is essential for daily execution workflow and team collaboration.

## How It Applies DDD, Clean Architecture, Clean Code, and SOLID Principles

- **DDD**: Board visualizes WorkItem aggregate status transitions
- **Clean Architecture**:
  - Page is presentation layer
  - Board receives work items from plan context
  - Columns are pure UI components
- **Clean Code**:
  - Extract column as reusable component
  - Descriptive component and prop names
  - Single responsibility per component
- **SOLID**:
  - **SRP**: Page renders board, column renders items for one status
  - **OCP**: Easy to add new columns without changing board
  - **DIP**: Board depends on WorkItem interface

## Test Cases

```typescript
// Manual testing workflow
// 1. Navigate to /plans/:id/kanban
// 2. Verify 7 columns display horizontally
// 3. Verify column headers show status names
// 4. Check column count badges (0 for empty columns)
// 5. Create work items in different statuses
// 6. Verify items appear in correct columns
// 7. Verify count badges update
// 8. Scroll board horizontally - smooth scrolling
// 9. Scroll board vertically - column headers stick
// 10. Resize window to narrow - board still scrolls
// 11. Test on mobile - touch scroll works
// 12. Empty column shows "No items" message
```

## Additional Notes

- Board layout structure:
  ```tsx
  <div className="kanban-board overflow-x-auto h-full">
    <div className="flex gap-4 p-4 min-w-max">
      {STATUSES.map(status => (
        <KanbanColumn
          key={status}
          status={status}
          workItems={workItems.filter(wi => wi.status === status)}
        />
      ))}
    </div>
  </div>
  ```
- Column component:
  ```tsx
  interface KanbanColumnProps {
    status: WorkItemStatus;
    workItems: WorkItem[];
    onCardClick: (workItem: WorkItem) => void;
  }

  export function KanbanColumn({ status, workItems }: KanbanColumnProps) {
    return (
      <div className="kanban-column w-72 flex flex-col">
        <div className="column-header sticky top-0 bg-white border-b">
          <h3>{STATUS_LABELS[status]}</h3>
          <span className="count-badge">{workItems.length}</span>
        </div>
        <div className="column-body flex-1 overflow-y-auto">
          {workItems.length === 0 ? (
            <p className="empty-state">No items</p>
          ) : (
            workItems.map(wi => <KanbanCard key={wi.id} workItem={wi} />)
          )}
        </div>
      </div>
    );
  }
  ```
- Status colors applied via Tailwind classes
- Consider adding column collapse/expand feature
- Board state (scroll position) could persist in localStorage

## References

- Kanban board patterns: https://www.nngroup.com/articles/kanban-boards/
- Horizontal scroll: https://tailwindcss.com/docs/overflow#horizontally
