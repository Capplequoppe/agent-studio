# Phase 10: Polish & Mobile

## Status: Post-MVP Enhancement

**BUILD ONLY AFTER MVP VALIDATION (Phases 0-4)**

This phase is deferred to post-MVP to validate core functionality with users before investing in extensive polish and mobile optimization.

## Why Deferred

Based on expert review findings, specifically Critical Finding C-17 (no MVP definition), the team determined that comprehensive polish and mobile optimization should be built only after validating the MVP (Phases 0-4) with real users. Basic mobile responsiveness and loading/error states are included in Phase 1 (Foundation). Advanced polish, accessibility audits, and performance optimization should be guided by actual usage patterns discovered during MVP deployment.

**Recommendation:** Complete Phases 0-4, deploy to users, gather feedback on pain points and mobile usage patterns, then return to this phase with validated requirements.

## Overview

This phase polishes the Planning UI with mobile-responsive layouts, loading/error states, empty states, accessibility improvements, and overall UX enhancements.

## Goals

- Full mobile responsiveness (375px to 1920px)
- Consistent loading and error states
- Helpful empty states with actions
- Accessibility improvements (keyboard, screen readers)
- Performance optimizations
- Final UX polish

## Tasks (Status: Deferred to Post-MVP)

1. **01-mobile-responsive.md** - Mobile layouts, touch interactions, responsive breakpoints
2. **02-loading-error-states.md** - Skeleton loaders, error boundaries, retry logic
3. **03-empty-states.md** - Empty state designs for all views with CTAs
4. **04-accessibility-ux.md** - Keyboard navigation, ARIA labels, focus management, performance

**Note:** All task details are preserved for future implementation after MVP validation. Basic mobile responsiveness and loading/error states are already included in Phase 1 (Foundation & Setup).

## Dependencies

- All previous phases (1-9)

## Acceptance Criteria

**Mobile Responsive:**
- [ ] All pages render correctly on 375px (iPhone SE)
- [ ] All pages render correctly on 768px (iPad)
- [ ] All pages render correctly on 1920px (desktop)
- [ ] Touch-friendly targets (min 44x44px)
- [ ] Swipe gestures for mobile navigation
- [ ] Collapsible sidebars on mobile
- [ ] Modals full-screen on mobile
- [ ] Tables horizontally scrollable on mobile
- [ ] Kanban board horizontally scrollable on mobile
- [ ] No horizontal overflow issues

**Loading States:**
- [ ] Skeleton loaders for lists (plans, epics, work items)
- [ ] Spinner for detail views while fetching
- [ ] Progress bars for long operations (sync, import)
- [ ] Optimistic UI for mutations with instant feedback
- [ ] Loading overlays don't block navigation

**Error States:**
- [ ] Error boundaries catch component errors
- [ ] Network errors show retry button
- [ ] 404 errors show "Not Found" with navigation
- [ ] 403 errors show "Unauthorized" message
- [ ] Toast notifications for mutation errors
- [ ] Validation errors inline on forms

**Empty States:**
- [ ] Empty plans list: "No plans yet. Create your first plan!"
- [ ] Empty epic list: "No epics. Add an epic to organize work items."
- [ ] Empty work items: "No work items. Create your first task!"
- [ ] Empty kanban columns: "No items in this status."
- [ ] Empty dependencies: "No dependencies. Add dependencies to track blockers."
- [ ] Empty search results: "No results found. Try different keywords."
- [ ] All empty states have primary action button

**Accessibility:**
- [ ] Keyboard navigation: Tab through all interactive elements
- [ ] Keyboard shortcuts documented (Cmd+K for search, Esc to close modals)
- [ ] Focus visible on all interactive elements
- [ ] ARIA labels on icon buttons
- [ ] ARIA live regions for dynamic updates
- [ ] Screen reader announcements for status changes
- [ ] Semantic HTML (headings, lists, nav, main)
- [ ] Skip to content link
- [ ] Color contrast ratio meets WCAG AA (4.5:1)

**Performance:**
- [ ] Code splitting for routes (React.lazy)
- [ ] Image optimization (if any)
- [ ] React Query caching configured (staleTime, cacheTime)
- [ ] Virtualized lists for 100+ items (react-window)
- [ ] Memoized expensive computations (useMemo, useCallback)
- [ ] Bundle size under 500KB (gzipped)
- [ ] First Contentful Paint under 1.5s
- [ ] Time to Interactive under 3s

**UX Polish:**
- [ ] Consistent spacing and typography
- [ ] Smooth transitions and animations (200-300ms)
- [ ] Hover states on all interactive elements
- [ ] Active states on buttons
- [ ] Disabled states styled appropriately
- [ ] Tooltips for icon buttons
- [ ] Confirmation modals for destructive actions
- [ ] Success toast notifications
- [ ] Breadcrumbs for navigation context
- [ ] Page titles update (document.title)

## Verification

```bash
# Build and analyze bundle
pnpm build
pnpm preview

# Test responsive layouts
# 1. Open DevTools, toggle device toolbar
# 2. Test at 375px, 768px, 1920px
# 3. Check for overflow, layout breaks
# 4. Test touch interactions on iPad simulator

# Test accessibility
# 1. Navigate with keyboard only (Tab, Enter, Esc)
# 2. Test with screen reader (NVDA, VoiceOver)
# 3. Run Lighthouse accessibility audit (score > 90)
# 4. Check color contrast with DevTools

# Test performance
# 1. Run Lighthouse performance audit (score > 90)
# 2. Check Network tab for bundle size
# 3. Test with throttled connection (Fast 3G)
# 4. Verify caching with React Query DevTools

# Test error handling
# 1. Kill backend server - verify error states
# 2. Navigate to /plans/invalid-id - verify 404
# 3. Submit invalid form - verify validation errors
# 4. Trigger network error - verify retry button

# Test empty states
# 1. Create new plan - verify empty epic state
# 2. View empty kanban column - verify empty state
# 3. Search for "zzzzz" - verify empty results
```

## Notes

- Use Tailwind responsive breakpoints: sm (640px), md (768px), lg (1024px), xl (1280px)
- Loading skeletons should match content layout
- Error boundaries should be at route level, not top-level only
- Empty states should be visually appealing with illustrations (lucide icons)
- Accessibility audit should be automated in CI (lighthouse-ci)
- Performance budget: enforce via webpack-bundle-analyzer
- Consider dark mode support (future enhancement)
- Consider i18n/localization (future enhancement)
