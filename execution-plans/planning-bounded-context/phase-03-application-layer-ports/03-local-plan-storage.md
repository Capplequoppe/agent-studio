# Task 3.3: LocalPlanStorage Interface

## Title

Create LocalPlanStorage port interface

## Description

Define the interface for storing and loading Plans as local markdown files, compatible with the execution-plans skill format.

## Files

- `src/application/planning/local-plan-storage.ts`

## Acceptance Criteria

- [ ] Interface definition:
  ```typescript
  interface LocalPlanStorage {
    save(plan: Plan, basePath: string): Promise<void>;
    load(basePath: string): Promise<Result<Plan, DomainError>>;
    exists(basePath: string): Promise<boolean>;
    delete(basePath: string): Promise<void>;
  }
  ```
- [ ] `save` writes the plan as a markdown directory tree
- [ ] `load` reads a markdown directory tree back into a Plan aggregate
- [ ] `basePath` is the root directory for the plan (e.g., `docs/execution-plans/my-plan/`)

## DDD / Clean Architecture / SOLID

- **Port**: Abstraction for local file storage
- **DIP**: Domain doesn't know about markdown format
- **ISP**: Focused on local storage operations
