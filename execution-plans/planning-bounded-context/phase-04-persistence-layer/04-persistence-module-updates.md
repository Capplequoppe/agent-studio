# Task 4.4: Persistence Module Updates

## Title

Update persistence constants and module with Plan repository

## Description

Add the `PLAN_REPOSITORY` DI token and wire up `PlanJsonRepository` in the `PersistenceModule`.

## Files Modified

- `src/infrastructure/persistence/persistence.constants.ts`
- `src/infrastructure/persistence/persistence.module.ts`

## Acceptance Criteria

- [ ] Add `PLAN_REPOSITORY = Symbol('PLAN_REPOSITORY')` to persistence constants
- [ ] Add `PlanJsonRepository` provider in `PersistenceModule`:
  ```typescript
  {
    provide: PLAN_REPOSITORY,
    useFactory: () => new PlanJsonRepository('.data/plans.json'),
  }
  ```
  **Note**: Repository constructor takes a single `basePath` argument and internally calls `super(basePath, 'plans.json')`, matching the existing pattern used by all other repositories.
- [ ] Export `PLAN_REPOSITORY` from module
- [ ] Existing tests still pass

## DDD / Clean Architecture / SOLID

- **DIP**: Repository injected via DI token
- **OCP**: Module extended without modifying existing providers
