# Task 8.2: Sync Pull Service

## Title

Implement pull-from-remote functionality for PlanSyncService

## Description

Implement the pull half of the `PlanSyncService` interface. Handles fetching remote changes and applying non-conflicting updates to the local Plan. Uses per-entity SyncMetadata for granular conflict detection. Conflicts are collected for manual resolution rather than automatically overwritten.

## Files

- `src/infrastructure/planning/sync/plan-sync.service.impl.ts` (extend)
- `src/infrastructure/planning/sync/plan-sync.service.impl.test.ts` (extend)

## Acceptance Criteria

- [ ] Implements the `pullFromRemote` method of `PlanSyncService`
- [ ] `pullFromRemote(planId, provider, projectId)`:
  1. Load Plan and provider
  2. For each entity with RemoteRef: fetch current state from remote
  3. Compare SyncMetadata to detect conflicts (`hasConflict`)
  4. Apply non-conflicting remote changes to local Plan entities
  5. Collect conflicts for manual resolution (return in SyncResult)
  6. **Per-entity save**: Save Plan after each batch of non-conflicting updates to avoid losing applied changes on later failure
  7. Return SyncResult with counts (updated, conflicted, unchanged)
- [ ] `sync(planId, provider, projectId)`:
  1. Publish local changes first (delegates to `publishToRemote`)
  2. Pull remote changes (delegates to `pullFromRemote`)
  3. Return combined SyncResult
- [ ] Tests with mocked remote providers

## Test Cases

```typescript
describe('PlanSyncServiceImpl - pull', () => {
  it('should pull remote changes')
  it('should detect conflicts when both sides modified')
  it('should apply non-conflicting changes')
  it('should not overwrite conflicting entities')
  it('should return conflict details in SyncResult')
  describe('sync')
    it('should publish then pull')
    it('should return combined results')
})
```

## DDD / Clean Architecture / SOLID

- **Application Service**: Coordinates pull between remote and local
- **SRP**: Only handles pull direction + full sync orchestration
- **DIP**: Depends on abstractions (repository, provider registry)
