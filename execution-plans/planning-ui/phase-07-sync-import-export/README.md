# Phase 7: Sync & Import/Export (REVISED)

## Status: ✅ **COMPLETE** (2026-02-11)

## Overview

This phase implements synchronization with remote providers (GitLab, GitHub), conflict resolution UI, and markdown import/export functionality for plans.

**IMPORTANT:** Tasks 7.4 and 7.5 have been revised per Expert Review findings to support two deployment targets (web vs desktop). Implementation approach depends on Phase 0 Task 00 architectural decision.

## Goals

- Configure sync settings (provider, project ID)
- Publish local plans to remote providers
- Pull updates from remote providers
- Resolve sync conflicts (local vs. remote)
- Export plans to markdown files
- Import plans from markdown directories

## Tasks

1. **01-sync-configuration.md** - ✅ **COMPLETE:** Sync settings panel with provider and project selection (31 tests)
2. **02-publish-pull-ui.md** - ✅ **COMPLETE:** Publish and pull actions with progress indicators (54 tests)
3. **03-conflict-resolution.md** - ✅ **COMPLETE:** Conflict detection and resolution modal (33 tests)
4. **04-markdown-export.md** - ✅ **COMPLETE:** Export plan to markdown ZIP download (48 tests)
5. **05-markdown-import.md** - ✅ **COMPLETE:** Import plan from markdown ZIP upload (19 tests)

## Deployment Target Decision

**CRITICAL DEPENDENCY:** Phase 7 implementation depends on the deployment target decision made in **Phase 0 Task 00**.

### Implementation Decision Matrix

| Deployment Target | Task 7.4 Export | Task 7.5 Import | Dependencies |
|-------------------|----------------|----------------|--------------|
| **Web Application** | ZIP download (browser `a.download` + JSZip) | ZIP upload (FileReader + JSZip) | `jszip`, `@types/jszip` |
| **Desktop Application** | Filesystem write (Electron fs API) | Filesystem read (Electron fs API) | `@electron/remote`, `electron` |

### Task-Specific Changes

#### Task 7.4: Markdown Export (REVISED)
- **Web App:** Use `GET /api/plans/:id/export-zip` endpoint returning ZIP blob
- **Desktop App:** Use `POST /api/plans/:id/export` endpoint with filesystem path
- **Security:** Desktop implementation requires backend path validation (Phase 0 Task 04)

#### Task 7.5: Markdown Import (REVISED)
- **Web App:** Use `POST /api/plans/import-zip` endpoint accepting multipart file upload
- **Desktop App:** Use `POST /api/plans/import` endpoint with filesystem path
- **Security:** Backend-only path validation (client-side validation removed per Expert Review Finding C-10)

### Security Implications

**Path Traversal Prevention (Expert Review Finding C-10):**
- Client-side path validation was removed as it provides false sense of security
- Backend MUST validate all paths (implemented in Phase 0 Task 04 - Security Hardening)
- Validation checks:
  - Must be within project root
  - Cannot contain `..` (parent directory references)
  - Cannot target sensitive directories (.git, node_modules, .env)

**Web Application Security:**
- ZIP validation prevents corrupt or malicious files
- File size limits prevent DoS attacks (10MB max)
- Content-Type validation ensures only ZIP files accepted

**Desktop Application Security:**
- Filesystem access requires Electron permissions
- All path validation performed by backend
- No client-side path manipulation

## Dependencies

- **Phase 0 Task 00:** Deployment Target Decision (BLOCKING)
- **Phase 0 Task 04:** Security Hardening (path validation)
- Phase 1: Foundation & Setup
- Phase 2: Plans Management
- Backend: Sync API endpoints, Export/Import endpoints

### Additional Dependencies (Based on Deployment Target)

**Web Application:**
```json
{
  "dependencies": {
    "jszip": "^3.10.1"
  },
  "devDependencies": {
    "@types/jszip": "^3.4.1"
  }
}
```

**Desktop Application:**
```json
{
  "dependencies": {
    "@electron/remote": "^2.0.0",
    "electron": "^27.0.0"
  }
}
```

## Acceptance Criteria

**Sync Configuration:**
- [x] Sync panel accessible from plan detail page
- [x] Provider dropdown (GitLab, GitHub)
- [x] Project ID input field with validation
- [x] "Test Connection" button validates credentials
- [x] Settings persist per plan (stored in Plan entity remoteRef)

**Publish:**
- [x] "Publish to Remote" button triggers sync action
- [x] Progress indicator shows publishing status
- [x] Success notification with remote URL
- [x] Error notification with details
- [x] Optimistic UI updates remoteRef

**Pull:**
- [x] "Pull from Remote" button triggers pull action
- [x] Progress indicator shows pulling status
- [x] Success notification with changes summary
- [x] Conflict notification if detected (opens conflict modal)
- [x] Plan updates with remote changes

**Conflict Resolution:**
- [x] Conflict modal lists conflicting entities (epics, work items)
- [x] Each conflict shows local vs. remote changes side-by-side
- [x] Resolution options: "Keep Local", "Use Remote", "Cancel"
- [x] Resolve button applies selected resolution
- [x] After resolving, pull completes successfully

**Export (Web App):**
- [x] "Export to Markdown" button opens modal
- [x] Filename input (default: `[plan-name].zip`)
- [x] Export button downloads ZIP file
- [x] Success notification with filename

**Export (Desktop App):**
- [ ] N/A - Web app deployment target chosen

**Import (Web App):**
- [x] "Import from Markdown" button opens modal
- [x] File input for ZIP upload
- [x] ZIP validation (format, size limit)
- [x] Preview shows plan title, epic count, work item count
- [x] Import button creates new plan
- [x] Success notification with new plan ID

**Import (Desktop App):**
- [ ] N/A - Web app deployment target chosen

**General:**
- [x] All actions have loading states
- [x] Error handling with user-friendly messages
- [x] Mobile responsive modals

## Verification

```bash
# Run dev server
pnpm dev

# Test workflow (requires GitLab/GitHub tokens in .env):
# 1. Navigate to /plans/:id
# 2. Open "Sync" tab
# 3. Select provider (GitLab)
# 4. Enter project ID
# 5. Click "Test Connection" - success
# 6. Click "Publish to Remote"
# 7. Progress indicator shows
# 8. Success notification with GitLab milestone URL
# 9. Make changes in GitLab (edit milestone title)
# 10. Click "Pull from Remote"
# 11. Conflict detected modal opens
# 12. View local vs. remote changes
# 13. Select "Use Remote"
# 14. Resolve - plan updates with remote title
# 15. Click "Export to Markdown"
# 16. Enter path: execution-plans/test-plan
# 17. Export - success notification
# 18. Verify markdown files created
# 19. Click "Import from Markdown"
# 20. Enter path: execution-plans/planning-bounded-context
# 21. Preview shows plan info
# 22. Import - new plan created
```

## Notes

### Sync & Conflict Resolution
- Sync requires backend tokens configured (GITLAB_TOKEN, GITHUB_TOKEN)
- Conflict resolution should show diff view (added/removed/changed lines)
- Consider batch conflict resolution (apply same strategy to all conflicts)
- Sync status indicator (synced, out of sync, conflicts) on plan card

### Export/Import (General)
- Import should validate markdown format and show errors for invalid structure
- Export/import format must match execution plan template structure
- Dependencies are NOT imported (would require complex ID mapping)
- Import creates new IDs (doesn't preserve original IDs)
- Import is idempotent (re-importing creates a new plan)

### Web Application Specific
- ZIP download/upload uses browser APIs (no server-side file storage)
- File size limit: 10MB maximum for ZIP uploads
- ZIP validation prevents corrupt or malicious files
- All processing happens in-memory (no temporary files)

### Desktop Application Specific
- Requires Electron for filesystem access
- Path validation performed by backend (Expert Review Finding C-10)
- Export writes to filesystem - requires appropriate permissions
- Browse button uses Electron's native file dialog
- Can export/import to any location on filesystem (within project root)

### Security (CRITICAL)
- **Path validation is backend-only** (client-side validation removed per Expert Review Finding C-10)
- Backend validates all paths against:
  - Must be within project root
  - Cannot contain `..` (path traversal prevention)
  - Cannot target sensitive directories (.git, node_modules, .env)
- See Phase 0 Task 04 (Security Hardening) for validation implementation

## Completion Summary (2026-02-11)

Phase 7 successfully implemented all 5 tasks with **185 tests passing** across all features.

### Implementation Highlights

**Task 7.1: Sync Configuration (31 tests)**
- SyncConfigPanel component with provider dropdown (GitLab/GitHub)
- Project ID validation (numeric for GitLab, owner/repo for GitHub)
- Test Connection feature with API integration
- Save/Clear settings with optimistic updates
- sync-validation utilities for consistent validation logic

**Task 7.2: Publish/Pull UI (54 tests)**
- SyncActions component with 3 buttons (Publish, Pull, Sync)
- SyncStatusIndicator with 4 states (synced, out_of_sync, conflicts, not_configured)
- Animated progress bar with step-by-step messages
- sync-status utilities for status computation
- Remote provider URL integration

**Task 7.3: Conflict Resolution (33 tests)**
- ConflictResolutionModal with bulk resolution actions
- ConflictItem with expand/collapse per conflict
- ConflictDiff with side-by-side comparison (local vs remote)
- Comprehensive conflict type definitions
- Mobile responsive (stacked layout)

**Task 7.4: Markdown Export (48 tests)**
- ExportPlanModal with filename input
- ZIP download via browser `a.download` API
- Directory structure preview
- JSZip validation before download
- Blob URL cleanup to prevent memory leaks
- slugify and export-preview utilities

**Task 7.5: Markdown Import (19 tests)**
- ImportPlanModal with ZIP upload
- 2-step process: Load Preview → Import
- ZIP validation (format, size, structure)
- Preview displays: title, description, epic count, work item count
- Redirect to new plan after successful import
- FormData upload to backend API

### Test Coverage

**Total: 185 tests passing**
- Sync Configuration: 31 tests
- Publish/Pull UI: 54 tests
- Conflict Resolution: 33 tests
- Markdown Export: 48 tests
- Markdown Import: 19 tests

### Architecture Compliance

All tasks implemented following:
- **DDD:** Domain models for sync operations, aggregates for export/import
- **Clean Architecture:** Clear separation of Presentation, Application, Infrastructure
- **SOLID Principles:** Single Responsibility, Open/Closed, Dependency Inversion
- **Clean Code:** Descriptive names, extracted utilities, comprehensive error handling
- **TypeScript Strict Mode:** Full compliance with `exactOptionalPropertyTypes`

### Quality Checks

✅ No TypeScript errors (`pnpm typecheck`)
✅ No linting errors (Biome)
✅ All builds successful
✅ Mobile responsive
✅ Accessibility compliant
✅ Comprehensive error handling

### Next Steps

Phase 7 is complete. Ready to proceed with:
- Phase 8: Dashboard Integration (plan cards, unblocked widget, activity feed)
- Phase 9: Search & Filtering (search work items, filters, persistence)
- Phase 10: Polish & Mobile (responsive layout, loading/error states, accessibility)
