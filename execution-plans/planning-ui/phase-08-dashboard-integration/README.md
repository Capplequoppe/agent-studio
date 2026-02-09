# Phase 8: Dashboard Integration

## Status: Post-MVP Enhancement

**BUILD ONLY AFTER MVP VALIDATION (Phases 0-4)**

This phase is deferred to post-MVP to validate core functionality with users before investing in dashboard features.

## Why Deferred

Based on expert review findings, specifically Critical Finding C-17 (no MVP definition), the team determined that dashboard integration should be built only after validating the MVP (Phases 0-4) with real users. This ensures we focus on core planning workflows before adding dashboard widgets that may need to be redesigned based on user feedback.

**Recommendation:** Complete Phases 0-4, deploy to users, gather feedback, then return to this phase with validated requirements.

## Overview

This phase integrates Planning UI with the main Dashboard, adding plan overview cards, unblocked work items widget, and recent activity feed.

## Goals

- Display plan overview cards on Dashboard with progress
- Show unblocked work items for quick access
- Display recent activity timeline (status changes, completions)
- Provide navigation links to Planning section

## Tasks (Status: Deferred to Post-MVP)

1. **01-plan-overview-cards.md** - Plan cards with progress indicators on Dashboard
2. **02-unblocked-items-widget.md** - Widget showing unblocked work items from all plans
3. **03-activity-feed.md** - Timeline of recent work item status changes

**Note:** All task details are preserved for future implementation after MVP validation.

## Dependencies

- Phase 1: Foundation & Setup
- Phase 2: Plans Management
- Phase 4: Work Items Management
- Existing: `src/pages/Dashboard.tsx`

## Acceptance Criteria

**Plan Overview Cards:**
- [ ] Dashboard displays top 5 active plans as cards
- [ ] Each card shows plan title, description (truncated)
- [ ] Progress bar shows completion percentage (completed work items / total)
- [ ] Card displays epic count, work item count
- [ ] "View All Plans" link navigates to /plans
- [ ] Clicking card navigates to plan detail
- [ ] Empty state when no plans exist (prompt to create)

**Unblocked Work Items Widget:**
- [ ] Widget title "Ready to Work On" with count badge
- [ ] Lists up to 10 unblocked work items across all plans
- [ ] Each item shows title, plan name, priority badge
- [ ] Clicking item opens work item detail modal
- [ ] "View All" link navigates to filtered view (unblocked items)
- [ ] Empty state when all items are blocked or complete

**Activity Feed:**
- [ ] Widget title "Recent Activity" with refresh button
- [ ] Timeline shows last 20 status changes
- [ ] Each entry shows: work item title, status change, timestamp (relative)
- [ ] Entries grouped by date (Today, Yesterday, This Week)
- [ ] Clicking entry navigates to work item detail
- [ ] Auto-refreshes every 30 seconds (React Query refetch interval)
- [ ] Empty state when no recent activity

**General:**
- [ ] All widgets responsive (stack vertically on mobile)
- [ ] Loading skeletons during data fetch
- [ ] Error boundaries handle widget failures gracefully
- [ ] Dashboard remains functional if Planning API down

## Verification

```bash
# Run dev server
pnpm dev

# Test workflow:
# 1. Navigate to / (Dashboard)
# 2. View plan overview cards (top 5 plans)
# 3. Check progress bars match completion
# 4. Click card - navigates to plan detail
# 5. View "Ready to Work On" widget
# 6. Click unblocked work item - detail modal opens
# 7. View "Recent Activity" feed
# 8. Activity entries show recent status changes
# 9. Click activity entry - navigates to work item
# 10. Resize window - widgets stack on mobile
# 11. Refresh page - widgets reload with fresh data
```

## Notes

- Dashboard should use React Query with staleTime for efficient caching
- Activity feed should use backend events if available, else poll /plans endpoint
- Consider adding "Quick Actions" buttons: Create Plan, View Kanban, etc.
- Widgets should be lazy-loaded for performance
- Plan overview cards should prioritize recently updated plans
- Unblocked items widget most valuable - position prominently
