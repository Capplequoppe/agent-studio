# Task 2.4: Plan Factory

## Title

Create PlanFactory for the Planning domain

## Description

Implement factory functions for creating and reconstituting Plan aggregates from raw input data, following the pattern established by `createTask()` in the Task domain.

## Files

- `src/domain/planning/plan.factory.ts`
- `src/domain/planning/plan.factory.test.ts`

## Acceptance Criteria

- [ ] `createPlan(input: CreatePlanInput)` function:
  - Accepts raw input: `{ id?: string, title: string, description: string }`
  - Validates and creates value objects (PlanId, PlanTitle)
  - Returns `Result<Plan, DomainError>`
  - Creates plan with empty epics, workItems, dependencies
  - Sets SyncMetadata.empty() and current timestamp
- [ ] `reconstitutePlan(props: PlanProps)` function:
  - Accepts full plan props for reconstitution from persistence
  - Returns `Result<Plan, DomainError>`
  - Bypasses creation validation (trusts persisted data)
- [ ] Unit tests cover: valid creation, validation failures, reconstitution

## Test Cases

```typescript
describe('PlanFactory', () => {
  describe('createPlan')
    it('should create a valid plan')
    it('should reject invalid title')
    it('should generate ID if not provided')
  describe('reconstitutePlan')
    it('should reconstitute from full props')
})
```

## DDD / Clean Architecture / SOLID

- **Factory Pattern**: Encapsulates complex creation logic
- **SRP**: Separation of creation from entity behavior
- **DIP**: Factory depends on value object abstractions
