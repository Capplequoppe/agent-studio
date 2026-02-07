# Task 10.5: PlanWorkItemsController

## Title

Create PlanWorkItemsController for work item management

## Description

Implement the nested resource controller for managing WorkItems within a Plan.

## Files

- `src/api/controllers/plan-work-items.controller.ts`

## Acceptance Criteria

- [ ] `@ApiTags('plans')` and `@Controller('plans/:planId/work-items')`
- [ ] Endpoints:
  - `GET /plans/:planId/work-items` - List work items (optional epicId filter)
  - `GET /plans/:planId/work-items/:workItemId` - Get specific work item
  - `POST /plans/:planId/work-items` - Add work item to plan
  - `PUT /plans/:planId/work-items/:workItemId` - Update work item
  - `DELETE /plans/:planId/work-items/:workItemId` - Remove work item
  - `POST /plans/:planId/work-items/:workItemId/ready` - Mark as ready
  - `POST /plans/:planId/work-items/:workItemId/start` - Start work item (body: identityId)
  - `POST /plans/:planId/work-items/:workItemId/cancel` - Cancel work item
  - `POST /plans/:planId/dependencies` - Add dependency
  - `DELETE /plans/:planId/dependencies` - Remove dependency (body: from, to)
- [ ] Swagger documentation on all endpoints
- [ ] Proper error handling and response mapping

## DDD / Clean Architecture / SOLID

- **Controller**: Nested resource pattern for plan -> work item hierarchy
- **SRP**: Only handles work item HTTP concerns
