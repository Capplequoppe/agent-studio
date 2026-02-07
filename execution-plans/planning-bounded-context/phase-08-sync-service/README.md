# Phase 8: Sync Service

## Status: Not Started

## Overview

Implement the bidirectional sync service that coordinates pushing and pulling between local Plans and remote platforms, with conflict detection and resolution. Split into three focused tasks: publish, pull, and conflict resolution.

## Tasks

| Task | File | Description | Status |
|------|------|-------------|--------|
| 8.1 | `01-sync-publish.md` | Publish local changes to remote | Not Started |
| 8.2 | `02-sync-pull.md` | Pull remote changes + full sync orchestration | Not Started |
| 8.3 | `03-sync-conflict-resolution.md` | Conflict resolution (local/remote wins) | Not Started |

## Dependencies

- Phase 3: Application Layer Ports (PlanSyncService interface)
- Phase 4: Persistence Layer
- Phase 7: Remote Providers

## Files Created

- `src/infrastructure/planning/sync/plan-sync.service.impl.ts` + test

## Verification

- Publish pushes local changes to remote with per-entity save (partial failure safe)
- Pull fetches remote changes to local with conflict detection
- Sync publishes then pulls in sequence
- Conflict resolution works for both local and remote wins
- Tests pass with mocked remote providers
