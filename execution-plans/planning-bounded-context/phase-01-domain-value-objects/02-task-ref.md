# Task 1.2: TaskRef Value Object

## Title

Create TaskRef value object for cross-context Task reference

## Description

Implement a `TaskRef` value object in the Planning domain that holds a reference to a Task ID without importing `TaskId` from the Task domain. This maintains bounded context autonomy -- the Planning domain does not depend on Task domain types at the domain layer. The bridge (infrastructure layer) translates between `TaskRef` and `TaskId`.

## Files

- `src/domain/planning/value-objects/task-ref.ts`
- `src/domain/planning/value-objects/task-ref.test.ts`

## Acceptance Criteria

- [ ] Extends `ValueObject<TaskRefProps>` (NOT EntityId -- this is an opaque reference, not our own identity)
- [ ] Properties: `value` (string, the Task's UUID)
- [ ] `TaskRef.create(value: string)` validates non-empty string, returns `Result<TaskRef, ValidationError>`
- [ ] `TaskRef.fromString(value: string)` convenience method
- [ ] `toString()` returns the UUID string
- [ ] Unit tests cover: valid creation, rejection of empty string, equality, toString

## Additional Notes

This value object decouples the Planning domain from the Task domain. The bridge layer (`WorkItemTaskBridgeImpl`) handles the `TaskRef <-> TaskId` translation.

## DDD / Clean Architecture / SOLID

- **Value Object**: Immutable, opaque cross-context reference
- **Bounded Context Autonomy**: Planning domain does not import Task domain types
- **DIP**: Bridge translates between contexts
