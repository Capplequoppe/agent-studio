# Task 6.1: Walking Skeleton Integration Test

## Status
📋 **Not Started**

## Description

Create a comprehensive integration test that validates the entire dependency tracking enhancement from end to end. This "walking skeleton" test exercises all layers (domain, application, infrastructure, API) and verifies event-driven workflows.

## Acceptance Criteria

- [ ] Integration test file created in `/test/integration/` or similar
  - Test name: `dependency-tracking-walking-skeleton.test.ts`
  - Uses real NestJS application bootstrap (TestingModule)
  - Uses in-memory repositories (no file system dependencies)
  - Uses real EventEmitter2 for event testing
- [ ] Test scenario covers full workflow:
  1. Create plan with multiple work items
  2. Add dependencies between work items
  3. Query unblocked work items (only root items unblocked)
  4. Complete a work item
  5. Verify WorkItemCompletedEvent emitted
  6. Verify event listener invoked
  7. Query unblocked work items (newly unblocked items appear)
  8. Query dependency graph
  9. Query blocked status
  10. Export to markdown (includes dependency graph section)
- [ ] Test validates module wiring
  - All services properly injected
  - Event listeners registered
  - API endpoints accessible
- [ ] Test runs in isolation (no external dependencies)
- [ ] Test completes in reasonable time (< 5 seconds)
- [ ] Clear test structure with arrange/act/assert sections
- [ ] Comprehensive assertions validate expected behavior

## Test Workflow Example

```typescript
describe('Dependency Tracking Walking Skeleton', () => {
  it('should handle full dependency workflow end-to-end', async () => {
    // Arrange
    const module = await createTestingModule();
    const planOrchestrator = module.get(PlanOrchestrator);
    const dependencyQueryService = module.get(DEPENDENCY_QUERY_SERVICE);
    const eventEmitter = module.get(EventEmitter2);

    // Create plan with dependencies: C depends on B depends on A
    const plan = await createPlanWithDependencies();

    // Act & Assert: Initial state
    const unblockedItems = await dependencyQueryService.getUnblockedWorkItems(plan.id);
    expect(unblockedItems.isOk()).toBe(true);
    expect(unblockedItems.value).toHaveLength(1); // Only A unblocked

    // Act: Complete work item A
    let eventEmitted = false;
    eventEmitter.on('work-item.completed', () => { eventEmitted = true; });
    await planOrchestrator.updateWorkItem(plan.id, workItemA.id, { status: 'completed' });

    // Assert: Event emitted
    expect(eventEmitted).toBe(true);

    // Assert: B now unblocked, C still blocked
    const unblockedAfter = await dependencyQueryService.getUnblockedWorkItems(plan.id);
    expect(unblockedAfter.value).toHaveLength(2); // A (completed), B (unblocked)

    // Assert: Dependency graph includes all relationships
    const graph = await dependencyQueryService.getDependencyGraph(plan.id);
    expect(graph.value.nodes).toHaveLength(3);
    expect(graph.value.edges).toHaveLength(2);

    // Assert: Blocked status queries work
    const bBlocked = await dependencyQueryService.isWorkItemBlocked(plan.id, workItemB.id);
    expect(bBlocked.value).toBe(false);
    const cBlocked = await dependencyQueryService.isWorkItemBlocked(plan.id, workItemC.id);
    expect(cBlocked.value).toBe(true);
  });
});
```

## Test Cases

### Test: Full dependency workflow
1. **Given** plan with dependencies A → B → C
   - **When** all steps executed
   - **Then** all assertions pass

### Test: Event-driven unblocking
1. **Given** work item B blocked by A
   - **When** A completed
   - **Then** event emitted and listener invoked

### Test: API endpoints (optional HTTP testing)
1. **Given** plan created via orchestrator
   - **When** GET /api/plans/:id/unblocked-items
   - **Then** returns correct unblocked items

## Files to Create

- `/test/integration/dependency-tracking-walking-skeleton.test.ts`
- `/test/integration/test-helpers/dependency-test-fixtures.ts` (optional helper)

## Files to Modify

- None (new test file)

## Additional Notes

- Use NestJS TestingModule for bootstrapping application
- Override providers to use in-memory repositories:
  ```typescript
  .overrideProvider(PLAN_REPOSITORY)
  .useValue(new InMemoryPlanRepository())
  ```
- Use `beforeEach` to reset state between tests (if multiple test cases)
- Use descriptive test names following Given-When-Then pattern
- Group related assertions with comments for clarity
- Consider using test fixtures/builders for complex plan creation
- EventEmitter2 spy/mock: use event subscription to verify emission
- Test should be runnable via `pnpm test` command
- Follow vitest conventions (describe, it, expect, etc.)
- Don't test implementation details, focus on behavior
- Integration test supplements unit tests (doesn't replace them)

## How This Contributes to the Overall Plan

This walking skeleton test:
- Validates all components work together correctly
- Ensures module wiring is correct
- Provides regression protection for future changes
- Serves as living documentation of system behavior
- Catches integration issues unit tests might miss

Without this test, we can't be confident that all layers integrate properly.

## DDD, Clean Architecture, Clean Code, SOLID Principles

### Domain-Driven Design
- **Integration Testing**: Validates domain behavior through full use case
- **End-to-End**: Tests aggregate interactions and event flows

### Clean Architecture
- **Testability**: Architecture enables testing with in-memory adapters
- **Independence**: Can test without external dependencies (filesystem, database)
- **Separation of Concerns**: Test validates each layer's responsibilities

### Clean Code
- **Readability**: Test serves as documentation of system behavior
- **Arrange-Act-Assert**: Clear test structure
- **Descriptive Names**: Test names explain what is being validated

### SOLID Principles
- **Dependency Inversion**: Test uses interfaces, can swap implementations
- **Open/Closed**: Test can be extended with new scenarios without modification
