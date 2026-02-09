# Task 0.0: Deployment Target Decision

## Status
✅ **DECISION MADE: Web Application (Option A)**

**Date:** 2026-02-09
**Decided By:** Stakeholder
**Rationale:** MVP-first approach with lower deployment complexity, faster iteration, and easier user onboarding

## Description

Make a critical architectural decision on the deployment target for the Planning UI application. This decision cascades to multiple subsequent phases, particularly Phase 7 (Markdown Export/Import) and build configuration.

**Decision Required:** Choose between:
1. **Web Application** (browser-based, runs in Chrome/Firefox/Safari)
2. **Desktop Application** (Electron-based, native filesystem access)
3. **Hybrid Approach** (web app with optional desktop download)

This is a **blocking decision** that must be made before implementation begins, as it affects:
- Build configuration (Vite for web vs Electron Builder for desktop)
- Markdown import/export implementation (ZIP download/upload vs filesystem read/write)
- Bundle size strategy (web apps need aggressive optimization, desktop apps have more flexibility)
- Security model (CSP for web vs native permissions for desktop)
- Distribution strategy (hosting on Vercel/Netlify vs app stores)

## Acceptance Criteria

- [ ] Deployment target documented in `ARCHITECTURE.md`
- [ ] Decision rationale documented (why chosen, what trade-offs were considered)
- [ ] Affected phases identified and documented (Phase 7, build config, security strategy)
- [ ] Build tool configuration choice documented (Vite only vs Vite + Electron Builder)
- [ ] Distribution strategy documented (hosting platform or app store)
- [ ] Phase 7 task files updated to reflect chosen approach
- [ ] Security implications documented (web CSP vs desktop permissions)

## Decision Matrix

### Option 1: Web Application
**Pros:**
- Easier deployment (single `pnpm build && deploy`)
- No installation required (users access via URL)
- Automatic updates (deploy new version, users get it on refresh)
- Lower barrier to entry
- Simpler CI/CD pipeline
- Works on any device with a browser

**Cons:**
- No native filesystem access (must use ZIP download/upload for markdown)
- Browser security restrictions (CORS, CSP)
- Requires internet connection for initial load
- Limited offline capabilities
- Bundle size constraints (<250KB critical)

**Best For:** Teams collaborating remotely, cloud-first workflows, users who don't need deep filesystem integration

### Option 2: Desktop Application
**Pros:**
- Native filesystem access (direct read/write of markdown files)
- Full offline capabilities
- Fewer bundle size constraints
- Can integrate with OS features (native menus, system tray)
- Better performance for large datasets

**Cons:**
- Installation required (friction for new users)
- Updates require app store approval or custom updater
- Platform-specific builds (Windows, macOS, Linux)
- More complex CI/CD pipeline
- Larger download size

**Best For:** Power users, local-first workflows, teams with strict data residency requirements

### Option 3: Hybrid Approach
**Pros:**
- Combines benefits of both approaches
- Users choose based on their workflow
- Web app for quick access, desktop for power features

**Cons:**
- Dual maintenance burden (web + desktop codebases)
- Increased testing complexity
- Feature parity challenges
- Higher development cost

**Best For:** Large user base with diverse needs, long-term product with evolving requirements

## ✅ FINAL DECISION: Web Application (Option 1)

**Status:** APPROVED
**Date:** 2026-02-09
**Decided By:** Stakeholder

**Rationale:**
1. **MVP-First Approach:** Web app has lower deployment complexity, allowing faster iteration
2. **User Validation:** Validate core workflows before investing in desktop app infrastructure
3. **Progressive Enhancement:** If users demand filesystem access, add desktop app in post-MVP
4. **Lower Barrier to Entry:** Users can try the app immediately via URL
5. **Simpler CI/CD:** Focus on building features, not managing multi-platform builds

**Implementation Impacts:**
- ✅ **Build Tool:** Vite only (not Electron Builder)
- ✅ **Phase 7 Export:** Use ZIP download via browser `a.download` API
- ✅ **Phase 7 Import:** Use ZIP upload via browser FileReader API
- ✅ **Security:** Implement CSP headers (Phase 0 Task 04)
- ✅ **Hosting:** Vercel (recommended) or Netlify
- ✅ **Bundle Budget:** <250KB gzipped for initial load

**Migration Path:** If desktop app is needed later:
- Build Electron wrapper around existing React codebase (minimal changes)
- Add filesystem API layer (abstract behind interface, swap ZIP for fs calls)
- Maintain web app as primary distribution, desktop as optional download

## Impact on Other Phases

### Phase 1: Foundation & Setup
- **Task 1.2: API Client** - Use `VITE_API_BASE_URL` environment variable (web-compatible)
- **Task 1.6: TypeScript Strict Mode** - No changes needed

### Phase 7: Sync & Import/Export
- **Task 7.4: Markdown Export** - Use ZIP download (browser `a.download` API)
- **Task 7.5: Markdown Import** - Use ZIP upload (browser FileReader API)

### Phase 0: Security Hardening
- **Task 0.4: Security Hardening** - Implement CSP headers for web (not needed for desktop)

### Build Configuration
- **Vite only** (not Electron Builder)
- Output target: `es2020` (modern browsers)
- Bundle size budget: <250KB gzipped initial load

### Hosting Strategy
- **Vercel** (recommended) or Netlify for web app
- CI/CD deploys to staging on every PR, production on merge to main

## Additional Notes

- This decision should be made in consultation with the product owner and key stakeholders
- If unsure, start with web app (easier to add desktop later than to remove it)
- Desktop app can always be added as an enhancement (Phases 8-10) after MVP validation
- Web app does NOT preclude offline support (Service Workers can enable offline-first web apps)

## Test Cases

N/A (this is a decision task, not implementation)

## How It Contributes to the Overall Execution Plan

This task unblocks all implementation work by establishing the foundational architectural constraint. Without this decision, Phase 1 cannot begin, as build configuration and environment setup depend on the deployment target.

**Blocks:**
- Phase 1: Foundation & Setup
- Phase 7: Markdown Import/Export
- Phase 0 Tasks: 01 (CI/CD), 04 (Security Hardening), 10 (Deployment Strategy)

## How It Applies DDD, Clean Architecture, Clean Code and SOLID Principles

### Clean Architecture
- **Dependency Rule:** Deployment target is an infrastructure concern; core domain logic (Plans, Epics, WorkItems) remains independent
- **Abstraction:** Export/import logic should be abstracted behind interfaces (`IMarkdownExporter`, `IMarkdownImporter`) so implementation can swap (ZIP vs filesystem) without affecting domain

### SOLID Principles
- **Open/Closed Principle:** Abstract export/import behind interfaces so new implementations (web ZIP, desktop filesystem, cloud storage) can be added without modifying existing code
- **Dependency Inversion Principle:** UI components depend on export/import interfaces, not concrete implementations

### Clean Code
- **Explicit is Better Than Implicit:** Document the decision and its rationale so future developers understand why this path was chosen
- **YAGNI (You Aren't Gonna Need It):** Don't build desktop app until users validate they need filesystem access
