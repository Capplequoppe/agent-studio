# Task 5.3: Kanban Card Component

## Description

Create a compact kanban card component that displays essential work item information in a scannable format optimized for board view.

## Acceptance Criteria

- [ ] Create `frontend/src/components/planning/KanbanCard.tsx`
- [ ] Card displays (compact view):
  - Work item title (truncated to 2 lines)
  - Priority badge (small)
  - Epic name tag (small pill)
  - Acceptance criteria count (icon + number)
  - Blocked indicator (if blocked, show warning icon)
- [ ] Card has hover effects:
  - Slight elevation/shadow
  - Border color highlight
  - Show full title tooltip
- [ ] Card has drag handle (visible on hover or always)
- [ ] Clicking card opens work item detail modal
- [ ] Card styling reflects priority (left border color)
- [ ] Blocked cards have distinct visual treatment
- [ ] Card width fits column (280px)
- [ ] Responsive text sizing
- [ ] **Performance: Virtualization (Critical Finding C-14):**
  - [ ] Install `@tanstack/react-virtual` or `react-window`
  - [ ] Virtualize columns with 50+ work items
  - [ ] Only render visible cards in viewport + buffer
  - [ ] Measure performance with React DevTools Profiler
  - [ ] Verify smooth scrolling with 100+ cards per column
  - [ ] Document virtualization threshold in code comments
- [ ] No TypeScript errors (`pnpm typecheck`)

## How It Contributes to the Overall Execution Plan

Kanban cards provide at-a-glance work item information optimized for scanning. Compact design allows many items visible at once while still conveying key details.

## How It Applies DDD, Clean Architecture, Clean Code, and SOLID Principles

- **DDD**: Card represents WorkItem entity visualization in board context
- **Clean Architecture**:
  - Card is pure presentation component
  - Receives work item as prop
  - No business logic
- **Clean Code**:
  - Small, focused component
  - Descriptive prop names
  - Extract sub-elements as needed
- **SOLID**:
  - **SRP**: Card renders single work item in compact form
  - **OCP**: Easy to add new fields without breaking layout
  - **DIP**: Card depends on WorkItem interface

## Test Cases

```typescript
// Manual testing - visual verification
// 1. View kanban board with work items
// 2. Verify each card shows title (truncated)
// 3. Check priority badge displays correctly
// 4. Verify epic tag shows epic name
// 5. Check acceptance criteria count icon + number
// 6. Create blocked work item - verify warning icon
// 7. Hover card - elevation increases
// 8. Hover - full title tooltip appears
// 9. Card left border matches priority color
// 10. Blocked card has distinct styling
// 11. Click card - detail modal opens
// 12. Drag card - smooth drag experience
// 13. Resize window - card width adjusts

// Performance testing - virtualization
// 1. Create plan with 100+ work items in single epic
// 2. Set all work items to "Ready" status
// 3. Navigate to kanban board
// 4. Open React DevTools Profiler
// 5. Start recording
// 6. Scroll through Ready column (should have 100+ cards)
// 7. Stop recording
// 8. Verify render time <16ms per frame (60fps)
// 9. Verify only ~20-30 cards rendered at once (not all 100)
// 10. Inspect DOM - virtualized cards not in DOM when scrolled out
// 11. Test drag-drop still works with virtualized list
// 12. Reduce to 40 items - verify virtualization disabled (threshold not met)
```

## Additional Notes

### Basic Card Implementation

```tsx
interface KanbanCardProps {
  workItem: WorkItem;
  isDragging?: boolean;
  onClick?: () => void;
}

export const KanbanCard = forwardRef<HTMLDivElement, KanbanCardProps>(
  ({ workItem, isDragging, onClick, ...props }, ref) => {
    const plan = usePlan(workItem.planId);
    const epic = plan?.epics.find(e => e.id === workItem.epicRef);
    const isBlocked = workItem.status === 'blocked';

    return (
      <div
        ref={ref}
        {...props}
        onClick={onClick}
        className={cn(
          'kanban-card',
          'w-full p-3 mb-2 bg-white rounded-lg border',
          'cursor-pointer hover:shadow-md transition',
          `border-l-4 border-l-${PRIORITY_COLORS[workItem.priority]}`,
          isDragging && 'opacity-50',
          isBlocked && 'border-orange-500 bg-orange-50'
        )}
        title={workItem.title}
      >
        <h4 className="text-sm font-medium line-clamp-2 mb-2">
          {workItem.title}
        </h4>

        <div className="flex items-center gap-2 text-xs">
          <PriorityBadge priority={workItem.priority} size="small" />
          {epic && (
            <span className="epic-tag px-2 py-1 bg-gray-100 rounded">
              {epic.title}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 mt-2 text-xs text-gray-500">
          <CheckCircleIcon className="w-4 h-4" />
          <span>{workItem.acceptanceCriteria.length}</span>

          {isBlocked && (
            <AlertTriangleIcon className="w-4 h-4 text-orange-500 ml-auto" />
          )}
        </div>
      </div>
    );
  }
);
```

### Virtualization Implementation (50+ Items)

**Install dependencies:**

```bash
cd frontend
pnpm add @tanstack/react-virtual
```

**Virtualized Column Component:**

```tsx
import { useVirtualizer } from '@tanstack/react-virtual';
import { useRef } from 'react';
import { Draggable, Droppable } from '@hello-pangea/dnd';

interface VirtualizedKanbanColumnProps {
  status: WorkItemStatus;
  workItems: WorkItem[];
  onCardClick: (workItem: WorkItem) => void;
}

// Virtualization threshold from Phase 0 Task 5 (Build Optimization)
const VIRTUALIZATION_THRESHOLD = 50;

export function VirtualizedKanbanColumn({
  status,
  workItems,
  onCardClick
}: VirtualizedKanbanColumnProps) {
  const parentRef = useRef<HTMLDivElement>(null);

  // Only virtualize if we exceed threshold
  const shouldVirtualize = workItems.length >= VIRTUALIZATION_THRESHOLD;

  const virtualizer = useVirtualizer({
    count: workItems.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 120, // Estimated card height in px
    overscan: 5, // Render 5 extra items above/below viewport
    enabled: shouldVirtualize,
  });

  if (!shouldVirtualize) {
    // Render normally for small lists (<50 items)
    return (
      <Droppable droppableId={status}>
        {(provided, snapshot) => (
          <div
            ref={provided.innerRef}
            {...provided.droppableProps}
            className={cn(
              'kanban-column',
              snapshot.isDraggingOver && 'bg-blue-50'
            )}
          >
            {workItems.map((workItem, index) => (
              <Draggable
                key={workItem.id}
                draggableId={workItem.id}
                index={index}
              >
                {(provided, snapshot) => (
                  <KanbanCard
                    ref={provided.innerRef}
                    {...provided.draggableProps}
                    {...provided.dragHandleProps}
                    workItem={workItem}
                    isDragging={snapshot.isDragging}
                    onClick={() => onCardClick(workItem)}
                  />
                )}
              </Draggable>
            ))}
            {provided.placeholder}
          </div>
        )}
      </Droppable>
    );
  }

  // Virtualized rendering for large lists (≥50 items)
  return (
    <Droppable
      droppableId={status}
      mode="virtual"
      renderClone={(provided, snapshot, rubric) => (
        <KanbanCard
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
          workItem={workItems[rubric.source.index]}
          isDragging={snapshot.isDragging}
        />
      )}
    >
      {(provided, snapshot) => (
        <div
          ref={parentRef}
          className={cn(
            'kanban-column',
            'overflow-y-auto max-h-[calc(100vh-200px)]',
            snapshot.isDraggingOver && 'bg-blue-50'
          )}
        >
          <div
            ref={provided.innerRef}
            {...provided.droppableProps}
            style={{
              height: `${virtualizer.getTotalSize()}px`,
              position: 'relative',
            }}
          >
            {virtualizer.getVirtualItems().map((virtualItem) => {
              const workItem = workItems[virtualItem.index];
              return (
                <Draggable
                  key={workItem.id}
                  draggableId={workItem.id}
                  index={virtualItem.index}
                >
                  {(provided, snapshot) => (
                    <div
                      style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        width: '100%',
                        transform: `translateY(${virtualItem.start}px)`,
                      }}
                    >
                      <KanbanCard
                        ref={provided.innerRef}
                        {...provided.draggableProps}
                        {...provided.dragHandleProps}
                        workItem={workItem}
                        isDragging={snapshot.isDragging}
                        onClick={() => onCardClick(workItem)}
                      />
                    </div>
                  )}
                </Draggable>
              );
            })}
          </div>
          {provided.placeholder}
        </div>
      )}
    </Droppable>
  );
}
```

### Alternative: react-window Implementation

If using `react-window` instead of `@tanstack/react-virtual`:

```bash
cd frontend
pnpm add react-window @types/react-window
```

```tsx
import { FixedSizeList } from 'react-window';

function VirtualizedKanbanColumn({ status, workItems, onCardClick }: Props) {
  const shouldVirtualize = workItems.length >= 50;

  if (!shouldVirtualize) {
    // Same non-virtualized rendering as above
  }

  // Virtualized rendering with react-window
  const Row = ({ index, style }: { index: number; style: React.CSSProperties }) => {
    const workItem = workItems[index];
    return (
      <Draggable draggableId={workItem.id} index={index}>
        {(provided, snapshot) => (
          <div style={style}>
            <KanbanCard
              ref={provided.innerRef}
              {...provided.draggableProps}
              {...provided.dragHandleProps}
              workItem={workItem}
              isDragging={snapshot.isDragging}
              onClick={() => onCardClick(workItem)}
            />
          </div>
        )}
      </Draggable>
    );
  };

  return (
    <Droppable droppableId={status} mode="virtual">
      {(provided) => (
        <div ref={provided.innerRef} {...provided.droppableProps}>
          <FixedSizeList
            height={600}
            itemCount={workItems.length}
            itemSize={120}
            width="100%"
            overscanCount={5}
          >
            {Row}
          </FixedSizeList>
          {provided.placeholder}
        </div>
      )}
    </Droppable>
  );
}
```

### Performance Budget Reference

From **Phase 0 Task 5 (Build Optimization)**:

- **Bundle Budget:** <250KB gzipped for initial load
- **Lighthouse Performance Score:** ≥90
- **First Contentful Paint (FCP):** <2 seconds
- **Largest Contentful Paint (LCP):** <2.5 seconds
- **Total Blocking Time (TBT):** <300ms
- **Virtualization Threshold:** 50+ items per list

### Virtualization Strategy

**When to virtualize:**
- List has ≥50 items (performance threshold)
- Render only ~20-30 items at once (viewport + overscan)
- Dynamically measure card height for accurate positioning

**Performance benefits:**
- Reduces initial render time by ~80% for large lists
- Maintains 60fps scrolling with 100+ items
- Lower memory footprint (fewer DOM nodes)
- Faster React reconciliation

**Trade-offs:**
- Slightly more complex drag-and-drop integration
- Need to estimate item heights (or measure dynamically)
- Additional dependency (@tanstack/react-virtual or react-window)

### Styling Notes

- Priority colors (Tailwind border-l-*):
  - Low: gray-300
  - Medium: blue-500
  - High: orange-500
  - Critical: red-500
- Consider adding avatar/assignee icon (future: when assignees implemented)
- Card should be keyboard focusable (tab navigation)
- Use `line-clamp-2` for title truncation
- Virtualized container needs fixed height (max-h-[calc(100vh-200px)])

## References

- Card design patterns: https://tailwindui.com/components/application-ui/data-display/cards
- Truncation: https://tailwindcss.com/docs/line-clamp
