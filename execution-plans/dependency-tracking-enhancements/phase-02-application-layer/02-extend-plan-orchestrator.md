# Task 2.2: Extend Plan Orchestrator with Dependency Queries

## Status
✅ **Completed**

## Description

Extend the existing PlanOrchestrator with methods that delegate to Plan aggregate domain methods for querying dependencies. This provides application-layer access to dependency tracking without exposing aggregate internals.

## Acceptance Criteria

- [x] `getUnblockedWorkItems(planId: PlanId): Promise<Result<readonly WorkItem[], DomainError>>` method added
  - Loads plan from repository
  - Delegates to plan.getUnblockedWorkItems()
  - Returns Result with work items or error
- [x] `getDependencyGraph(planId: PlanId): Promise<Result<DependencyGraph, DomainError>>` method added
  - Loads plan from repository
  - Delegates to plan.getDependencyGraph()
  - Returns Result with graph or error
- [x] `isWorkItemBlocked(planId: PlanId, workItemId: WorkItemId): Promise<Result<boolean, DomainError>>` method added
  - Loads plan from repository
  - Delegates to plan.isWorkItemBlocked(workItemId)
  - Returns Result with boolean or error
- [x] `getTransitiveBlockers(planId: PlanId, workItemId: WorkItemId): Promise<Result<readonly WorkItem[], DomainError>>` method added
  - Loads plan from repository
  - Delegates to plan.getTransitiveBlockers(workItemId)
  - Returns Result with work items or error
- [x] Error handling for plan not found (AggregateNotFoundError)
- [x] All methods have comprehensive unit tests (13 new test cases)
- [x] Tests use mock repository for fast execution
- [x] No business logic in orchestrator (pure delegation to Plan aggregate)

## Test Cases

### Test: getUnblockedWorkItems()
1. **Given** plan exists with unblocked work items
   - **When** getUnblockedWorkItems(planId)
   - **Then** returns ok with work item array

2. **Given** plan not found
   - **When** getUnblockedWorkItems(invalidPlanId)
   - **Then** returns err with AggregateNotFoundError

### Test: getDependencyGraph()
1. **Given** plan exists with dependencies
   - **When** getDependencyGraph(planId)
   - **Then** returns ok with DependencyGraph value object

2. **Given** plan not found
   - **When** getDependencyGraph(invalidPlanId)
   - **Then** returns err with AggregateNotFoundError

### Test: isWorkItemBlocked()
1. **Given** plan exists and work item is blocked
   - **When** isWorkItemBlocked(planId, workItemId)
   - **Then** returns ok(true)

2. **Given** plan exists and work item is unblocked
   - **When** isWorkItemBlocked(planId, workItemId)
   - **Then** returns ok(false)

3. **Given** plan not found
   - **When** isWorkItemBlocked(invalidPlanId, workItemId)
   - **Then** returns err with AggregateNotFoundError

### Test: getTransitiveBlockers()
1. **Given** plan exists with transitive dependencies
   - **When** getTransitiveBlockers(planId, workItemId)
   - **Then** returns ok with array of blocking work items

2. **Given** plan not found
   - **When** getTransitiveBlockers(invalidPlanId, workItemId)
   - **Then** returns err with AggregateNotFoundError

## Files to Modify

- `/src/application/planning/services/plan-orchestrator.service.ts`
- `/src/application/planning/services/plan-orchestrator.service.test.ts`

## Additional Notes

- Orchestrator already has IPlanRepository injected via constructor
- Follow existing pattern: load → delegate → return Result
- Use `Result.err()` for plan not found errors (AggregateNotFoundError)
- Don't persist after queries (read-only operations)
- Keep transaction boundaries simple (single repository read)
- Mock repository in tests using in-memory implementation
- Leverage Plan aggregate methods from Phase 1
- Return domain types (WorkItem, DependencyGraph) not DTOs (API layer handles mapping)

## How This Contributes to the Overall Plan

This orchestrator extension:
- Provides application-layer entry point for dependency queries
- Enables API controllers to query dependencies without aggregate access
- Maintains transaction boundaries and error handling
- Supports future event-driven workflows (Phase 5)

Without these orchestrator methods, API layer would need direct repository access, violating layered architecture.

## DDD, Clean Architecture, Clean Code, SOLID Principles

### Domain-Driven Design
- **Application Services**: Orchestrate domain logic without business rules
- **Aggregate Access**: Use repository to load aggregate, then delegate to aggregate methods
- **Transaction Boundaries**: Each method represents single transaction

### Clean Architecture
- **Dependency Flow**: Orchestrator depends on domain and repository ports
- **Use Cases**: Each method represents distinct use case
- **Separation of Concerns**: Business logic stays in domain, orchestrator coordinates

### Clean Code
- **Intention-Revealing Names**: Method names match domain methods for clarity
- **Small Functions**: Each method has single responsibility
- **Error Handling**: Consistent Result pattern throughout

### SOLID Principles
- **Single Responsibility**: Orchestrator coordinates, doesn't contain business logic
- **Open/Closed**: New query methods can be added without modifying existing ones
- **Dependency Inversion**: Depends on IPlanRepository interface, not concrete implementation
