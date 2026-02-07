# Task 5.2: WorkItemTaskBridge Implementation

## Title

Implement WorkItemTaskBridge

## Description

Implement the bridge that connects WorkItems to the Task system. When a WorkItem is started, the bridge creates a Task from the WorkItem's content, links it, and emits a `TaskCreatedEvent` with `autoStart: true`. When Tasks complete or fail, the bridge updates the corresponding WorkItem status.

## Files

- `src/infrastructure/planning/bridge/work-item-task-bridge.impl.ts`
- `src/infrastructure/planning/bridge/work-item-task-bridge.impl.test.ts`

## Acceptance Criteria

- [ ] Implements `WorkItemTaskBridge` interface
- [ ] Injectable NestJS service
- [ ] `startWorkItem(planId, workItemId, identityId)`:
  1. Load Plan from repository
  2. Get WorkItem from Plan
  3. **Sanitize WorkItem title for Task creation**: PlanTitle allows spaces/special chars but Task requires `Name` (pattern `[a-zA-Z][a-zA-Z0-9_-]*`). Implement a `sanitizeTitleForTask(planTitle: PlanTitle): Name` helper that slugifies the title (e.g., "Planning Bounded Context" -> "Planning-Bounded-Context"). If sanitization produces an empty or invalid Name, generate a fallback like "work-item-{shortId}".
  4. Create Task using `createTask()` factory (title from sanitized Name, prompt from WorkItem description)
  5. Save Task to TaskRepository
  6. Update WorkItem with taskRef via Plan aggregate
  7. Save updated Plan
  8. Emit `TaskCreatedEvent(taskId, autoStart: true)`
  9. Return TaskId
- [ ] **Partial failure handling**: If any step after "Save Task" (step 5) fails, log the orphaned Task ID for manual cleanup. Document this failure mode in code comments.
- [ ] `handleTaskCompleted(taskId, result)`:
  1. Find Plan by work item task ref
  2. Transition WorkItem to completed via Plan aggregate
  3. Save Plan
  4. Emit `WorkItemCompletedEvent`
- [ ] `handleTaskFailed(taskId, error)`:
  1. Find Plan by work item task ref
  2. Transition WorkItem to failed via Plan aggregate
  3. Save Plan
  4. Emit `WorkItemFailedEvent`
- [ ] Tests with mocked repositories and event emitter

## Test Cases

```typescript
describe('WorkItemTaskBridgeImpl', () => {
  it('should create task and link to work item on start')
  it('should emit TaskCreatedEvent with autoStart')
  it('should transition work item to completed on task completion')
  it('should transition work item to failed on task failure')
  it('should handle plan not found gracefully')
  it('should sanitize PlanTitle to valid Name for Task creation')
  it('should generate fallback Name when title cannot be sanitized')
  it('should log orphaned Task ID when Plan save fails after Task creation')
})
```

## How It Contributes

This is the core integration point between the Planning and Task bounded contexts. It enables the existing Task execution pipeline to power WorkItem execution.

## DDD / Clean Architecture / SOLID

- **Bridge Pattern**: Connects two bounded contexts
- **SRP**: Only handles WorkItem <-> Task mapping
- **DIP**: Depends on repository and event emitter abstractions
