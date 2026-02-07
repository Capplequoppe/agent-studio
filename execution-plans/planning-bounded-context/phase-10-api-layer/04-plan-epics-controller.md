# Task 10.4: PlanEpicsController

## Title

Create PlanEpicsController for epic management

## Description

Implement the nested resource controller for managing Epics within a Plan.

## Files

- `src/api/controllers/plan-epics.controller.ts`

## Acceptance Criteria

- [ ] `@ApiTags('plans')` and `@Controller('plans/:planId/epics')`
- [ ] Endpoints:
  - `GET /plans/:planId/epics` - List epics in plan
  - `GET /plans/:planId/epics/:epicId` - Get specific epic
  - `POST /plans/:planId/epics` - Add epic to plan
  - `PUT /plans/:planId/epics/:epicId` - Update epic
  - `DELETE /plans/:planId/epics/:epicId` - Remove epic
  - `POST /plans/:planId/epics/:epicId/activate` - Activate epic
  - `POST /plans/:planId/epics/:epicId/complete` - Complete epic
  - `POST /plans/:planId/epics/:epicId/cancel` - Cancel epic
- [ ] Swagger documentation on all endpoints
- [ ] Proper error handling and response mapping

## DDD / Clean Architecture / SOLID

- **Controller**: Nested resource pattern for plan -> epic hierarchy
- **SRP**: Only handles epic HTTP concerns
