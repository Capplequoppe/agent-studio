# Task 9.1: PlanningModule

## Title

Create PlanningModule NestJS infrastructure module

## Description

Wire together all Planning infrastructure services in a NestJS module. This module imports required dependencies and provides all planning-related services via DI tokens.

## Files

- `src/infrastructure/planning/planning.module.ts`

## Acceptance Criteria

- [x] NestJS `@Module` decorator
- [x] Imports:
  - `PersistenceModule` (for PLAN_REPOSITORY)
  - `TaskModule` (for TASK_EXECUTOR_SERVICE)
  - `AppConfigModule` (for RemoteProviderConfigService)
- [x] Providers:
  - `WORK_ITEM_TASK_BRIDGE` -> `WorkItemTaskBridgeImpl`
  - `PLAN_ORCHESTRATOR_SERVICE` -> `PlanOrchestratorServiceImpl`
  - `LOCAL_PLAN_STORAGE` -> `MarkdownPlanStorage`
  - `PLAN_SYNC_SERVICE` -> `PlanSyncServiceImpl`
  - `REMOTE_PROVIDER_REGISTRY` -> `RemoteProviderRegistry`
  - `GitLabPlanProvider` (registered with registry)
  - `GitHubPlanProvider` (registered with registry)
  - `PlanningEventListener` (event subscriber)
- [x] Exports:
  - `PLAN_ORCHESTRATOR_SERVICE`
  - `LOCAL_PLAN_STORAGE`
  - `PLAN_SYNC_SERVICE`
  - `REMOTE_PROVIDER_REGISTRY`
- [x] Provider registration factory for registering providers with registry on module init

## Additional Notes

The remote providers should be conditionally registered based on environment variables (e.g., `GITLAB_TOKEN`, `GITHUB_TOKEN`) via `RemoteProviderConfig` from Task 7.0. If no token is configured, the provider is simply not registered in the registry.

**Feature flag**: The entire PlanningModule should be conditionally activated via an environment variable `PLANNING_ENABLED=true` (default: `true`). When set to `false`, the module is not loaded and no Planning-related providers or controllers are registered. This enables safe rollback without code changes.

## DDD / Clean Architecture / SOLID

- **Module Pattern**: NestJS module as composition root for the bounded context
- **DIP**: All services registered via DI tokens
- **OCP**: New providers can be added without modifying existing wiring
