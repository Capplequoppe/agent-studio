# Architectural Decisions - Planning UI

**Last Updated:** 2026-02-09
**Status:** All Critical Decisions Made ✅

This document tracks all major architectural decisions for the Planning UI execution plan.

---

## Decision 1: Deployment Target ✅

**Decision Date:** 2026-02-09
**Status:** APPROVED
**Location:** Phase 0 Task 00

### Choice: Web Application (Browser-Based)

**Alternatives Considered:**
- Web Application (browser-based) ⭐ **SELECTED**
- Desktop Application (Electron)
- Hybrid (web + desktop)

### Rationale

1. **MVP-First Approach:** Web app has lower deployment complexity, enabling faster iteration
2. **User Validation:** Validate core workflows before investing in desktop app infrastructure
3. **Lower Barrier to Entry:** Users can access immediately via URL without installation
4. **Simpler CI/CD:** Focus on building features rather than managing multi-platform builds
5. **Universal Access:** Works on any device with a modern browser

### Implementation Impacts

- ✅ **Build Tool:** Vite only (ES2020 target for modern browsers)
- ✅ **Markdown Export:** ZIP download via browser `a.download` API (Phase 7)
- ✅ **Markdown Import:** ZIP upload via browser FileReader API (Phase 7)
- ✅ **Security:** Content Security Policy (CSP) headers required (Phase 0 Task 04)
- ✅ **Hosting:** Vercel (recommended) or Netlify for static site deployment
- ✅ **Bundle Budget:** <250KB gzipped for initial load
- ✅ **Offline Support:** Can be added later via Service Workers if validated

### Migration Path

If users request desktop app features later:
1. Build Electron wrapper around existing React codebase (minimal code changes)
2. Add filesystem API layer abstracted behind interface (swap ZIP handlers for fs calls)
3. Maintain web app as primary distribution, desktop as optional enhanced version

### References

- Task: `phase-00-operational-foundation/00-deployment-target-decision.md`
- Affected Phases: Phase 7 (Markdown I/O), Phase 0 Task 04 (Security)

---

## Decision 2: Authentication Strategy ✅

**Decision Date:** 2026-02-09
**Status:** APPROVED
**Location:** Phase 0 Task 08

### Choice: JWT with Backend Auth Endpoints

**Alternatives Considered:**
- JWT with Backend Auth Endpoints ⭐ **SELECTED**
- OAuth (Google, GitHub, GitLab)
- Session-Based (Cookies)

### Rationale

1. **Full Control:** Complete control over authentication flow and user management
2. **Simple Implementation:** Straightforward for MVP with minimal dependencies
3. **Offline Capability:** JWT works offline once token is issued
4. **Backend Compatibility:** Aligns with existing NestJS backend architecture
5. **Extensibility:** OAuth can be added later without changing component interfaces

### Implementation Details

**Backend Requirements:**
- `POST /auth/login` - Returns JWT token and user object
- `POST /auth/refresh` - Returns new JWT token (before expiry)
- `POST /auth/logout` - Optional: Invalidates token server-side

**Frontend Implementation:**
- **Token Storage:** localStorage (with strict CSP for XSS protection)
- **Token Refresh:** Automatic refresh 5 minutes before expiry
- **API Client:** Bearer token attached to all requests via Axios interceptor
- **Protected Routes:** `ProtectedRoute` component redirects unauthenticated users to `/login`
- **RBAC:** Role-Based Access Control with Admin/Editor/Viewer roles

**Security Measures:**
- CSP headers prevent XSS attacks (Phase 0 Task 04)
- 401 responses trigger automatic logout and redirect to login
- Token expiry enforced client-side and server-side

### Migration Path

OAuth can be added later:
1. Install OAuth library (`@auth0/auth0-react` or provider SDK)
2. Replace `AuthProvider` implementation (keep same interface)
3. Update backend to validate OAuth tokens
4. **No changes needed in components** (same `useAuth` hook interface)

### References

- Task: `phase-00-operational-foundation/08-authentication-authorization.md`
- Affected Phases: Phase 1 (API Client, Routing), All phases (protected routes)

---

## Decision 3: Task Integration Strategy ✅

**Decision Date:** 2026-02-09
**Status:** APPROVED
**Location:** Phase 4 Work Items Management

### Choice: Disabled Button with Tooltip (Option A)

**Alternatives Considered:**
- Disabled Button with Tooltip ⭐ **SELECTED**
- Hide Button Completely
- Full Task Integration (implement Task bridge)

### Rationale

1. **User Awareness:** Users see the "Start Work" feature exists and is coming
2. **Clear Alternative:** Tooltip guides users to manual workflow (Edit → change status)
3. **Easy Migration:** Button can be enabled later when Task domain is ready
4. **No Broken Promises:** Doesn't hide functionality, sets clear expectations
5. **MVP Focus:** Avoids complex Task integration before validating core workflows

### Implementation Details

**UI Behavior:**
- "Start Work" button visible in work item detail view
- Button is visually disabled (opacity: 0.5, cursor: not-allowed, no hover state)
- Tooltip on hover: "Task integration coming soon. For now, use Edit to change status to 'In Progress' manually."
- Users can change status via Edit form dropdown (Ready → In Progress)

**Alternative Workflow:**
1. User clicks "Edit" button on work item
2. Form opens with status dropdown
3. User selects "In Progress" from dropdown
4. User clicks "Save"
5. Work item status updates optimistically

**Deferred Feature:**
- Phase 4 Task 06 (Full Task Integration) is **DEFERRED to post-MVP**
- When implemented, Task 4.6 will create Task entity on "Start Work" click
- Button will be enabled, tooltip removed, and full workflow active

### Migration Path

When Task domain is ready:
1. Implement Phase 4 Task 06 (Bridge to Task domain)
2. Remove `disabled` attribute from button
3. Remove tooltip, add onClick handler
4. onClick creates Task entity via `POST /api/tasks` with work item reference
5. Task creation success enables full workflow tracking

### References

- Task: `phase-04-work-items-management/README.md` (Key Decisions section)
- Deferred Task: `phase-04-work-items-management/06-task-integration.md`
- Affected Components: WorkItemDetail, WorkItemActions, StatusTransitionButtons

---

## Supporting Decisions (Derived from Above)

### Build & Deployment

- **Build Tool:** Vite (web app only, no Electron Builder)
- **Output Target:** ES2020 (modern browsers)
- **Hosting Platform:** Vercel (recommended for web apps with zero config)
- **CI/CD:** GitHub Actions for build, test, deploy automation
- **Bundle Size Budget:** <250KB gzipped for initial load

### Security

- **XSS Prevention:** CSP headers + `rehype-sanitize` for markdown
- **Auth Token Storage:** localStorage with strict CSP (migrate to httpOnly cookies post-MVP)
- **CORS:** Enabled for dev (localhost:5173) and production domains
- **HTTPS:** Enforced in production with HSTS headers

### Performance

- **Code Splitting:** Lazy load routes with `React.lazy`
- **Virtualization:** `react-window` for lists with 50+ items
- **Caching:** React Query with staleTime, HTTP caching, CDN
- **Bundle Analysis:** Vite Bundle Analyzer in CI/CD

### Testing

- **Unit Tests:** Vitest + React Testing Library (80% logic, 60% UI)
- **Integration Tests:** Test user workflows with mocked API
- **E2E Tests:** Playwright for critical paths (create plan → add work item → change status)
- **Performance Tests:** Lighthouse CI, bundle size regression

---

## Decision Log Summary

| # | Decision | Date | Status | Impact |
|---|----------|------|--------|--------|
| 1 | Deployment Target: Web App | 2026-02-09 | ✅ Approved | Phase 7, Security, Build |
| 2 | Auth Strategy: JWT | 2026-02-09 | ✅ Approved | Phase 0 Task 08, Phase 1 |
| 3 | Task Integration: Disabled Button | 2026-02-09 | ✅ Approved | Phase 4, UX Workflow |

---

## Next Steps

With all critical decisions made:

1. ✅ **Decision 1 (Deployment):** Web app selected
2. ✅ **Decision 2 (Auth):** JWT selected
3. ✅ **Decision 3 (Task Integration):** Disabled button selected
4. ⏳ **Begin Phase 0 Implementation:** Set up CI/CD, environment config, observability
5. ⏳ **Backend Preparation:** Ensure `/auth/login` and `/auth/refresh` endpoints exist
6. ⏳ **Environment Setup:** Create `.env.example` with `VITE_API_BASE_URL`

---

**Status:** 🎯 **READY FOR IMPLEMENTATION**

All blocking decisions have been made. The execution plan can proceed with Phase 0.
