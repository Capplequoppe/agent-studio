# Phase 2: Plans Management

## Status: Complete ✅ (4/4 tasks complete)

## Overview

This phase implements the Plans management UI, including the plans list view, plan detail page, create/edit forms, and deletion functionality. Users can browse all plans, view details, and perform CRUD operations.

## Goals

- Display all plans in a responsive list/grid layout
- Show plan details with epics and work items overview
- Enable creating new plans via modal or dedicated page
- Support editing plan title and description
- Implement plan deletion with confirmation

## Tasks

1. ✅ **01-plans-list-page.md** - Plans list page with cards/table view
2. ✅ **02-plan-detail-page.md** - Plan detail page with tabs for epics, work items, dependencies
3. ✅ **03-plan-form.md** - Create/edit plan form with validation
4. ✅ **04-plan-deletion.md** - Delete plan with confirmation modal

## Dependencies

- **Phase 0: Operational & Architectural Foundation**
  - 0.2: Environment Configuration (VITE_API_BASE_URL)
  - 0.3: Observability & Monitoring (Sentry error tracking)
  - 0.4: Security Hardening (CSP, input sanitization)
  - 0.6: Testing Infrastructure (Vitest + React Testing Library)
  - 0.7: State Management Architecture (React Query patterns)
- **Phase 1: Foundation & Setup**
  - 1.1: TypeScript Types (Plan, Epic, WorkItem DTOs with Zod validation)
  - 1.2: API Client (with versioning, retry logic, error handling)
  - 1.3: React Query Hooks (usePlans, usePlan, mutations)
  - 1.4: Routing Structure (nested routes, error boundaries)
  - 1.7: Loading States & Skeletons (reusable skeleton components)
  - 1.8: Error Boundary Hierarchy (route-level error boundaries)

## Acceptance Criteria

- [x] Plans list displays all plans with title, description, created/updated dates
- [x] Plan cards show summary stats (epic count, work item count, progress)
- [x] Clicking a plan navigates to detail page
- [x] Plan detail page displays plan info with tabs for sub-sections
- [x] Create plan button opens form modal/page
- [x] Edit plan button opens pre-filled form
- [x] Form validates required fields (title, description)
- [x] Delete plan shows confirmation modal with plan title
- [x] Deleting a plan removes it from the list and redirects
- [x] Loading states show during API calls
- [x] Error states display helpful messages
- [x] Optimistic updates for edit/delete actions
- [x] Mobile responsive (stacked layout on small screens)

## Verification

### Manual Testing
```bash
# Run dev server
pnpm dev

# Test workflow:
# 1. Navigate to /plans
# 2. Click "Create Plan" - form should open
# 3. Fill form and submit - new plan appears in list
# 4. Click plan card - detail page loads
# 5. Click "Edit" - form pre-fills with plan data
# 6. Update title and save - changes reflected immediately
# 7. Click "Delete" - confirmation modal appears
# 8. Confirm deletion - redirect to plans list
```

### Automated Testing
```bash
# Run unit tests for Plan components
pnpm test -- phase-02

# Run type checking
pnpm typecheck

# Run linting
pnpm lint
```

### Accessibility Testing
- [ ] Keyboard navigation works (Tab, Enter, Esc)
- [ ] Screen reader announces plan cards and actions
- [ ] Focus management in modals
- [ ] Color contrast meets WCAG AA standards

### Security Testing
- [ ] Plan titles sanitized (no XSS via script injection)
- [ ] API calls use versioned endpoints (/api/v1/)
- [ ] Error messages don't leak sensitive data

## Notes

- Use React Query's `useMutation` for create/edit/delete with optimistic updates
- Plans list should support sorting by created/updated date
- Empty state when no plans exist should prompt user to create first plan
- Plan detail page will be expanded in later phases with epic/work item management
