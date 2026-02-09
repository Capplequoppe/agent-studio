# Task 3.1: Implement Dependency Query Service

## Status
📋 **Not Started**

## Description

Create a concrete implementation of the IDependencyQueryService port that delegates to the PlanOrchestrator. This adapter provides infrastructure-layer access to dependency queries and will be injected into API controllers.

## Acceptance Criteria

- [ ] `DependencyQueryService` class created in `/src/infrastructure/planning/services/`
  - Implements IDependencyQueryService interface
  - Constructor injects PlanOrchestrator
  - All interface methods delegate to orchestrator
- [ ] Service registered in PlanningModule providers
  - Use injection token for IDependencyQueryService
  - Bind to DependencyQueryService implementation
- [ ] Injection token defined in `/src/infrastructure/planning/constants.ts`
- [ ] All methods have unit tests with mocked orchestrator
- [ ] Integration test validates end-to-end query flow
- [ ] Service exported from infrastructure planning module

## Test Cases

### Test: getUnblockedWorkItems()
1. **Given** orchestrator returns unblocked items
   - **When** service.getUnblockedWorkItems(planId)
   - **Then** delegates to orchestrator and returns result

2. **Given** orchestrator returns error
   - **When** service.getUnblockedWorkItems(planId)
   - **Then** returns error from orchestrator

### Test: getDependencyGraph()
1. **Given** orchestrator returns dependency graph
   - **When** service.getDependencyGraph(planId)
   - **Then** delegates to orchestrator and returns result

### Test: isWorkItemBlocked()
1. **Given** orchestrator returns blocked status
   - **When** service.isWorkItemBlocked(planId, workItemId)
   - **Then** delegates to orchestrator and returns result

### Test: getTransitiveBlockers()
1. **Given** orchestrator returns transitive blockers
   - **When** service.getTransitiveBlockers(planId, workItemId)
   - **Then** delegates to orchestrator and returns result

### Integration Test: end-to-end query
1. **Given** real plan with dependencies in repository
   - **When** service queries through full stack
   - **Then** returns correct dependency information

## Files to Create

- `/src/infrastructure/planning/services/dependency-query.service.ts`
- `/src/infrastructure/planning/services/dependency-query.service.test.ts`

## Files to Modify

- `/src/infrastructure/planning/constants.ts` (add injection token)
- `/src/infrastructure/planning/planning.module.ts` (register service)
- `/src/infrastructure/planning/index.ts` (export service)

## Additional Notes

- Injection token pattern: `export const DEPENDENCY_QUERY_SERVICE = Symbol('IDependencyQueryService');`
- Service is thin delegation layer (no business logic)
- Use `@Injectable()` decorator for NestJS DI
- Constructor signature: `constructor(private readonly planOrchestrator: PlanOrchestrator)`
- Module provider: `{ provide: DEPENDENCY_QUERY_SERVICE, useClass: DependencyQueryService }`
- Tests mock PlanOrchestrator using vitest mock functions
- Integration test uses real repositories with temporary test directory

## How This Contributes to the Overall Plan

This service:
- Completes the ports & adapters pattern for dependency queries
- Enables API controllers to inject query capability
- Maintains clean architecture boundaries
- Supports future alternative implementations (e.g., caching layer)

Without this adapter, API layer would need direct orchestrator access, making testing and future changes more difficult.

## DDD, Clean Architecture, Clean Code, SOLID Principles

### Domain-Driven Design
- **Infrastructure Layer**: Implements technical concerns, not business logic
- **Adapter Pattern**: Implements port defined in application layer

### Clean Architecture
- **Dependency Rule**: Infrastructure depends on application layer
- **Ports & Adapters**: Service is adapter implementing IDependencyQueryService port
- **Testability**: Can mock orchestrator for unit tests

### Clean Code
- **Thin Delegation**: Service contains no logic, just delegates
- **Single Level of Abstraction**: Each method performs one delegation
- **Dependency Injection**: Uses constructor injection for testability

### SOLID Principles
- **Single Responsibility**: Service's only job is delegation to orchestrator
- **Open/Closed**: New query methods added by extending interface and implementation
- **Liskov Substitution**: Service fully satisfies IDependencyQueryService contract
- **Interface Segregation**: Implements focused query interface
- **Dependency Inversion**: Depends on PlanOrchestrator abstraction, not concrete implementation
