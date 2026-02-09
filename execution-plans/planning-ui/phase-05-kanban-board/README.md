# Phase 5: Kanban Board

## Status: Not Started

## Overview

This phase implements a Kanban board view for work items, with drag-and-drop support to transition statuses, epic filtering, and visual organization by status columns.

## Goals

- Display work items as cards organized by status columns
- Enable drag-and-drop to change work item status
- Filter board by epic to focus on specific phases
- Show work item details on card click
- Provide visual indicators for blocked/unblocked items

## Tasks

1. **01-kanban-layout.md** - Board layout with status columns
2. **02-drag-drop-functionality.md** - Drag-and-drop with @hello-pangea/dnd
3. **03-kanban-card.md** - Work item card component with minimal info
4. **04-epic-filtering.md** - Filter board by epic with dropdown/tabs

## Dependencies

- Phase 1: Foundation & Setup
- Phase 4: Work Items Management (work item detail modal)
- Library: `@hello-pangea/dnd` for drag-and-drop

## Acceptance Criteria

- [ ] Board displays 7 columns: Draft, Ready, In Progress, Completed, Failed, Blocked, Cancelled
- [ ] Each column shows count of work items in that status
- [ ] Work items render as cards with title, priority badge, epic tag
- [ ] Dragging card between columns updates status immediately (optimistic)
- [ ] Dropping card in same column does nothing (no-op)
- [ ] Dragging to In Progress is disabled (no Task integration yet) with tooltip
- [ ] Epic filter dropdown shows all epics + "All Epics" option
- [ ] Selecting epic filters board to show only work items in that epic
- [ ] Empty columns show "No items" placeholder
- [ ] Clicking card opens work item detail modal
- [ ] Blocked work items show blocked indicator icon
- [ ] Board is horizontally scrollable on narrow screens
- [ ] **Mobile Support:**
  - [ ] Touch-friendly drag-drop on tablets (768-1024px)
  - [ ] Status transition buttons on mobile (<768px) - no drag-drop
  - [ ] Buttons respect status flow rules (Next/Previous Status)
  - [ ] Button touch targets ≥44x44px (accessibility)
- [ ] **Performance:**
  - [ ] Virtualization enabled for columns with 50+ items
  - [ ] Smooth scrolling maintained with 100+ items
  - [ ] Render time <16ms per frame (60fps)
- [ ] Loading state during drag operation

## Verification

```bash
# Run dev server
pnpm dev

# Test workflow:
# 1. Navigate to /plans/:id/kanban
# 2. Board displays with status columns
# 3. Work items appear in respective columns
# 4. Drag work item from Draft to Ready
# 5. Status updates immediately (optimistic)
# 6. Drag work item to In Progress - disabled (tooltip explains)
# 7. Select epic from filter - board shows only that epic's items
# 8. Select "All Epics" - board shows all items
# 9. Click work item card - detail modal opens
# 10. Close modal - board remains filtered
# 11. Resize window - board scrolls horizontally
```

## Performance Considerations

**Virtualization Strategy (Critical Finding C-14):**
- Columns with **50+ work items** use virtualization
- Only render visible cards in viewport + 5-item buffer
- Use `@tanstack/react-virtual` or `react-window`
- Estimated card height: 120px
- Performance budget: <16ms render time per frame (60fps)

**Benefits:**
- Reduces initial render time by ~80% for large lists
- Maintains smooth scrolling with 100+ items per column
- Lower memory footprint (fewer DOM nodes)

**Reference:** See Phase 0 Task 5 (Build Optimization) for performance budgets

## Mobile Support

**Responsive Design Strategy (Major Finding M-9):**

### Desktop (≥1024px)
- Full drag-and-drop with @hello-pangea/dnd
- Drag handles visible on hover
- Multi-column layout (7 columns side-by-side)

### Tablet (768px - 1023px)
- Touch-friendly drag-and-drop
- Larger drag handles (always visible)
- Increased touch target size (min 44x44px)
- Horizontal scroll for columns

### Mobile (<768px)
- **No drag-and-drop** (button fallback)
- Status transition buttons on each card:
  - "Next Status" button (e.g., Draft → Ready)
  - "Previous Status" button (e.g., Ready → Draft)
- Respects status flow rules (no skipping states)
- Stacked column layout (one column per screen)

**Detection:** Use `useMediaQuery` hook with breakpoints

## Notes

- Use @hello-pangea/dnd (react-beautiful-dnd fork) for accessibility
- Kanban board should respect work item status transition rules
- Consider swim lanes by epic as alternative view (future enhancement)
- Board state (filter selection) should persist in URL params
- Optimistic updates should rollback on API error with toast notification
- Mobile fallback provides equal functionality without drag-drop complexity
