# Task 3.3: Epic Reordering with Drag-and-Drop

## Description

Implement drag-and-drop functionality for reordering epics. Users can visually reorganize epics by dragging them to new positions, with automatic order number updates.

## Acceptance Criteria

### Functional Requirements
- [ ] Install `@hello-pangea/dnd` (react-beautiful-dnd fork)
- [ ] Wrap epic list with DragDropContext
- [ ] Each epic card is draggable via drag handle icon
- [ ] Visual feedback during drag (lifted state, drop preview)
- [ ] Drop zones between epics
- [ ] Optimistic order update on drop (React Query Phase 1.3)
- [ ] Backend API call to update epic orders
- [ ] Rollback on API error with user notification
- [ ] Prevent dragging nested epics outside parent scope
- [ ] Disabled state when list is loading/saving
- [ ] Touch-friendly on tablets (no drag on mobile phones)
- [ ] Keyboard navigation alternative (move up/down buttons)

### Security Requirements (Phase 0.4)
- [ ] Validate order numbers on server-side
- [ ] Prevent unauthorized reordering (if auth enabled Phase 0.8)

### Accessibility Requirements (WCAG 2.1 AA)
- [ ] Drag handle has descriptive aria-label ("Drag to reorder epic")
- [ ] Keyboard alternative: Move Up/Down buttons with aria-label
- [ ] Screen reader announces drag start/end
- [ ] Screen reader announces new position after reorder
- [ ] Focus management: focus stays on dragged item after drop
- [ ] Disabled state announced by screen reader
- [ ] Live region announces order changes

### Testing Requirements (Phase 0.6)
- [ ] Unit tests with React Testing Library:
  - Reorders epics on drag-and-drop
  - Updates order numbers correctly
  - Rolls back on API error
  - Move Up/Down buttons work
  - Keyboard navigation works
  - Disabled during loading
- [ ] Test coverage ≥ 60%
- [ ] No TypeScript errors (`pnpm typecheck`)
- [ ] No linting errors (`pnpm lint`)

### Observability (Phase 0.3)
- [ ] Track reorder events for analytics
- [ ] Log reorder errors to Sentry
- [ ] Monitor reorder success rate

## How It Contributes to the Overall Execution Plan

Drag-and-drop provides an intuitive way to reorganize execution plan phases without manually editing order numbers. This enhances the planning experience and makes plan maintenance easier.

## How It Applies DDD, Clean Architecture, Clean Code, and SOLID Principles

- **DDD**: Reordering maintains Epic entity order within Plan aggregate
- **Clean Architecture**:
  - Drag-and-drop is UI concern (presentation layer)
  - Order update logic delegated to mutation hook
  - Business rules (validation) in domain layer
- **Clean Code**:
  - Drag handler extracted to separate component
  - Clear naming: `handleDragEnd`, not `onDrop`
  - Single responsibility: component handles UI, hook handles persistence
- **SOLID**:
  - **SRP**: Component renders draggable items, library handles drag logic
  - **OCP**: Easy to add drag constraints without changing core logic
  - **DIP**: Component depends on drag library interface

## Test Cases

```typescript
// Manual testing workflow
// 1. Navigate to plan with multiple epics
// 2. Hover epic - drag handle appears
// 3. Click and drag epic up
// 4. Drop zone highlights between epics
// 5. Release - epic moves to new position
// 6. Order numbers update automatically
// 7. Verify backend receives order update
// 8. Drag epic with nested children
// 9. Verify children move with parent
// 10. Simulate API error - epic returns to original position
// 11. Test on tablet - touch drag works
// 12. Test on mobile - fallback to move up/down buttons
// 13. Press up arrow on epic - moves up one position
// 14. Press down arrow on epic - moves down one position
```

## Additional Notes

### Implementation Details
- Use @hello-pangea/dnd for better accessibility than react-beautiful-dnd
- Implementation structure:
  ```typescript
  <DragDropContext onDragEnd={handleDragEnd}>
    <Droppable droppableId="epics">
      {(provided) => (
        <div ref={provided.innerRef} {...provided.droppableProps}>
          {epics.map((epic, index) => (
            <Draggable key={epic.id} draggableId={epic.id} index={index}>
              {(provided, snapshot) => (
                <EpicCard
                  ref={provided.innerRef}
                  {...provided.draggableProps}
                  dragHandleProps={provided.dragHandleProps}
                  isDragging={snapshot.isDragging}
                  epic={epic}
                />
              )}
            </Draggable>
          ))}
          {provided.placeholder}
        </div>
      )}
    </Droppable>
  </DragDropContext>
  ```
- Backend should accept bulk order update endpoint (future optimization)
- Consider animation spring settings for smooth drag

### Optimistic Updates (React Query Phase 1.3)
```typescript
const handleDragEnd = (result: DropResult) => {
  if (!result.destination) return;

  const reordered = Array.from(epics);
  const [moved] = reordered.splice(result.source.index, 1);
  reordered.splice(result.destination.index, 0, moved);

  // Update order numbers: 1, 2, 3, ...
  const updated = reordered.map((epic, idx) => ({ ...epic, order: idx + 1 }));

  // Optimistic update
  queryClient.setQueryData(['plan', planId], (old: Plan) => ({
    ...old,
    epics: updated,
  }));

  // Backend update
  updateEpicOrders.mutate(updated, {
    onError: () => {
      // Rollback on error
      queryClient.invalidateQueries(['plan', planId]);
      toast.error('Failed to reorder epics. Please try again.');
    },
  });
};
```

### Accessibility - Keyboard Alternative (WCAG 2.1 AA)
```tsx
function EpicCard({ epic, onMoveUp, onMoveDown, isFirst, isLast }) {
  return (
    <div>
      <button
        aria-label={`Move ${epic.title} up`}
        onClick={() => onMoveUp(epic.id)}
        disabled={isFirst}
      >
        <ChevronUpIcon aria-hidden="true" />
      </button>
      <button
        aria-label={`Move ${epic.title} down`}
        onClick={() => onMoveDown(epic.id)}
        disabled={isLast}
      >
        <ChevronDownIcon aria-hidden="true" />
      </button>
      <div {...dragHandleProps} aria-label="Drag to reorder">
        <DragHandleIcon aria-hidden="true" />
      </div>
    </div>
  );
}
```

### Accessibility - Screen Reader Announcements
```tsx
const [announcement, setAnnouncement] = useState('');

const handleDragEnd = (result: DropResult) => {
  // ... reorder logic ...

  // Announce new position
  setAnnouncement(
    `${movedEpic.title} moved to position ${result.destination.index + 1} of ${epics.length}`
  );
};

return (
  <>
    <div role="status" aria-live="polite" className="sr-only">
      {announcement}
    </div>
    <DragDropContext onDragEnd={handleDragEnd}>
      {/* ... */}
    </DragDropContext>
  </>
);
```

### Error Handling
- Handle specific error codes:
  ```typescript
  onError: (error) => {
    if (error.status === 409) {
      toast.error('Epic order conflict. Refreshing...');
      queryClient.invalidateQueries(['plan', planId]);
    } else {
      toast.error('Failed to reorder epics.');
      Sentry.captureException(error, {
        tags: { component: 'EpicReordering', planId },
      });
    }
  }
  ```

## References

- @hello-pangea/dnd: https://github.com/hello-pangea/dnd
- Drag-and-drop patterns: https://www.nngroup.com/articles/drag-drop/
