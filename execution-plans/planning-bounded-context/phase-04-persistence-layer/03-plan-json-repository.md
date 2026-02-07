# Task 4.3: PlanJsonRepository

## Title

Create PlanJsonRepository implementing PlanRepository

## Description

Implement the JSON file-based repository for Plan aggregates, extending `BaseJsonRepository<PlanDto>` and implementing the `PlanRepository` domain interface.

## Files

- `src/infrastructure/persistence/json/plan-json.repository.ts`
- `src/infrastructure/persistence/json/plan-json.repository.test.ts`

## Acceptance Criteria

- [ ] Extends `BaseJsonRepository<PlanDto>`
- [ ] Implements `PlanRepository` interface
- [ ] `findById(id: PlanId)` - find plan by ID
- [ ] `findAll()` - return all plans
- [ ] `save(plan: Plan)` - save/update plan with **optimistic concurrency check**: compare the Plan's `version` against the persisted version and reject stale writes with a `ConcurrentModificationError`
- [ ] `delete(id: PlanId)` - delete plan
- [ ] `findByWorkItemTaskRef(taskId: TaskId)` - find plan containing a work item linked to given task ID
- [ ] Uses `planToDto` / `dtoToPlan` mapper functions
- [ ] Throws `MappingError` on invalid data reconstitution
- [ ] Tests use temporary directory (same pattern as `task-json.repository.test.ts`)

## Test Cases

```typescript
describe('PlanJsonRepository', () => {
  describe('save and findById')
  describe('findAll')
  describe('findByWorkItemTaskRef')
  describe('delete')
  describe('update existing plan')
})
```

## DDD / Clean Architecture / SOLID

- **Repository Pattern**: Concrete implementation of domain port
- **DIP**: Implements domain interface
- **SRP**: Only handles Plan persistence
