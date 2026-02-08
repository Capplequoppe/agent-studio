# Task 2.1: WorkItem Entity

## Title

Create WorkItem entity for the Planning domain

## Description

Implement the `WorkItem` entity that represents an individual work item (issue) within a Plan. WorkItems belong to an Epic and can have dependencies on other WorkItems. They track their own status, priority, and optional references to remote platforms and tasks.

## Files

- `src/domain/planning/work-item.entity.ts`
- `src/domain/planning/work-item.entity.test.ts`

## Acceptance Criteria

- [ ] Extends `Entity<WorkItemId>` from shared domain
- [ ] Immutable with private constructor and static `create()` method
- [ ] Properties:
  - `id: WorkItemId`
  - `title: PlanTitle`
  - `description: string` (free-form markdown content)
  - `status: WorkItemStatus`
  - `priority: WorkItemPriority`
  - `epicRef: EpicId` (required - which epic this belongs to)
  - `taskRef: TaskRef | undefined` (linked Task when started via bridge -- uses Planning-domain `TaskRef` value object, NOT `TaskId` from Task domain, to avoid cross-context coupling)
  - `remoteRef: RemoteRef | undefined` (linked remote issue)
  - `syncMetadata: SyncMetadata`
  - `acceptanceCriteria: string[]`
  - `createdAt: Date`
  - `updatedAt: Date`
- [ ] Behavior methods (return new WorkItem via Result):
  - `markReady()`: draft -> ready
  - `start(taskRef: TaskRef)`: ready -> in_progress, sets taskRef
  - `complete()`: in_progress -> completed
  - `fail()`: in_progress -> failed
  - `block()`: draft/ready -> blocked
  - `unblock()`: blocked -> ready
  - `cancel()`: non-terminal -> cancelled
  - `updateDetails(props)`: update title, description, priority, acceptance criteria (only when draft/ready)
  - `linkRemote(remoteRef: RemoteRef)`: set remote reference
  - `updateSyncMetadata(metadata: SyncMetadata)`: update sync state
- [ ] Business rules enforced via status transition guards
- [ ] Unit tests cover all transitions, rejection of invalid transitions, property access

## Test Cases

```typescript
describe('WorkItem', () => {
  describe('create') // valid creation
  describe('markReady') // draft -> ready, reject from other states
  describe('start') // ready -> in_progress with taskRef
  describe('complete') // in_progress -> completed
  describe('fail') // in_progress -> failed
  describe('block') // draft/ready -> blocked
  describe('unblock') // blocked -> ready
  describe('cancel') // non-terminal -> cancelled
  describe('updateDetails') // only when draft/ready
  describe('linkRemote') // set remote ref
})
```

## DDD / Clean Architecture / SOLID

- **Entity**: Identity-based equality, rich behavior
- **SRP**: Manages work item lifecycle
- **OCP**: New transitions can be added
- **Immutability**: All mutations return new instances
