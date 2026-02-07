# Task 3.6: Application Layer Index

## Title

Create barrel export file for Planning application layer

## Description

Create the `index.ts` barrel file that re-exports all application-layer port interfaces.

## Files

- `src/application/planning/index.ts`

## Acceptance Criteria

- [ ] Exports all 5 interfaces and their associated types:
  - `WorkItemTaskBridge`
  - `PlanOrchestratorService`, `CreatePlanInput`, `AddEpicInput`, `UpdateEpicInput`, `AddWorkItemInput`, `UpdateWorkItemInput`
  - `LocalPlanStorage`
  - `RemotePlanProvider`, `EpicRemoteData`, `WorkItemRemoteData`
  - `PlanSyncService`, `SyncConflict`, `SyncResult`

## DDD / Clean Architecture / SOLID

- **Clean Code**: Barrel files simplify imports
