# Task 10.3: PlanController

## Title

Create PlanController for Plan CRUD operations

## Description

Implement the main REST controller for Plan CRUD operations. Follows the pattern of `TaskController`.

## Files

- `src/api/controllers/plan.controller.ts`

## Acceptance Criteria

- [ ] `@ApiTags('plans')` and `@Controller('plans')`
- [ ] Endpoints:
  - `GET /plans` - List all plans
  - `GET /plans/:id` - Get plan by ID (includes nested epics and work items)
  - `POST /plans` - Create new plan
  - `PUT /plans/:id` - Update plan details
  - `DELETE /plans/:id` - Delete plan
- [ ] Injects `PLAN_ORCHESTRATOR_SERVICE`
- [ ] Swagger documentation on all endpoints
- [ ] Error handling: maps `DomainError` to appropriate HTTP status codes
- [ ] Uses planning mapper for response conversion

## API Design

```
GET    /plans              -> PlanResponseDto[]
GET    /plans/:id          -> PlanResponseDto
POST   /plans              -> PlanResponseDto (201)
PUT    /plans/:id          -> PlanResponseDto
DELETE /plans/:id          -> 204 No Content
```

## DDD / Clean Architecture / SOLID

- **Controller**: Thin HTTP adapter
- **SRP**: Only handles HTTP concerns, delegates to orchestrator
- **DIP**: Depends on PlanOrchestratorService abstraction
