# Task 8.3: Sync Conflict Resolution

## Title

Implement conflict resolution for PlanSyncService

## Description

Implement the conflict resolution methods of the `PlanSyncService` interface. When a pull detects conflicts (both local and remote changes since last sync), the user must explicitly choose which version wins. This task implements the resolution logic.

## Files

- `src/infrastructure/planning/sync/plan-sync.service.impl.ts` (extend)
- `src/infrastructure/planning/sync/plan-sync.service.impl.test.ts` (extend)

## Acceptance Criteria

- [ ] Implements the `resolveConflict` method of `PlanSyncService`
- [ ] `resolveConflict(planId, entityId, resolution)`:
  1. Load Plan from repository
  2. Find the conflicting entity (Epic or WorkItem) by ID
  3. If resolution is `'local'`: keep local state, update SyncMetadata to mark as synced (clears conflict)
  4. If resolution is `'remote'`: overwrite local entity with remote state, update SyncMetadata
  5. Save Plan
  6. Return updated Plan
- [ ] Validates that the entity actually has a conflict before resolving
- [ ] Tests cover both resolution strategies

## Test Cases

```typescript
describe('PlanSyncServiceImpl - conflict resolution', () => {
  it('should apply local resolution (keep local)')
  it('should apply remote resolution (overwrite with remote)')
  it('should update sync metadata after resolution')
  it('should reject resolution for non-conflicting entity')
})
```

## DDD / Clean Architecture / SOLID

- **Application Service**: Coordinates conflict resolution
- **SRP**: Only handles conflict resolution
- **DIP**: Depends on abstractions (repository)
