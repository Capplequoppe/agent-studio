# Phase 7: Sync & Import/Export (REVISED)

## Status: Not Started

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

1. **01-sync-configuration.md** - Sync settings panel with provider and project selection
2. **02-publish-pull-ui.md** - Publish and pull actions with progress indicators
3. **03-conflict-resolution.md** - Conflict detection and resolution modal
4. **04-markdown-export.md** - Export plan to markdown with path selection
5. **05-markdown-import.md** - Import plan from markdown directory with validation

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
- [ ] Sync panel accessible from plan detail page
- [ ] Provider dropdown (GitLab, GitHub)
- [ ] Project ID input field with validation
- [ ] "Test Connection" button validates credentials
- [ ] Settings persist per plan (stored in Plan entity remoteRef)

**Publish:**
- [ ] "Publish to Remote" button triggers sync action
- [ ] Progress indicator shows publishing status
- [ ] Success notification with remote URL
- [ ] Error notification with details
- [ ] Optimistic UI updates remoteRef

**Pull:**
- [ ] "Pull from Remote" button triggers pull action
- [ ] Progress indicator shows pulling status
- [ ] Success notification with changes summary
- [ ] Conflict notification if detected (opens conflict modal)
- [ ] Plan updates with remote changes

**Conflict Resolution:**
- [ ] Conflict modal lists conflicting entities (epics, work items)
- [ ] Each conflict shows local vs. remote changes side-by-side
- [ ] Resolution options: "Keep Local", "Use Remote", "Cancel"
- [ ] Resolve button applies selected resolution
- [ ] After resolving, pull completes successfully

**Export (Web App):**
- [ ] "Export to Markdown" button opens modal
- [ ] Filename input (default: `[plan-name].zip`)
- [ ] Export button downloads ZIP file
- [ ] Success notification with filename

**Export (Desktop App):**
- [ ] "Export to Markdown" button opens modal
- [ ] Path input with browse button
- [ ] Backend validates path (NOT client-side)
- [ ] Export button writes to filesystem
- [ ] Success notification with path

**Import (Web App):**
- [ ] "Import from Markdown" button opens modal
- [ ] File input for ZIP upload
- [ ] ZIP validation (format, size limit)
- [ ] Preview shows plan title, epic count, work item count
- [ ] Import button creates new plan
- [ ] Success notification with new plan ID

**Import (Desktop App):**
- [ ] "Import from Markdown" button opens modal
- [ ] Path input with browse button
- [ ] Backend validates path and structure (NOT client-side)
- [ ] Preview shows plan title, epic count, work item count
- [ ] Import button creates new plan
- [ ] Success notification with new plan ID

**General:**
- [ ] All actions have loading states
- [ ] Error handling with user-friendly messages
- [ ] Mobile responsive modals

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
