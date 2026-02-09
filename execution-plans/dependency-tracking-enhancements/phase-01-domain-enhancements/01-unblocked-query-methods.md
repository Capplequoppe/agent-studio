# Task 1.1: Add Unblocked Query Methods to Plan Aggregate

## Status
✅ **Completed**

## Description

Extend the Plan aggregate with methods to query unblocked work items based on dependency completion status. This enables the system to identify which work items can be started concurrently without waiting for blockers.

## Acceptance Criteria

- [x] `getUnblockedWorkItems(): readonly WorkItem[]` method added to Plan aggregate
  - Returns work items where all blockers have status 'completed'
  - Returns empty array if no unblocked items
  - Considers transitive dependencies
- [x] `isWorkItemBlocked(workItemId: WorkItemId): boolean` method added
  - Returns true if any blocker is not completed
  - Returns false if all blockers are completed or no blockers exist
- [x] `getTransitiveBlockers(workItemId: WorkItemId): readonly WorkItem[]` method added
  - Returns all direct and indirect blockers
  - Handles deep dependency chains
  - Does not include the work item itself
- [ ] `getDependencyGraph(): DependencyGraph` method added *(deferred to Task 1.3)*
  - Returns structured graph representation
  - Includes all work items and their dependency relationships
- [x] All methods have comprehensive unit tests (39 new test cases added)
- [x] Edge cases handled: no dependencies, circular dependencies, mixed statuses, diamond patterns
- [x] No infrastructure concerns in domain logic

## Test Cases

### Test: getUnblockedWorkItems()
1. **Given** a plan with work items A, B, C where B depends on A
   - **When** A is completed and B is todo
   - **Then** getUnblockedWorkItems() returns [A, B]

2. **Given** a plan with work items A, B, C where C depends on B depends on A
   - **When** A is completed, B is todo, C is todo
   - **Then** getUnblockedWorkItems() returns [A, B] (C is still blocked by B)

3. **Given** a plan with no dependencies
   - **When** all items are todo
   - **Then** getUnblockedWorkItems() returns all items

### Test: isWorkItemBlocked()
1. **Given** work item B depends on work item A (incomplete)
   - **Then** isWorkItemBlocked(B.id) returns true

2. **Given** work item B depends on work item A (completed)
   - **Then** isWorkItemBlocked(B.id) returns false

3. **Given** work item A has no dependencies
   - **Then** isWorkItemBlocked(A.id) returns false

### Test: getTransitiveBlockers()
1. **Given** C depends on B depends on A
   - **When** getTransitiveBlockers(C.id)
   - **Then** returns [A, B]

2. **Given** D depends on both B and C, where B depends on A
   - **When** getTransitiveBlockers(D.id)
   - **Then** returns [A, B, C]

## Files to Modify

- `/src/domain/planning/plan.aggregate.ts`
- `/src/domain/planning/plan.aggregate.test.ts`

## Additional Notes

- Use existing `dependencies` collection in Plan aggregate
- Use existing `workItems` collection to lookup work item statuses
- Consider performance: cache calculations if needed (future optimization)
- All methods should be pure functions with no side effects
- Use readonly arrays to prevent external mutation

## How This Contributes to the Overall Plan

This task provides the foundation for:
- Querying unblocked items (Phase 4 API endpoints)
- Automatic unblocking logic (Phase 5 event listeners)
- Dependency graph visualization (Phase 3 infrastructure)
- Concurrent task execution workflows

Without these domain methods, higher layers cannot reliably determine which work items are ready for execution.

## DDD, Clean Architecture, Clean Code, SOLID Principles

### Domain-Driven Design
- **Rich Domain Model**: Business logic lives in the aggregate, not in services
- **Aggregate Root**: Plan maintains consistency boundaries for dependencies and work items
- **Ubiquitous Language**: Method names reflect business terminology (unblocked, blocked, transitive)

### Clean Architecture
- **Independence**: Domain layer has zero dependencies on infrastructure or frameworks
- **Testability**: Pure domain logic can be tested without mocks or databases

### Clean Code
- **Intention-Revealing Names**: `getUnblockedWorkItems` clearly states what it does
- **Small Functions**: Each method has single responsibility
- **No Side Effects**: Query methods don't modify state

### SOLID Principles
- **Single Responsibility**: Each method has one clear purpose
- **Open/Closed**: Can extend with new query methods without modifying existing ones
- **Interface Segregation**: Methods return minimal necessary information
- **Dependency Inversion**: Returns domain types, not infrastructure types
