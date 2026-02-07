# Planning Bounded Context - Execution Plan

## Status: Not Started

## Overview

This execution plan introduces a **Planning Bounded Context** to the Agent Identity Manager. It models execution plans as a hierarchy of Epics (phases) and WorkItems (issues), with nested epics, work item dependencies, local markdown representation, and remote sync to GitLab/GitHub.

## Architecture

### New Bounded Context: `src/domain/planning/`

Separate from the Task domain. Connected via a bridge service at the application/infrastructure layer.

### Key Design Decisions

1. **Plan as single Aggregate Root** - owns all Epics and WorkItems for strong consistency (dependency graph invariants enforced atomically). Includes optimistic concurrency control (version check on save).
2. **Flat epic storage with parentEpicRef** - avoids deep nesting; Plan provides query methods for hierarchy traversal
3. **Bridge pattern** - WorkItem spawns a Task via bridge; Task events propagate status back. Bridge sanitizes PlanTitle to valid Name format.
4. **Per-entity SyncMetadata** - granular conflict detection rather than plan-level sync
5. **RemotePlanProvider interface** - abstract port with concrete GitLab/GitHub adapters
6. **TaskRef value object** - Planning domain uses its own `TaskRef` reference to avoid importing `TaskId` from the Task domain (bounded context autonomy)
7. **Feature flag** - `PLANNING_ENABLED` env var to toggle the entire bounded context without code changes

### Event Flow (Identity Integration)

```
WorkItem.start()
  --> Bridge creates Task + emits TaskCreatedEvent(autoStart: true)
  --> TaskEventListener auto-starts Task via TaskExecutorService
  --> Task runs via session/agent (Identity only sees Tasks)
  --> Task completes/fails --> TaskCompletedEvent/TaskFailedEvent
  --> PlanningEventListener catches events
  --> Bridge looks up WorkItem by TaskId, transitions status
  --> Plan saved, optionally synced to remote
```

## Phases

| Phase | Name | Tasks | Description | Status |
|-------|------|-------|-------------|--------|
| 1 | Domain Value Objects | 9 | PlanId, EpicId, WorkItemId, TaskRef, WorkItemStatus, EpicStatus, WorkItemPriority, PlanTitle, RemoteRef, SyncMetadata, Dependency | Done |
| 2 | Domain Entities & Aggregate | 7 | WorkItem entity, Epic entity, Plan aggregate root (with optimistic concurrency), PlanFactory, PlanRepository, domain events | Not Started |
| 3 | Application Layer Ports | 5 | LocalPlanStorage, RemotePlanProvider, PlanSyncService, WorkItemTaskBridge, PlanOrchestratorService | Not Started |
| 4 | Persistence Layer | 4 | PlanDto, PlanMapper, PlanJsonRepository (with version check), persistence module updates | Not Started |
| 5 | Bridge & Event Listener | 5 | WorkItemTaskBridgeImpl (with title sanitization), PlanningEventListener, PlanOrchestratorServiceImpl, walking skeleton test | Not Started |
| 6 | Local Markdown Storage | 2 | MarkdownPlanStorage (with path validation), MarkdownParser | Not Started |
| 7 | Remote Providers | 4 | Config/secrets setup, RemoteProviderRegistry, GitLabPlanProvider, GitHubPlanProvider (with HTTP resilience) | Not Started |
| 8 | Sync Service | 3 | Publish, Pull, Conflict Resolution (with per-entity save for atomicity) | Not Started |
| 9 | Infrastructure Module | 1 | PlanningModule NestJS wiring (with feature flag), DI tokens | Not Started |
| 10 | API Layer | 6 | Controllers, DTOs, Mappers (with path validation on sync endpoints) | Not Started |
| 11 | Integration & Wiring | 2 | AppModule updates, integration tests | Not Started |

## Files to Create (~60+ files)

### Domain Layer
- `src/domain/planning/value-objects/` (11 value objects + tests + index)
- `src/domain/planning/work-item.entity.ts` + test
- `src/domain/planning/epic.entity.ts` + test
- `src/domain/planning/plan.aggregate.ts` + test
- `src/domain/planning/plan.factory.ts` + test
- `src/domain/planning/plan.repository.ts`
- `src/domain/planning/events/` (6 events + index)
- `src/domain/planning/planning.module.ts`

### Application Layer
- `src/application/planning/` (5 port interfaces + index)

### Infrastructure Layer
- `src/infrastructure/persistence/json/dtos/plan.dto.ts`
- `src/infrastructure/persistence/json/mappers/plan.mapper.ts` + test
- `src/infrastructure/persistence/json/plan-json.repository.ts` + test
- `src/infrastructure/planning/planning.constants.ts`
- `src/infrastructure/planning/bridge/work-item-task-bridge.impl.ts` + test
- `src/infrastructure/planning/planning-event.listener.ts` + test
- `src/infrastructure/planning/plan-orchestrator.service.impl.ts` + test
- `src/infrastructure/planning/local/markdown-plan-storage.ts` + test
- `src/infrastructure/planning/local/markdown-parser.ts` + test
- `src/infrastructure/planning/remote/remote-provider-config.ts`
- `src/infrastructure/planning/remote/remote-provider-registry.ts` + test
- `src/infrastructure/planning/remote/gitlab-plan-provider.ts` + test
- `src/infrastructure/planning/remote/github-plan-provider.ts` + test
- `src/infrastructure/planning/sync/plan-sync.service.impl.ts` + test
- `src/infrastructure/planning/planning.module.ts`
- `src/infrastructure/planning/__tests__/walking-skeleton.integration.test.ts`

### API Layer
- `src/api/dto/planning.dto.ts`
- `src/api/mappers/planning.mapper.ts` + test
- `src/api/controllers/plan.controller.ts`
- `src/api/controllers/plan-epics.controller.ts`
- `src/api/controllers/plan-work-items.controller.ts`
- `src/api/controllers/plan-sync.controller.ts`

### Modified Files
- `src/infrastructure/persistence/persistence.constants.ts`
- `src/infrastructure/persistence/persistence.module.ts`
- `src/api/api.module.ts`
- `src/app.module.ts`
- `.env.example`

## Verification Criteria

1. **Unit tests**: Each value object, entity, aggregate, factory, mapper, repository has co-located tests
2. **Build**: `pnpm build` passes with no TypeScript errors
3. **Lint**: `pnpm lint` and `pnpm format` pass
4. **Type check**: `pnpm typecheck` passes
5. **All tests**: `pnpm test` passes
6. **Walking skeleton** (Phase 5): Create plan -> add epic -> add work item -> start -> complete via mocked bridge
7. **Integration test** (Phase 11): Full flow with real event propagation
8. **Markdown round-trip**: Export plan to markdown -> import back -> verify equality
9. **Sync mock test**: Publish/pull with mocked remote providers (per-entity atomicity)

## Review Notes

This plan was reviewed by a 3-expert panel (Systems Architect, DevOps Engineer, Agile Specialist). See `reviews/SUMMARY.md` for the consolidated findings. Key changes applied from the review:

- Consolidated Phase 1 entity ID tasks (Finding 19)
- Added TaskRef value object for bounded context autonomy (Finding 7)
- Added optimistic concurrency control (Finding 5-6)
- Added bridge title sanitization (Finding 1)
- Added walking skeleton integration test after Phase 5 (Finding 4)
- Added config/secrets management as Phase 7 prerequisite (Finding 2)
- Added path validation for filesystem operations (Finding 11)
- Added HTTP client resilience for remote providers (Finding 12)
- Added feature flag for PlanningModule (Finding 15)
- Split sync service into 3 focused tasks with per-entity atomicity (Finding 14, 17)
- Added partial failure handling for bridge and sync (Finding 13, 14)
- Folded barrel index into last value object task (Finding 19)
