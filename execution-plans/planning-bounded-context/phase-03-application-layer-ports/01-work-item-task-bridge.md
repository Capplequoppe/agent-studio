# Task 3.1: WorkItemTaskBridge Interface

## Title

Create WorkItemTaskBridge port interface

## Description

Define the interface for bridging WorkItems to the Task system. The bridge creates Tasks when WorkItems are started and maps Task completion/failure events back to WorkItem status transitions.

## Files

- `src/application/planning/work-item-task-bridge.ts`

## Acceptance Criteria

- [ ] Interface definition:
  ```typescript
  interface WorkItemTaskBridge {
    startWorkItem(planId: PlanId, workItemId: WorkItemId, identityId: IdentityId): Promise<Result<TaskId, DomainError>>;
    handleTaskCompleted(taskId: TaskId, result: string | undefined): Promise<void>;
    handleTaskFailed(taskId: TaskId, error: string | undefined): Promise<void>;
  }
  ```
- [ ] `startWorkItem` creates a Task from the WorkItem's content and starts it
- [ ] `handleTaskCompleted` finds the WorkItem linked to the Task and transitions it to completed
- [ ] `handleTaskFailed` finds the WorkItem linked to the Task and transitions it to failed

## How It Contributes

This bridge enables WorkItems to leverage the existing Task execution system without the Planning domain depending on Task infrastructure.

## DDD / Clean Architecture / SOLID

- **Port**: Application-layer abstraction for cross-context communication
- **DIP**: Domain doesn't depend on Task infrastructure
- **ISP**: Focused interface with only bridge-related methods
