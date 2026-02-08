# Task 2.3: Plan Aggregate Root

## Title

Create Plan aggregate root for the Planning domain

## Description

Implement the `Plan` aggregate root that owns all Epics and WorkItems. The Plan enforces consistency boundaries including dependency graph invariants (circular dependency detection), epic hierarchy integrity, and coordinated status transitions.

## Files

- `src/domain/planning/plan.aggregate.ts`
- `src/domain/planning/plan.aggregate.test.ts`

## Acceptance Criteria

- [ ] Extends `AggregateRoot<PlanId>` from shared domain
- [ ] **Optimistic concurrency**: Every mutation method increments the aggregate `version`. The repository `save()` must check that the persisted version matches the expected version before writing.
- [ ] Immutable with private constructor and static `create()` method
- [ ] Properties:
  - `id: PlanId`
  - `title: PlanTitle`
  - `description: string`
  - `epics: readonly Epic[]` (flat list, hierarchy via parentEpicRef)
  - `workItems: readonly WorkItem[]`
  - `dependencies: readonly Dependency[]`
  - `remoteRef: RemoteRef | undefined`
  - `syncMetadata: SyncMetadata`
  - `createdAt: Date`
  - `updatedAt: Date`
- [ ] Epic management:
  - `addEpic(epic: Epic)`: add to plan, validate no duplicate ID
  - `updateEpic(epicId: EpicId, updater: (epic: Epic) => Result<Epic, DomainError>)`: update in place
  - `removeEpic(epicId: EpicId)`: remove if no work items reference it
  - `getEpic(epicId: EpicId)`: find by ID
  - `getRootEpics()`: epics with no parent
  - `getChildEpics(epicId: EpicId)`: direct children of an epic
  - `getEpicHierarchy(epicId: EpicId)`: all descendants recursively
- [ ] WorkItem management:
  - `addWorkItem(workItem: WorkItem)`: add to plan, validate epicRef exists
  - `updateWorkItem(workItemId: WorkItemId, updater)`: update in place
  - `removeWorkItem(workItemId: WorkItemId)`: remove + clean up dependencies
  - `getWorkItem(workItemId: WorkItemId)`: find by ID
  - `getWorkItemsByEpic(epicId: EpicId)`: all work items in an epic
  - `getWorkItemByTaskRef(taskRef: TaskRef)`: find by linked task
- [ ] Dependency management:
  - `addDependency(from: WorkItemId, to: WorkItemId)`: add dependency with circular dependency detection
  - `removeDependency(from: WorkItemId, to: WorkItemId)`: remove dependency
  - `getBlockers(workItemId: WorkItemId)`: items blocking this one
  - `getBlockedBy(workItemId: WorkItemId)`: items this one blocks
  - `hasCircularDependency(from: WorkItemId, to: WorkItemId)`: check before adding
- [ ] Circular dependency detection via DFS/BFS on the dependency graph
- [ ] Work item status transitions delegated through the aggregate to enforce invariants
- [ ] `updateDetails(props)`: update plan title, description
- [ ] `linkRemote(remoteRef)`: set remote reference
- [ ] Unit tests cover: epic CRUD, work item CRUD, dependency management, circular dependency detection, hierarchy queries, status transitions through aggregate

## Test Cases

```typescript
describe('Plan', () => {
  describe('epic management')
    it('should add an epic')
    it('should reject duplicate epic ID')
    it('should remove epic without work items')
    it('should reject removing epic with work items')
    it('should return root epics')
    it('should return child epics')
  describe('work item management')
    it('should add a work item to existing epic')
    it('should reject work item for non-existent epic')
    it('should find work item by task ref')
    it('should remove work item and clean up dependencies')
  describe('dependency management')
    it('should add a valid dependency')
    it('should reject circular dependency')
    it('should reject self-dependency')
    it('should detect transitive circular dependency')
    it('should return blockers for a work item')
  describe('hierarchy queries')
    it('should traverse epic hierarchy')
})
```

## Additional Notes

This is the most complex entity in the Planning domain. The Plan is the consistency boundary for all dependency graph invariants. Circular dependency detection uses depth-first search.

## DDD / Clean Architecture / SOLID

- **Aggregate Root**: Single consistency boundary for the entire plan graph
- **Invariant Enforcement**: Circular dependency detection, referential integrity
- **SRP**: Each public method has clear responsibility
- **OCP**: New query methods can be added without modifying existing behavior
