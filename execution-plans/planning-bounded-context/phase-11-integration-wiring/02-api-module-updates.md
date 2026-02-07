# Task 11.2: ApiModule Updates

## Title

Update ApiModule with Planning controllers

## Description

Register all Planning API controllers in the ApiModule and import the PlanningModule.

## Files Modified

- `src/api/api.module.ts`

## Acceptance Criteria

- [ ] Import `PlanningModule` (infrastructure) for DI access
- [ ] Register controllers:
  - `PlanController`
  - `PlanEpicsController`
  - `PlanWorkItemsController`
  - `PlanSyncController`
- [ ] All controllers accessible via HTTP
- [ ] Swagger docs include all Planning endpoints

## DDD / Clean Architecture / SOLID

- **Clean Architecture**: API module imports infrastructure for DI
- **OCP**: Module extended without modifying existing controllers
