# Task 1.9: Dependency & Barrel Index Value Object

## Title

Create Dependency value object for the Planning domain

## Description

Implement the `Dependency` value object that represents a directional dependency between two WorkItems. The `fromId` work item is blocked by the `toId` work item. Self-dependencies are rejected.

## Files

- `src/domain/planning/value-objects/dependency.ts`
- `src/domain/planning/value-objects/dependency.test.ts`

## Acceptance Criteria

- [ ] Extends `ValueObject<DependencyProps>`
- [ ] Properties: `fromId` (string - the blocked item), `toId` (string - the blocking item)
- [ ] `Dependency.create(from: WorkItemId, to: WorkItemId)` - validates no self-dependency, returns `Result<Dependency, ValidationError>`
- [ ] `Dependency.reconstitute(fromId: string, toId: string)` - bypass validation for reconstitution from persistence
- [ ] `toString()` returns `fromId -> toId`
- [ ] Unit tests cover: valid creation, self-dependency rejection, reconstitution, equality, toString

## Additional Notes

Circular dependency detection is handled at the Plan aggregate level (not here). This value object only prevents the trivial case of self-dependency.

## Barrel Index

As the final task in Phase 1, also create the barrel `index.ts` file:

- `src/domain/planning/value-objects/index.ts`
- Re-exports all value objects from this phase (PlanId, EpicId, WorkItemId, TaskRef, WorkItemStatus, EpicStatus, WorkItemPriority, PlanTitle, RemoteRef, SyncMetadata, Dependency)
- Re-exports all associated types (WorkItemStatusType, EpicStatusType, WorkItemPriorityType, RemoteProviderType)

## DDD / Clean Architecture / SOLID

- **Value Object**: Immutable, represents a relationship constraint
- **SRP**: Single responsibility - dependency edge representation
- **Domain Logic**: Self-dependency invariant enforced at creation
