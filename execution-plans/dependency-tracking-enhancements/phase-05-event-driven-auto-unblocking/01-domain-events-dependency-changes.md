# Task 5.1: Add Domain Events for Dependency Changes

## Status
📋 **Not Started**

## Description

Define and emit domain events when work item status changes affect dependency blocking. These events enable event-driven workflows and automatic unblocking without tight coupling between components.

## Acceptance Criteria

- [ ] `WorkItemCompletedEvent` domain event class created
  - Properties: planId, workItemId, workItemTitle, completedAt (timestamp)
  - Extends base DomainEvent (if exists) or implements event interface
  - Immutable event data
- [ ] `WorkItemStatusChangedEvent` domain event class created (optional, broader use)
  - Properties: planId, workItemId, oldStatus, newStatus, changedAt
  - Emitted for any status change, not just completion
- [ ] Plan aggregate updated to emit events
  - Emit WorkItemCompletedEvent when work item status changes to 'completed'
  - Use existing EventEmitter2 integration
  - Events emitted after state change (within transaction boundary)
- [ ] Events registered in domain event registry (if exists)
- [ ] Unit tests validate event emission
- [ ] Integration test validates event propagation through EventEmitter2

## Test Cases

### Test: WorkItemCompletedEvent emission
1. **Given** work item status changes from 'in-progress' to 'completed'
   - **When** Plan.updateWorkItem() called
   - **Then** WorkItemCompletedEvent emitted with correct data

2. **Given** work item status changes from 'todo' to 'in-progress'
   - **When** Plan.updateWorkItem() called
   - **Then** WorkItemCompletedEvent NOT emitted

3. **Given** work item already completed
   - **When** updateWorkItem() called with other changes
   - **Then** WorkItemCompletedEvent NOT emitted again

### Test: Event data structure
1. **Given** work item completed
   - **When** event emitted
   - **Then** event contains planId, workItemId, title, timestamp

### Integration Test: Event propagation
1. **Given** event listener registered
   - **When** work item completed via orchestrator
   - **Then** listener receives WorkItemCompletedEvent

## Files to Create

- `/src/domain/planning/events/work-item-completed.event.ts`
- `/src/domain/planning/events/work-item-completed.event.test.ts`
- `/src/domain/planning/events/index.ts` (if not exists)

## Files to Modify

- `/src/domain/planning/plan.aggregate.ts` (emit events)
- `/src/domain/planning/plan.aggregate.test.ts` (test event emission)
- `/src/domain/planning/index.ts` (export events)

## Additional Notes

- Use EventEmitter2 from `@nestjs/event-emitter` (already integrated in project)
- Events should be emitted synchronously within aggregate methods
- Event data should be serializable (plain objects, no circular references)
- Include timestamp for audit trail and debugging
- Event naming convention: `{Entity}{Action}Event` (e.g., WorkItemCompletedEvent)
- Events are immutable - use readonly properties
- Consider using factory method `WorkItemCompletedEvent.create(...)` for consistency
- Don't emit events for no-op updates (e.g., status already completed)
- Events emitted after validation succeeds (no events for failed operations)

## How This Contributes to the Overall Plan

These events:
- Enable decoupled auto-unblocking workflows (Phase 5.2)
- Support future automation (notifications, webhooks)
- Provide audit trail of dependency changes
- Enable event sourcing patterns (future enhancement)

Without domain events, components would need tight coupling to react to status changes.

## DDD, Clean Architecture, Clean Code, SOLID Principles

### Domain-Driven Design
- **Domain Events**: Business-meaningful events from aggregate root
- **Aggregate Root**: Plan aggregate controls event emission
- **Ubiquitous Language**: Event names reflect business terminology

### Clean Architecture
- **Dependency Flow**: Domain emits events, infrastructure listens
- **Separation of Concerns**: Event emission separate from event handling
- **Testability**: Events can be verified in unit tests

### Clean Code
- **Intention-Revealing Names**: Event names clearly state what happened
- **Immutability**: Events are immutable value objects
- **Single Responsibility**: Each event represents one business occurrence

### SOLID Principles
- **Single Responsibility**: Each event represents one type of change
- **Open/Closed**: New event types can be added without modifying existing code
- **Dependency Inversion**: Domain defines events, infrastructure handles them
