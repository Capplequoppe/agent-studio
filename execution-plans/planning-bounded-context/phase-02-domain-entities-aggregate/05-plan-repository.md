# Task 2.5: Plan Repository Interface

## Title

Create PlanRepository interface (port) for the Planning domain

## Description

Define the repository interface for persisting and querying Plan aggregates. This is a domain port that will be implemented by the infrastructure layer.

## Files

- `src/domain/planning/plan.repository.ts`

## Acceptance Criteria

- [ ] Interface definition:
  ```typescript
  interface PlanRepository {
    findById(id: PlanId): Promise<Plan | null>;
    findAll(): Promise<Plan[]>;
    save(plan: Plan): Promise<void>;
    delete(id: PlanId): Promise<void>;
    findByWorkItemTaskRef(taskRef: TaskRef): Promise<Plan | null>;
  }
  ```
- [ ] `findByWorkItemTaskRef` enables the bridge to find plans when task events arrive
- [ ] No implementation (pure interface / port)

## DDD / Clean Architecture / SOLID

- **Repository Pattern**: Abstract persistence behind interface
- **DIP**: Domain depends on abstraction, not implementation
- **Port**: Part of the hexagonal architecture boundary
