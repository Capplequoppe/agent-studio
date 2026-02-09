# Task 4.1: Create Dependency Query Endpoints

## Status
📋 **Not Started**

## Description

Add REST API endpoints to PlanController for querying dependency information. These endpoints expose the dependency tracking capabilities to HTTP clients and enable integration with frontend applications.

## Acceptance Criteria

- [ ] `GET /api/plans/:planId/unblocked-items` endpoint added
  - Returns array of unblocked work items
  - Maps domain WorkItem to WorkItemResponseDto
  - Returns 404 if plan not found
- [ ] `GET /api/plans/:planId/dependency-graph` endpoint added
  - Returns dependency graph structure
  - Maps DependencyGraph to DependencyGraphResponseDto
  - Returns 404 if plan not found
- [ ] `GET /api/plans/:planId/work-items/:workItemId/blocked` endpoint added
  - Returns boolean indicating if work item is blocked
  - Returns 404 if plan or work item not found
- [ ] `GET /api/plans/:planId/work-items/:workItemId/blockers` endpoint added
  - Returns array of transitive blocker work items
  - Maps to WorkItemResponseDto array
  - Returns 404 if plan or work item not found
- [ ] All endpoints have Swagger documentation
- [ ] Integration tests for all endpoints
- [ ] Error responses follow consistent format
- [ ] Status codes: 200 (success), 404 (not found), 500 (server error)

## API Response Examples

### GET /api/plans/:planId/unblocked-items
```json
{
  "items": [
    {
      "id": "wi-001",
      "title": "Setup",
      "status": "completed",
      "description": "...",
      "metadata": {...}
    },
    {
      "id": "wi-002",
      "title": "Implementation",
      "status": "in-progress",
      "description": "...",
      "metadata": {...}
    }
  ]
}
```

### GET /api/plans/:planId/dependency-graph
```json
{
  "nodes": [
    {
      "workItemId": "wi-001",
      "title": "Setup",
      "status": "completed",
      "isBlocked": false
    },
    {
      "workItemId": "wi-002",
      "title": "Implementation",
      "status": "in-progress",
      "isBlocked": false
    }
  ],
  "edges": [
    {
      "fromId": "wi-001",
      "toId": "wi-002"
    }
  ]
}
```

### GET /api/plans/:planId/work-items/:workItemId/blocked
```json
{
  "isBlocked": true,
  "blockerCount": 2
}
```

### GET /api/plans/:planId/work-items/:workItemId/blockers
```json
{
  "blockers": [
    {
      "id": "wi-001",
      "title": "Setup",
      "status": "in-progress",
      "description": "...",
      "metadata": {...}
    }
  ]
}
```

## Test Cases

### Test: GET /api/plans/:planId/unblocked-items
1. **Given** plan with unblocked items
   - **When** GET request
   - **Then** returns 200 with work item array

2. **Given** plan not found
   - **When** GET request
   - **Then** returns 404 with error message

### Test: GET /api/plans/:planId/dependency-graph
1. **Given** plan with dependencies
   - **When** GET request
   - **Then** returns 200 with graph structure

2. **Given** plan not found
   - **When** GET request
   - **Then** returns 404 with error message

### Test: GET /api/plans/:planId/work-items/:workItemId/blocked
1. **Given** blocked work item
   - **When** GET request
   - **Then** returns 200 with isBlocked: true

2. **Given** unblocked work item
   - **When** GET request
   - **Then** returns 200 with isBlocked: false

3. **Given** plan or work item not found
   - **When** GET request
   - **Then** returns 404 with error message

### Test: GET /api/plans/:planId/work-items/:workItemId/blockers
1. **Given** work item with transitive blockers
   - **When** GET request
   - **Then** returns 200 with blocker array

2. **Given** work item with no blockers
   - **When** GET request
   - **Then** returns 200 with empty array

3. **Given** plan or work item not found
   - **When** GET request
   - **Then** returns 404 with error message

## Files to Modify

- `/src/api/planning/controllers/plan.controller.ts`
- `/src/api/planning/controllers/plan.controller.test.ts` (or integration test file)

## Files to Create

- Integration test file if not already exists

## Additional Notes

- Inject IDependencyQueryService using injection token from Phase 3
- Use existing mapper patterns from PlanController
- Leverage DTOs from Task 4.2 (create DTOs first or in parallel)
- Follow NestJS conventions: @Get(), @Param(), @ApiOperation(), @ApiResponse()
- Use plainToInstance from class-transformer for response serialization
- Error handling: catch domain errors and map to appropriate HTTP status codes
- Plan ID and Work Item ID validation handled by NestJS pipes
- Integration tests should use test database/repository
- Consider pagination for large result sets (future enhancement)

## How This Contributes to the Overall Plan

These endpoints:
- Expose dependency tracking to frontend applications
- Enable programmatic access to blocking status
- Support workflow automation tools
- Provide API for custom integrations

Without these endpoints, dependency tracking would only be accessible through markdown export or direct database access.

## DDD, Clean Architecture, Clean Code, SOLID Principles

### Domain-Driven Design
- **API Layer**: Translates HTTP to domain operations
- **Anti-Corruption Layer**: Maps between API and domain models

### Clean Architecture
- **Dependency Flow**: Controller depends on application service interface
- **Separation of Concerns**: HTTP concerns isolated in controller layer
- **Testability**: Can test with mocked dependency query service

### Clean Code
- **RESTful URLs**: Clear, predictable endpoint structure
- **Consistent Responses**: All endpoints follow same response format
- **Error Handling**: Clear error messages for debugging

### SOLID Principles
- **Single Responsibility**: Each endpoint has one clear purpose
- **Open/Closed**: New endpoints can be added without modifying existing ones
- **Dependency Inversion**: Controller depends on IDependencyQueryService interface
