# Phase 3: Epics Management

## Status: Not Started

## Overview

This phase implements epic management within plans, including listing epics, creating/editing forms, reordering epics by drag-and-drop, and supporting nested epics (parent-child relationships).

## Goals

- Display epics within a plan with order and hierarchy
- Enable creating and editing epics via forms
- Support drag-and-drop reordering of epics
- Implement nested epic relationships (sub-epics)
- Show epic status and progress indicators

## Tasks

1. **01-epic-list-component.md** - Epic list display with status and progress
2. **02-epic-form.md** - Create/edit epic form with parent epic selection
3. **03-epic-reordering.md** - Drag-and-drop epic reordering
4. **04-nested-epics.md** - Hierarchical epic tree view with expand/collapse

## Dependencies

- **Phase 0: Operational & Architectural Foundation**
  - 0.2: Environment Configuration (VITE_API_BASE_URL)
  - 0.3: Observability & Monitoring (Sentry error tracking)
  - 0.4: Security Hardening (CSP, input sanitization)
  - 0.6: Testing Infrastructure (Vitest + React Testing Library)
  - 0.7: State Management Architecture (React Query patterns)
- **Phase 1: Foundation & Setup**
  - 1.1: TypeScript Types (Epic, EpicStatus DTOs with Zod validation)
  - 1.2: API Client (with versioning, retry logic, error handling)
  - 1.3: React Query Hooks (useEpics, useCreateEpic, useUpdateEpic mutations)
  - 1.4: Routing Structure (nested routes for plan tabs)
  - 1.7: Loading States & Skeletons (reusable skeleton components)
  - 1.8: Error Boundary Hierarchy (section-level error boundaries)
- **Phase 2: Plans Management**
  - 2.2: Plan Detail Page (provides context for epic list tab)
- **External Library**
  - `@hello-pangea/dnd` for accessible drag-and-drop

## Acceptance Criteria

- [ ] Epic list shows all epics for a plan with title, description, status, order
- [ ] Epics display work item count and completion percentage
- [ ] Create epic button opens form with parent epic dropdown (optional)
- [ ] Edit epic allows changing title, description, order, parent
- [ ] Drag-and-drop reorders epics and updates order field
- [ ] Nested epics render as indented tree structure
- [ ] Expand/collapse controls for parent epics
- [ ] Epic status badge shows draft/active/completed/cancelled
- [ ] Delete epic confirms and removes epic (if no work items attached)
- [ ] Optimistic updates during reordering
- [ ] Mobile responsive (vertical list, no drag on mobile)

## Verification

### Manual Testing
```bash
# Run dev server
pnpm dev

# Test workflow:
# 1. Navigate to /plans/:id
# 2. View epics tab - list should display
# 3. Click "Create Epic" - form opens
# 4. Create epic with order=1
# 5. Create another epic as child of first (parent epic dropdown)
# 6. Drag epics to reorder - order updates immediately
# 7. Expand/collapse parent epic - children show/hide
# 8. Edit epic - form pre-fills
# 9. Delete epic - confirmation required
```

### Automated Testing
```bash
# Run unit tests for Epic components
pnpm test -- phase-03

# Run type checking
pnpm typecheck

# Run linting
pnpm lint
```

### Accessibility Testing
- [ ] Keyboard navigation for epic list (Tab, Arrow keys)
- [ ] Drag-and-drop keyboard alternative (Move Up/Down buttons)
- [ ] Screen reader announces epic status and progress
- [ ] Focus management in forms and modals
- [ ] Color contrast meets WCAG AA standards

### Security Testing
- [ ] Epic titles and descriptions sanitized (no XSS)
- [ ] Parent epic selection prevents circular references
- [ ] API calls use versioned endpoints (/api/v1/)
- [ ] Error messages don't leak sensitive data

## Notes

- Epic order is relative (1, 2, 3...) not absolute positioning
- Reordering should update order values for affected epics
- Nested epics can be max 2-3 levels deep (prevent infinite nesting)
- Empty state when plan has no epics should prompt creation
- Consider epic color coding by status for visual clarity
