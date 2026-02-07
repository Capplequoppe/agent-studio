# Task 10.6: PlanSyncController

## Title

Create PlanSyncController for sync operations

## Description

Implement the controller for Plan synchronization operations with remote platforms.

## Files

- `src/api/controllers/plan-sync.controller.ts`

## Acceptance Criteria

- [ ] `@ApiTags('plans')` and `@Controller('plans/:planId/sync')`
- [ ] Endpoints:
  - `POST /plans/:planId/sync/publish` - Push local changes to remote (body: provider, projectId)
  - `POST /plans/:planId/sync/pull` - Pull remote changes to local (body: provider, projectId)
  - `POST /plans/:planId/sync` - Bidirectional sync (body: provider, projectId)
  - `POST /plans/:planId/sync/resolve` - Resolve conflict (body: entityId, resolution)
  - `POST /plans/:planId/export` - Export plan to local markdown (body: basePath)
  - `POST /plans/:planId/import` - Import plan from local markdown (body: basePath)
- [ ] **Path validation**: The `basePath` parameter in export/import endpoints MUST be validated to prevent path traversal. Reject paths containing `..`, absolute paths, or paths outside the allowed project directory. Return 400 Bad Request for invalid paths.
- [ ] Swagger documentation on all endpoints
- [ ] Returns `SyncResultResponseDto` for sync operations
- [ ] Proper error handling

## DDD / Clean Architecture / SOLID

- **Controller**: Dedicated sync API surface
- **SRP**: Only handles sync HTTP concerns
- **DIP**: Depends on PlanSyncService and LocalPlanStorage abstractions
