# Task 5.1: Planning Constants

## Title

Create DI tokens for planning infrastructure

## Description

Define the dependency injection tokens (Symbols) used throughout the planning infrastructure layer.

## Files

- `src/infrastructure/planning/planning.constants.ts`

## Acceptance Criteria

- [ ] Export DI tokens:
  ```typescript
  export const WORK_ITEM_TASK_BRIDGE = Symbol('WORK_ITEM_TASK_BRIDGE');
  export const PLAN_ORCHESTRATOR_SERVICE = Symbol('PLAN_ORCHESTRATOR_SERVICE');
  export const LOCAL_PLAN_STORAGE = Symbol('LOCAL_PLAN_STORAGE');
  export const PLAN_SYNC_SERVICE = Symbol('PLAN_SYNC_SERVICE');
  export const REMOTE_PROVIDER_REGISTRY = Symbol('REMOTE_PROVIDER_REGISTRY');
  ```

## DDD / Clean Architecture / SOLID

- **DIP**: Symbols enable loose coupling via DI container
