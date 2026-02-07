# Task 1.1: Entity ID Value Objects

## Title

Create PlanId, EpicId, and WorkItemId value objects for the Planning domain

## Description

Implement three ID value objects following the existing `EntityId` pattern used by `TaskId`, `IdentityId`, etc. These are UUID v4 identifiers for Plan (aggregate root), Epic, and WorkItem entities.

**Note**: These three tasks were consolidated from separate tasks (originally 1.1, 1.2, 1.3) since they follow an identical pattern.

## Files

- `src/domain/planning/value-objects/plan-id.ts` + `plan-id.test.ts`
- `src/domain/planning/value-objects/epic-id.ts` + `epic-id.test.ts`
- `src/domain/planning/value-objects/work-item-id.ts` + `work-item-id.test.ts`

## Acceptance Criteria

For each ID (PlanId, EpicId, WorkItemId):
- [ ] Extends `EntityId<string>` from shared domain
- [ ] `{Id}.create(value: string)` validates UUID v4 format, returns `Result<{Id}, InvalidIdError>`
- [ ] `{Id}.generate()` creates a new random UUID v4
- [ ] Equality works via `equals()` method
- [ ] `toString()` returns the UUID string
- [ ] Unit tests cover: valid creation, rejection of empty/invalid strings, generation, equality (same and different values), toString

## Test Cases

```typescript
// Same pattern for PlanId, EpicId, WorkItemId
describe('{Id}', () => {
  it('should create valid UUID')
  it('should reject empty string')
  it('should reject non-UUID format')
  it('should generate valid UUID v4')
  it('should generate unique IDs')
  it('should return true for same ID value')
  it('should return false for different ID values')
})
```

## Additional Notes

Follow the exact pattern from `src/domain/task/value-objects/task-id.ts`.

## DDD / Clean Architecture / SOLID

- **Value Object**: Immutable, equality by value
- **SRP**: Single responsibility - UUID identity validation
- **DIP**: Depends on shared `EntityId` abstraction
