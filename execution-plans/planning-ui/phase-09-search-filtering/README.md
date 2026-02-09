# Phase 9: Search & Filtering

## Status: Post-MVP Enhancement

**BUILD ONLY AFTER MVP VALIDATION (Phases 0-4)**

This phase is deferred to post-MVP to validate core functionality with users before investing in advanced search features.

## Why Deferred

Based on expert review findings, specifically Critical Finding C-17 (no MVP definition), the team determined that comprehensive search and filtering should be built only after validating the MVP (Phases 0-4) with real users. Basic filtering within views (Phase 2-4) is sufficient for MVP. Advanced global search and persistent filters should be designed based on actual user needs discovered during MVP usage.

**Recommendation:** Complete Phases 0-4, deploy to users, gather feedback on what search/filtering capabilities are most needed, then return to this phase with validated requirements.

## Overview

This phase implements comprehensive search and filtering capabilities for plans, epics, and work items, with filter persistence and advanced filter combinations.

## Goals

- Global search across plans, epics, and work items
- Multi-criteria filtering (status, priority, epic, assignee)
- Filter persistence in URL params
- Search results with highlighting
- Saved filter presets (optional)

## Tasks (Status: Deferred to Post-MVP)

1. **01-global-search.md** - Search bar with debounced input and results page
2. **02-work-item-filters.md** - Status, priority, epic filters with multi-select
3. **03-filter-persistence.md** - URL params for filter state, shareable links

**Note:** All task details are preserved for future implementation after MVP validation.

## Dependencies

- Phase 1: Foundation & Setup
- Phase 2: Plans Management
- Phase 4: Work Items Management

## Acceptance Criteria

**Global Search:**
- [ ] Search bar in header/toolbar
- [ ] Debounced input (300ms) to reduce API calls
- [ ] Search searches across plan titles, epic titles, work item titles/descriptions
- [ ] Results page displays grouped results (Plans, Epics, Work Items)
- [ ] Result highlighting shows matched text
- [ ] Clicking result navigates to detail view
- [ ] Empty state when no results found
- [ ] Recent searches saved in localStorage (last 5)

**Work Item Filters:**
- [ ] Filter panel on work items list page
- [ ] Status filter: multi-select checkboxes (draft, ready, in_progress, etc.)
- [ ] Priority filter: multi-select checkboxes (low, medium, high, critical)
- [ ] Epic filter: single-select dropdown
- [ ] "Apply Filters" button updates list
- [ ] "Clear Filters" button resets all
- [ ] Active filter count badge on filter button
- [ ] Filters combine with AND logic (all must match)

**Filter Persistence:**
- [ ] Filters encoded in URL query params (?status=ready,in_progress&priority=high)
- [ ] URL updates when filters applied (no page reload)
- [ ] Filters restored from URL on page load
- [ ] Shareable links preserve filter state
- [ ] Browser back/forward buttons work correctly

**General:**
- [ ] All filtering uses backend API params (not client-side filtering)
- [ ] Loading states during search/filter operations
- [ ] Mobile responsive filter panel (collapsible)
- [ ] Keyboard shortcuts: Cmd/Ctrl+K opens search

## Verification

```bash
# Run dev server
pnpm dev

# Test workflow:
# 1. Navigate to /plans
# 2. Press Cmd+K - search bar focuses
# 3. Type "authentication" - debounced search
# 4. Results display grouped by type
# 5. Click work item result - navigates to detail
# 6. Navigate to /plans/:id/work-items
# 7. Click "Filters" button - panel opens
# 8. Select status: "ready", "in_progress"
# 9. Select priority: "high"
# 10. Click "Apply Filters"
# 11. URL updates: ?status=ready,in_progress&priority=high
# 12. Work item list shows only matching items
# 13. Copy URL, open in new tab
# 14. Filters restored from URL
# 15. Click "Clear Filters" - list shows all
# 16. Browser back button - filters reapplied
```

## Notes

- Search should use backend full-text search if available
- Consider adding search suggestions/autocomplete
- Filter panel should show result count for each filter option
- Advanced filters (date range, assignee) can be added in future
- Search history stored in localStorage, cleared on logout
- Consider adding saved filter presets (named filter combinations)
