# Phase 1: Domain Value Objects

## Status: Done

## Overview

Create all value objects for the Planning bounded context. These are the foundational building blocks that enforce business rules at the type level.

## Tasks

| Task | File | Description | Status |
|------|------|-------------|--------|
| 1.1 | `01-entity-ids.md` | PlanId, EpicId, WorkItemId value objects (consolidated) | Done |
| 1.2 | `02-task-ref.md` | TaskRef cross-context reference value object | Done |
| 1.3 | `03-work-item-status.md` | WorkItemStatus value object | Done |
| 1.4 | `04-epic-status.md` | EpicStatus value object | Done |
| 1.5 | `05-work-item-priority.md` | WorkItemPriority value object | Done |
| 1.6 | `06-plan-title.md` | PlanTitle value object | Done |
| 1.7 | `07-remote-ref.md` | RemoteRef value object | Done |
| 1.8 | `08-sync-metadata.md` | SyncMetadata value object | Done |
| 1.9 | `09-dependency.md` | Dependency value object + barrel index | Done |

## Dependencies

- None (first phase)

## Files Created

- `src/domain/planning/value-objects/plan-id.ts` + test
- `src/domain/planning/value-objects/epic-id.ts` + test
- `src/domain/planning/value-objects/work-item-id.ts` + test
- `src/domain/planning/value-objects/task-ref.ts` + test
- `src/domain/planning/value-objects/work-item-status.ts` + test
- `src/domain/planning/value-objects/epic-status.ts` + test
- `src/domain/planning/value-objects/work-item-priority.ts` + test
- `src/domain/planning/value-objects/plan-title.ts` + test
- `src/domain/planning/value-objects/remote-ref.ts` + test
- `src/domain/planning/value-objects/sync-metadata.ts` + test
- `src/domain/planning/value-objects/dependency.ts` + test
- `src/domain/planning/value-objects/index.ts`

## Verification

- All value object tests pass
- `pnpm typecheck` passes with new files
- `pnpm lint` and `pnpm format` pass
