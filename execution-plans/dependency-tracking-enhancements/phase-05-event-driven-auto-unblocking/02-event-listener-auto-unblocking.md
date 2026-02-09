# Task 5.2: Implement Event Listener for Auto-Unblocking

## Status
📋 **Not Started**

## Description

Create an event listener that reacts to WorkItemCompletedEvent by querying for newly unblocked work items and logging auto-unblocking actions. This demonstrates event-driven architecture without automatically changing work item status (logging only for now).

## Acceptance Criteria

- [ ] `DependencyEventListener` class created in `/src/infrastructure/planning/listeners/`
  - Injects IDependencyQueryService
  - Subscribes to WorkItemCompletedEvent using @OnEvent decorator
  - Handler method: `handleWorkItemCompleted(event: WorkItemCompletedEvent)`
- [ ] Handler queries for newly unblocked work items
  - Uses IDependencyQueryService.getUnblockedWorkItems()
  - Compares current unblocked items with previous state (future: use cache)
  - Logs newly unblocked work item IDs and titles
- [ ] Listener registered in PlanningModule
- [ ] Unit tests with mocked dependency query service
- [ ] Integration test validates end-to-end event flow
  - Complete work item → event emitted → listener invoked → query executed
- [ ] Logging uses NestJS Logger with appropriate log levels
- [ ] Error handling: listener failures don't crash application

## Test Cases

### Test: handleWorkItemCompleted()
1. **Given** WorkItemCompletedEvent emitted for work item A
   - **And** work item B was blocked by A
   - **When** event listener invoked
   - **Then** logs "Work item B is now unblocked"

2. **Given** WorkItemCompletedEvent emitted for work item A
   - **And** no work items were blocked by A
   - **When** event listener invoked
   - **Then** logs no unblocking actions

3. **Given** dependency query service returns error
   - **When** event listener invoked
   - **Then** logs error and continues (no crash)

### Integration Test: end-to-end flow
1. **Given** plan with work item B blocked by work item A
   - **When** work item A completed via orchestrator
   - **Then** WorkItemCompletedEvent emitted
   - **Then** listener invoked
   - **Then** query executed
   - **Then** unblocking logged

## Files to Create

- `/src/infrastructure/planning/listeners/dependency-event.listener.ts`
- `/src/infrastructure/planning/listeners/dependency-event.listener.test.ts`

## Files to Modify

- `/src/infrastructure/planning/planning.module.ts` (register listener)
- `/src/infrastructure/planning/index.ts` (export listener if needed)

## Additional Notes

- Use `@OnEvent('work-item.completed')` decorator for event subscription
- Event name convention: `{entity}.{action}` (e.g., 'work-item.completed')
- Listener should be non-blocking (async/await for queries)
- Logging format: `[DependencyEventListener] Work item ${id} (${title}) is now unblocked`
- Use Logger.log() for successful unblocking, Logger.error() for failures
- Inject IDependencyQueryService using injection token from Phase 3
- Future enhancement: automatically update status to 'todo' (not in this task)
- Future enhancement: cache previous unblocked state to detect "newly" unblocked items
- Error handling: wrap handler in try-catch, log errors but don't rethrow
- Integration test uses real EventEmitter2 with in-memory repositories

## How This Contributes to the Overall Plan

This listener:
- Demonstrates event-driven architecture in action
- Provides foundation for future automation (auto-status updates, notifications)
- Decouples dependency detection from status change logic
- Enables extensibility (new listeners can subscribe to same events)

Without this listener, dependency status changes would not trigger any automated workflows.

## DDD, Clean Architecture, Clean Code, SOLID Principles

### Domain-Driven Design
- **Domain Events**: Listener reacts to domain-meaningful events
- **Application Services**: Listener orchestrates query service calls

### Clean Architecture
- **Dependency Flow**: Infrastructure listener depends on application service interface
- **Separation of Concerns**: Event handling isolated from event emission
- **Testability**: Listener can be tested with mocked services

### Clean Code
- **Intention-Revealing Names**: Handler method names clearly state purpose
- **Error Handling**: Graceful degradation on failures
- **Logging**: Clear messages for debugging and monitoring

### SOLID Principles
- **Single Responsibility**: Listener's only job is reacting to completion events
- **Open/Closed**: New event handlers can be added without modifying existing ones
- **Dependency Inversion**: Listener depends on IDependencyQueryService interface
