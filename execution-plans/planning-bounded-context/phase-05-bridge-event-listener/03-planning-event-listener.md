# Task 5.3: PlanningEventListener

## Title

Create PlanningEventListener for Task events

## Description

Implement the NestJS event listener that subscribes to `TaskCompletedEvent` and `TaskFailedEvent` and delegates to the `WorkItemTaskBridge` to update WorkItem status.

## Files

- `src/infrastructure/planning/planning-event.listener.ts`
- `src/infrastructure/planning/planning-event.listener.test.ts`

## Acceptance Criteria

- [ ] Injectable NestJS service
- [ ] `@OnEvent(TaskCompletedEvent.eventName, { async: true })`:
  - Calls `bridge.handleTaskCompleted(task.id, result)`
  - Gracefully handles errors (log and continue)
- [ ] `@OnEvent(TaskFailedEvent.eventName, { async: true })`:
  - Calls `bridge.handleTaskFailed(task.id, error)`
  - Gracefully handles errors
- [ ] Only processes events for tasks that have a linked WorkItem (bridge handles this check)
- [ ] Tests verify event delegation to bridge

## Test Cases

```typescript
describe('PlanningEventListener', () => {
  it('should delegate task completed to bridge')
  it('should delegate task failed to bridge')
  it('should handle bridge errors gracefully')
})
```

## DDD / Clean Architecture / SOLID

- **Observer Pattern**: Reacts to domain events
- **SRP**: Only routes events to bridge
- **OCP**: New event types can be added without modifying existing handlers
