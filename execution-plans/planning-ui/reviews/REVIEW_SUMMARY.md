# Planning UI - Product Owner Review Summary

**Date:** 2026-02-09
**Status:** HIGH RISK - Revisions Required

## Executive Decision

**DO NOT PROCEED** with implementation until critical findings are addressed.

## Critical Blockers (Must Fix Before Phase 1)

### 1. Missing Backend APIs
**Impact:** Frontend cannot function without these endpoints.

**Missing:**
- `GET /api/plans/unblocked-items` (cross-plan aggregation)
- `POST /api/plans/:id/sync/resolve` (conflict resolution)
- Full-text search endpoints
- Event stream for activity feed

**Action:** Create Phase 0 to build backend APIs OR reduce scope to only use existing endpoints.

### 2. Broken "Start Work" Workflow
**Impact:** Users cannot execute work in the execution planning UI.

**Problem:** Phase 4 explicitly disables "Start Work Item" button. This breaks the primary workflow: "View unblocked items, start work, track progress."

**Action:** Either implement Task integration in Phase 4 OR remove Start button and document limitation clearly.

### 3. No MVP Definition
**Impact:** Unclear what "done" means. Risk of endless feature creep.

**Problem:** 10 phases, 42 tasks, but no definition of minimum viable product.

**Action:** Define MVP as Phases 1-4 (Foundation + Basic CRUD). Label Phases 5-10 as post-MVP enhancements.

### 4. No Authentication Strategy
**Impact:** Cannot deploy multi-user application without auth.

**Problem:** Plan ignores authentication, authorization, and multi-user scenarios entirely.

**Action:** Add Phase 0 task for auth strategy (JWT? OAuth?). Add route guards and API auth to Phase 1.

### 5. Over-Engineering Foundation
**Impact:** Waste time building unused infrastructure.

**Problem:** Phase 1 builds 10 base components and complex React Query patterns before any UI exists.

**Action:** Build walking skeleton with one end-to-end flow. Add components as needed in later phases.

## Major Issues (High Risk)

- **Phase 6 (Dependency Graph):** Expensive ReactFlow implementation before validating user need. Defer to Phase 11.
- **Phase 7 (Sync):** Complex GitLab/GitHub sync before validating markdown export/import is sufficient. Simplify.
- **Phase 8 (Dashboard):** Dashboard integration before core features validated. Move to Phase 11.
- **Phase 9 (Search):** Assumes backend full-text search that doesn't exist. Use client-side for MVP.
- **Phase 10 (Mobile):** Treating mobile as "polish" instead of requirement. Make it a cross-cutting concern.

## Recommended Plan Restructure

### MVP: Phases 1-4 (Ship First, Validate)
- Phase 1: Foundation (simplified - walking skeleton only)
- Phase 2: Plans Management (basic CRUD)
- Phase 3: Epics Management
- Phase 4: Work Items Management (with Task integration fix)

**Success criteria:** Users can create plans, add work items, track progress, export to markdown.

### Post-MVP: Phases 5-7 (Build on Validation)
- Phase 5: Kanban Board (if users request visual workflow)
- Phase 6: Markdown Import/Export (defer remote sync)
- Phase 7: Work Item Filtering (client-side for MVP)

### Future: Phases 8-10 (Enhancement Features)
- Phase 8: Dependency Graph (table view first, ReactFlow if validated)
- Phase 9: Dashboard Integration (after core proven)
- Phase 10: Advanced Sync (GitLab/GitHub after export proven)

## What Good Looks Like

A revised plan should include:

1. **Phase 0: Prerequisites**
   - Authentication strategy
   - Backend API audit and gap filling
   - Walking skeleton test

2. **MVP Acceptance Criteria (Phases 1-4)**
   - 5 users complete "create plan with work items" workflow without assistance
   - Users can export plan to markdown
   - Users can track work item progress
   - Mobile responsive (375px to 1920px)
   - Lighthouse score > 90 (performance, accessibility)

3. **Post-MVP Gating**
   - Phases 5-10 only proceed if:
     - MVP validated with users (measured adoption, satisfaction)
     - Users explicitly request advanced features
     - Backend APIs implemented and tested

4. **Cross-Cutting Requirements (All Phases)**
   - Mobile responsive from day 1
   - Accessibility (ARIA, keyboard nav)
   - Error handling and recovery
   - Loading states
   - Empty states

## Quick Wins (Easy Fixes)

- Move base components (Task 1.5) to Phase 2
- Remove optimistic updates from Phase 1, add in Phase 5 Kanban
- Simplify Phase 7 to just export/import markdown
- Make mobile responsiveness an acceptance criterion for all phases
- Add usability testing checkpoint after Phase 4

## Risk Assessment

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|------------|
| Backend APIs don't exist | HIGH | CRITICAL | Phase 0: API audit |
| Users can't start work | HIGH | CRITICAL | Fix Task integration |
| No auth = can't deploy | HIGH | CRITICAL | Phase 0: Auth strategy |
| Over-engineering wastes time | MEDIUM | MAJOR | Simplify Phase 1 |
| Advanced features unused | MEDIUM | MAJOR | Defer to post-MVP |
| Mobile doesn't work | MEDIUM | MAJOR | Make it a requirement |

## Bottom Line

This plan has solid technical design but poor product prioritization. It builds advanced features (ReactFlow graphs, conflict resolution, activity feeds) before validating core workflows work for users.

**Verdict:** Restructure plan to ship MVP (Phases 1-4) fast, validate with users, then build enhancements based on feedback. Current plan will take 3-6 months to ship and may deliver features nobody wants.

**Estimated Time Savings:** Restructuring to MVP-first approach could ship v1 in 4-6 weeks instead of 3-6 months.

---

**Next Steps:**
1. Product Owner and Tech Lead align on MVP scope
2. Revise plan addressing critical findings P-1 through P-5
3. Re-review before starting Phase 1 implementation
