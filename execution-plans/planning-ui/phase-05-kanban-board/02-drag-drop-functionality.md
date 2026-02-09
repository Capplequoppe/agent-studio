# Task 5.2: Drag-and-Drop Functionality

## Description

Implement drag-and-drop functionality for moving work items between kanban columns to change their status. Use @hello-pangea/dnd for accessibility and smooth animations.

## Acceptance Criteria

- [ ] Install `@hello-pangea/dnd` library
- [ ] Wrap board with DragDropContext
- [ ] Make each column a Droppable area
- [ ] Make each work item card Draggable
- [ ] Visual feedback during drag:
  - Card lifts with shadow
  - Placeholder shows drop position
  - Columns highlight when dragging over
- [ ] Dropping card in new column updates status
- [ ] Optimistic UI update (immediate visual change)
- [ ] Backend API call to persist status change
- [ ] Rollback on API error with notification
- [ ] Prevent drops to "In Progress" column (disabled, shows tooltip)
- [ ] Dropping in same column does nothing (no-op)
- [ ] Success toast notification on status change
- [ ] Drag disabled while API call in progress
- [ ] Touch-friendly drag-and-drop on tablets (pointer: coarse detection)
- [ ] **Mobile fallback (Major Finding M-9):**
  - [ ] Detect mobile devices (screen width <768px or pointer: coarse + screen width <1024px)
  - [ ] Hide drag handles on mobile
  - [ ] Show status transition buttons on each card (Next Status / Previous Status)
  - [ ] Button triggers same optimistic update as drag-drop
  - [ ] Buttons respect status transition rules (no skip states)
- [ ] No TypeScript errors (`pnpm typecheck`)

## How It Contributes to the Overall Execution Plan

Drag-and-drop makes status transitions intuitive and visual. Users can see and manipulate workflow progression naturally, improving the daily execution experience.

## How It Applies DDD, Clean Architecture, Clean Code, and SOLID Principles

- **DDD**: Drag-and-drop triggers WorkItem status transition (domain rule)
- **Clean Architecture**:
  - Drag UI handled by library (presentation)
  - Status update delegated to mutation hook
  - Domain rules enforced by backend
- **Clean Code**:
  - Clear naming: handleDragEnd, not onDrop
  - Extract drag logic to custom hook
  - Single level of abstraction
- **SOLID**:
  - **SRP**: Component handles UI, hook handles status update
  - **OCP**: Easy to add drop rules without changing drag logic
  - **DIP**: Component depends on mutation hook interface

## Test Cases

```typescript
// Manual testing workflow - Desktop/Tablet (Drag-Drop)
// 1. Navigate to kanban board with work items
// 2. Hover over work item card - cursor changes
// 3. Click and drag card from Draft column
// 4. Drag over Ready column - column highlights
// 5. Release - card moves to Ready column
// 6. Status updates immediately (optimistic)
// 7. Verify backend receives status update
// 8. Success toast appears
// 9. Drag card to In Progress column
// 10. Tooltip shows "Task integration required"
// 11. Drop - card returns to original position
// 12. Drag card within same column - no-op
// 13. Simulate API error (kill backend)
// 14. Drag card to new column - optimistic update
// 15. Error toast appears, card returns to original column
// 16. Test on tablet (width 768-1024px) - touch drag works

// Manual testing workflow - Mobile (Button Fallback)
// 1. Resize browser to mobile width (<768px) or open on phone
// 2. Navigate to kanban board with work items
// 3. Verify drag handles are hidden on cards
// 4. Verify each card shows status transition buttons
// 5. Card in Draft column shows "Move to Ready" button
// 6. Click button - card moves to Ready column
// 7. Status updates immediately (optimistic)
// 8. Success toast appears
// 9. Card in Ready shows two buttons: "Back to Draft" and "Move to Completed"
// 10. Card in Completed shows only "Back to Ready" button
// 11. Verify "Move to In Progress" is disabled with tooltip
// 12. Simulate API error - click button, see error toast, card returns
// 13. Test button styling for touch targets (min 44x44px)
```

## Additional Notes

### Drag-and-Drop Implementation (Desktop/Tablet)

```tsx
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { useMediaQuery } from './hooks/useMediaQuery';

function KanbanBoardPage() {
  const updateWorkItemStatus = useUpdateWorkItemStatus();
  const isMobile = useMediaQuery('(max-width: 767px)');
  const isTablet = useMediaQuery('(min-width: 768px) and (max-width: 1023px)');

  const handleDragEnd = (result: DropResult) => {
    if (!result.destination) return;

    const { draggableId, source, destination } = result;

    // Same column - no-op
    if (source.droppableId === destination.droppableId) return;

    // In Progress blocked
    if (destination.droppableId === 'in_progress') {
      toast.error('Task integration required to start work items');
      return;
    }

    // Update status optimistically
    updateWorkItemStatus.mutate({
      planId,
      workItemId: draggableId,
      status: destination.droppableId as WorkItemStatus,
    });
  };

  // Disable drag on mobile, show button fallback instead
  if (isMobile) {
    return <KanbanBoardMobile workItems={workItems} planId={planId} />;
  }

  return (
    <DragDropContext onDragEnd={handleDragEnd}>
      <div className="kanban-board">
        {STATUSES.map(status => (
          <Droppable key={status} droppableId={status}>
            {(provided, snapshot) => (
              <div
                ref={provided.innerRef}
                {...provided.droppableProps}
                className={snapshot.isDraggingOver ? 'highlight' : ''}
              >
                {workItems
                  .filter(wi => wi.status === status)
                  .map((workItem, index) => (
                    <Draggable
                      key={workItem.id}
                      draggableId={workItem.id}
                      index={index}
                      isDragDisabled={updateWorkItemStatus.isPending}
                    >
                      {(provided, snapshot) => (
                        <KanbanCard
                          ref={provided.innerRef}
                          {...provided.draggableProps}
                          {...provided.dragHandleProps}
                          workItem={workItem}
                          isDragging={snapshot.isDragging}
                        />
                      )}
                    </Draggable>
                  ))}
                {provided.placeholder}
              </div>
            )}
          </Droppable>
        ))}
      </div>
    </DragDropContext>
  );
}
```

### Mobile Fallback Implementation (Status Buttons)

```tsx
function KanbanBoardMobile({ workItems, planId }: Props) {
  const updateWorkItemStatus = useUpdateWorkItemStatus();

  const handleStatusChange = (workItemId: string, newStatus: WorkItemStatus) => {
    if (newStatus === 'in_progress') {
      toast.error('Task integration required to start work items');
      return;
    }

    updateWorkItemStatus.mutate({
      planId,
      workItemId,
      status: newStatus,
    });
  };

  return (
    <div className="kanban-board-mobile">
      {STATUSES.map(status => (
        <div key={status} className="kanban-column">
          <h3>{STATUS_LABELS[status]}</h3>
          {workItems
            .filter(wi => wi.status === status)
            .map(workItem => (
              <KanbanCardMobile
                key={workItem.id}
                workItem={workItem}
                onStatusChange={handleStatusChange}
                disabled={updateWorkItemStatus.isPending}
              />
            ))}
        </div>
      ))}
    </div>
  );
}

// Card with status transition buttons
function KanbanCardMobile({ workItem, onStatusChange, disabled }: Props) {
  const nextStatus = getNextStatus(workItem.status);
  const prevStatus = getPreviousStatus(workItem.status);

  return (
    <div className="kanban-card-mobile">
      <h4>{workItem.title}</h4>
      <PriorityBadge priority={workItem.priority} />

      <div className="status-buttons">
        {prevStatus && (
          <button
            onClick={() => onStatusChange(workItem.id, prevStatus)}
            disabled={disabled}
            className="btn-secondary min-h-[44px] min-w-[44px]"
          >
            ← {STATUS_LABELS[prevStatus]}
          </button>
        )}
        {nextStatus && (
          <button
            onClick={() => onStatusChange(workItem.id, nextStatus)}
            disabled={disabled || nextStatus === 'in_progress'}
            title={nextStatus === 'in_progress' ? 'Task integration required' : ''}
            className="btn-primary min-h-[44px] min-w-[44px]"
          >
            {STATUS_LABELS[nextStatus]} →
          </button>
        )}
      </div>
    </div>
  );
}

// Status transition rules
function getNextStatus(current: WorkItemStatus): WorkItemStatus | null {
  const flow: Record<WorkItemStatus, WorkItemStatus | null> = {
    draft: 'ready',
    ready: 'in_progress',
    in_progress: 'completed',
    completed: null,
    failed: 'ready',
    blocked: 'ready',
    cancelled: null,
  };
  return flow[current];
}

function getPreviousStatus(current: WorkItemStatus): WorkItemStatus | null {
  const flow: Record<WorkItemStatus, WorkItemStatus | null> = {
    draft: null,
    ready: 'draft',
    in_progress: 'ready',
    completed: 'ready',
    failed: 'ready',
    blocked: 'ready',
    cancelled: 'ready',
  };
  return flow[current];
}
```

### Mobile Detection Hook

```tsx
// hooks/useMediaQuery.ts
import { useState, useEffect } from 'react';

export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.matchMedia(query).matches;
    }
    return false;
  });

  useEffect(() => {
    const mediaQuery = window.matchMedia(query);
    const handler = (event: MediaQueryListEvent) => setMatches(event.matches);

    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, [query]);

  return matches;
}
```

### Responsive Design Strategy

**Desktop (≥1024px):**
- Full drag-and-drop with @hello-pangea/dnd
- Drag handles visible on hover
- Smooth animations, drop shadows
- Multi-column layout (7 columns side-by-side)

**Tablet (768px - 1023px):**
- Touch-friendly drag-and-drop
- Larger drag handles (always visible)
- Increased touch target size (min 44x44px)
- Horizontal scroll for columns

**Mobile (<768px):**
- No drag-and-drop (button fallback)
- Status transition buttons on each card
- Next Status / Previous Status buttons
- Respects status flow rules
- Stacked column layout (one column per screen)

### Performance Considerations

- Optimistic update pattern (same as Phase 4 status transitions)
- Drag disabled via `isDragDisabled` prop when API call in progress
- Mobile component lazy loaded (code splitting)
- Status transition rules cached (don't recompute on every render)

## References

- @hello-pangea/dnd: https://github.com/hello-pangea/dnd
- Drag-and-drop UX: https://www.nngroup.com/articles/drag-drop/
