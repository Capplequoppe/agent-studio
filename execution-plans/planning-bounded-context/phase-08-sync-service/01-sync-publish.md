# Task 8.1: Sync Publish Service

## Title

Implement publish-to-remote functionality for PlanSyncService

## Description

Implement the publish half of the `PlanSyncService` interface. Handles pushing local Plan changes (epics and work items) to a remote platform. Uses per-entity SyncMetadata to detect which entities have local changes that need publishing. Saves each entity's sync state individually to avoid partial failure leaving the entire plan in an inconsistent state.

## Files

- `src/infrastructure/planning/sync/plan-sync.service.impl.ts`
- `src/infrastructure/planning/sync/plan-sync.service.impl.test.ts`

## Acceptance Criteria

- [x] Implements the `publishToRemote` method of `PlanSyncService`
- [x] Injectable NestJS service
- [x] Dependencies: PlanRepository, RemoteProviderRegistry, EventEmitter2
- [x] `publishToRemote(planId, provider, projectId)`:
  1. Load Plan from repository
  2. Get provider from registry
  3. For each Epic with local changes (`SyncMetadata.hasLocalChanges`): publish to remote, update RemoteRef and SyncMetadata
  4. For each WorkItem with local changes: publish to remote, update RemoteRef and SyncMetadata
  5. **Per-entity save**: After each entity is published, update its SyncMetadata and save the Plan. This prevents partial failure from losing sync state for already-published entities.
  6. Emit PlanSyncedEvent
  7. Return SyncResult with counts (published, pulled, conflicts)
- [x] **Partial failure handling**: If publishing an entity fails, log the error, increment the failed count, and continue with remaining entities. Do not abort the entire publish operation.
- [x] Tests with mocked remote providers

## Test Cases

```typescript
describe('PlanSyncServiceImpl - publish', () => {
  it('should publish new epics and work items')
  it('should only publish entities with local changes')
  it('should update sync metadata after publish')
  it('should continue publishing after individual entity failure')
  it('should return failed count for failed entities')
  it('should emit PlanSyncedEvent after publish')
})
```

## DDD / Clean Architecture / SOLID

- **Application Service**: Coordinates publish between local and remote
- **SRP**: Only handles publish direction
- **Strategy Pattern**: Uses RemoteProviderRegistry for provider selection
- **DIP**: Depends on abstractions (repository, provider registry)
