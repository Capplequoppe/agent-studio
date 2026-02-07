# Task 2.2: Epic Entity

## Title

Create Epic entity for the Planning domain

## Description

Implement the `Epic` entity that represents a phase or grouping of WorkItems within a Plan. Epics can be nested (via parentEpicRef) and track their own status and optional remote reference.

## Files

- `src/domain/planning/epic.entity.ts`
- `src/domain/planning/epic.entity.test.ts`

## Acceptance Criteria

- [ ] Extends `Entity<EpicId>` from shared domain
- [ ] Immutable with private constructor and static `create()` method
- [ ] Properties:
  - `id: EpicId`
  - `title: PlanTitle`
  - `description: string`
  - `status: EpicStatus`
  - `order: number` (position within parent)
  - `parentEpicRef: EpicId | undefined` (for nested epics)
  - `remoteRef: RemoteRef | undefined`
  - `syncMetadata: SyncMetadata`
  - `createdAt: Date`
  - `updatedAt: Date`
- [ ] Behavior methods (return new Epic via Result):
  - `activate()`: draft -> active
  - `complete()`: active -> completed
  - `cancel()`: non-terminal -> cancelled
  - `updateDetails(props)`: update title, description, order (only when draft)
  - `linkRemote(remoteRef: RemoteRef)`: set remote reference
  - `updateSyncMetadata(metadata: SyncMetadata)`: update sync state
- [ ] Business rules enforced via status transition guards
- [ ] Unit tests cover all transitions and property access

## Test Cases

```typescript
describe('Epic', () => {
  describe('create') // valid creation with/without parent
  describe('activate') // draft -> active
  describe('complete') // active -> completed
  describe('cancel') // non-terminal -> cancelled
  describe('updateDetails') // only when draft
  describe('linkRemote') // set remote ref
})
```

## DDD / Clean Architecture / SOLID

- **Entity**: Identity-based equality, rich behavior
- **Flat storage with parentEpicRef**: Avoids deep nesting complexity
- **SRP**: Manages epic lifecycle
