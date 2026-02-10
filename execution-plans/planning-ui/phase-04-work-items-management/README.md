# Phase 4: Work Items Management

## Status: In Progress (1/5 tasks complete)

**Last Updated:** 2026-02-10

## Overview

This phase implements work item management, including listing work items, detail view with markdown rendering, create/edit forms, and status transition actions (mark ready, start, cancel).

**SECURITY NOTE:** This phase addresses **Critical Finding C-9 (XSS Vulnerability)** by implementing markdown sanitization with `rehype-sanitize` plugin.

**DECISION MADE:** ✅ Task integration will use disabled button with tooltip (Option A) for MVP.

## Goals

- Display work items within epics and plans
- Show detailed work item view with **sanitized** markdown body (XSS protection)
- Enable creating and editing work items
- Support status transitions (draft → ready → in_progress → completed)
- Display acceptance criteria, priority, and metadata
- Prevent XSS attacks via markdown injection

## Tasks

1. ✅ **01-work-item-list.md** - Work item list with filtering by epic
2. **02-work-item-detail.md** - Work item detail modal with **sanitized** markdown rendering (XSS protection)
3. **03-work-item-form.md** - Create/edit work item form with all fields
4. **04-status-transitions.md** - UI for status transitions (ready, start, cancel) - **DECISION REQUIRED**
5. **05-priority-badges.md** - Visual priority and status badges
6. **06-task-integration.md** - DEFERRED: Bridge to Task domain for Start Work functionality (post-MVP)

**Task Count:** 5 core tasks (Task 4.6 deferred to post-MVP based on stakeholder decision)

## Dependencies

- Phase 0: Operational & Architectural Foundation (Task 4: Security Hardening)
- Phase 1: Foundation & Setup
- Phase 2: Plans Management
- Phase 3: Epics Management
- Libraries:
  - `react-markdown` - Markdown rendering
  - `remark-gfm` - GitHub Flavored Markdown support
  - `rehype-sanitize` - XSS protection for markdown (CRITICAL)

## Key Decisions

### Decision 1: Task Integration for Start Work Button

## ✅ FINAL DECISION: Disabled Button with Tooltip (Option A)

**Status:** APPROVED
**Date:** 2026-02-09
**Decided By:** Stakeholder

**Implementation:**

#### Option A: Disabled Button with Tooltip (RECOMMENDED FOR MVP)
- **What:** Show "Start" button but keep it disabled
- **Tooltip:** "Task integration coming soon. For now, use Edit to change status to 'In Progress' manually."
- **Pros:** Clear UX, users see feature is coming, easy to enable later
- **Cons:** Takes up UI space, may frustrate users
- **When to choose:** MVP projects where Task integration is planned but not yet prioritized
- **Implementation:** Task 4.4 only (no Task 4.6)

#### Option B: Hide Button Completely
- **What:** Don't show "Start" button at all
- **Users change status:** Via Edit form (dropdown to select "In Progress")
- **Pros:** Clean UI, no confusion, no broken features
- **Cons:** Users don't know feature exists, harder to add later
- **When to choose:** Projects where Task integration is NOT planned in near future
- **Implementation:** Task 4.4 only (no Task 4.6)

#### Option C: Full Task Integration
- **What:** Implement bridge to Task domain, enable "Start" button
- **Functionality:** Create Task entity when user clicks "Start Work"
- **Pros:** Full functionality, best UX, no workarounds
- **Cons:** Requires additional implementation (Task 4.6), adds complexity
- **When to choose:** Projects with Task domain already implemented in backend
- **Implementation:** Task 4.4 + Task 4.6

**Selected Option:** Option A - Disabled Button with Tooltip

**Rationale:**
- Clear UX - users see feature is coming
- Easy to enable later when Task domain is ready
- No broken workflows or confusing hidden features
- Users have clear alternative (manual status change via Edit form)

**Implementation Details:**
- Show "Start Work" button in work item detail view
- Button is visually disabled (opacity, no hover state)
- Tooltip: "Task integration coming soon. For now, use Edit to change status to 'In Progress' manually."
- Phase 4 Task 06 (Full Task Integration) is DEFERRED to post-MVP

**Migration Path:** When Task domain is ready, implement Task 4.6 to enable the button and create Task entities on click.

## Acceptance Criteria

- [x] Work item list shows title, status, priority, epic
- [x] Filter work items by epic via dropdown
- [x] Clicking work item opens detail modal (handler provided, modal in Task 4.2)
- [ ] Detail modal displays title, description, body (markdown), acceptance criteria
- [ ] **Markdown body renders with XSS protection:**
  - [ ] Use `rehype-sanitize` plugin to strip dangerous HTML
  - [ ] Memoize markdown rendering with `useMemo` to prevent memory leaks
  - [ ] Block `<script>`, `<iframe>`, `<object>`, `<embed>` tags
  - [ ] Syntax highlighting for code blocks
  - [ ] Proper formatting for headings, lists, links
- [ ] Create work item form requires title, description, priority, epic
- [ ] Body field supports markdown input with preview
- [ ] Edit work item pre-fills all fields including body and metadata
- [ ] "Mark Ready" button transitions draft → ready
- [ ] **"Start" button handling:**
  - [x] ✅ DECISION: Option A - Disabled with tooltip explaining Task integration coming soon
  - [ ] Button is visible but disabled (opacity: 0.5, cursor: not-allowed)
  - [ ] Tooltip shows: "Task integration coming soon. For now, use Edit to change status to 'In Progress' manually."
  - [ ] Users can still change status via Edit form dropdown
- [ ] "Cancel" button transitions any status → cancelled
- [ ] Status badge color-coded (draft=gray, ready=blue, in_progress=yellow, completed=green, etc.)
- [ ] Priority badge color-coded (low=gray, medium=blue, high=orange, critical=red)
- [ ] Delete work item confirms and removes (only if not started)
- [ ] Optimistic updates for all mutations
- [ ] Mobile responsive detail modal (full screen on mobile)

## Verification

```bash
# Run dev server
pnpm dev

# Test workflow:
# 1. Navigate to /plans/:id/work-items
# 2. View work items list with status badges
# 3. Filter by epic - list updates
# 4. Click work item - detail modal opens
# 5. View markdown body with formatting
# 6. Close modal, click "Create Work Item"
# 7. Fill form with markdown body (use preview)
# 8. Submit - new work item appears
# 9. Click "Mark Ready" on draft work item
# 10. Status changes to ready
# 11. Edit work item - form pre-fills
# 12. Cancel work item - status updates
```

## Notes

### Security (Critical)

- **XSS Prevention:** Use `rehype-sanitize` for ALL markdown rendering (see Phase 0 Task 4)
- **Memoization:** Wrap markdown rendering in `useMemo` to prevent memory leaks
- **Centralized Component:** Consider creating shared `MarkdownRenderer` component for consistency
- **Testing:** Test with malicious markdown: `<img src=x onerror=alert('XSS')>`, `<script>alert('XSS')</script>`

### Task Integration

- **Start Work Decision:** Review "Key Decisions" section before implementing Task 4.4
- **Disabled Button:** If choosing Option A, provide clear tooltip with alternative workflow
- **Hidden Button:** If choosing Option B, ensure Edit form clearly shows status dropdown
- **Full Integration:** If choosing Option C, implement Task 4.6 with proper error handling

### Other Notes

- Work items should display acceptance criteria as a checklist
- Template-specific metadata should be displayed if present (execution-plan template)
- Status transitions should validate current status before allowing action
- Consider adding work item search within this phase or defer to Phase 9

## References

- **Phase 0 Task 4 (Security Hardening):** See `phase-00-operational-foundation/04-security-hardening.md` for:
  - Complete MarkdownRenderer component implementation
  - Security testing procedures
  - XSS prevention best practices
- **CHANGES.md:** See section "Phase 4: Work Items Management (REVISED)" for expert review context
