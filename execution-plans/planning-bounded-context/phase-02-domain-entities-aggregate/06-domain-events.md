# Task 2.6: Domain Events

## Title

Create domain events for the Planning domain

## Description

Implement domain events that are emitted during Plan lifecycle transitions. These events enable loose coupling with the infrastructure layer (e.g., the bridge and sync services).

## Files

- `src/domain/planning/events/plan-created.event.ts`
- `src/domain/planning/events/work-item-started.event.ts`
- `src/domain/planning/events/work-item-completed.event.ts`
- `src/domain/planning/events/work-item-failed.event.ts`
- `src/domain/planning/events/epic-completed.event.ts`
- `src/domain/planning/events/plan-synced.event.ts`
- `src/domain/planning/events/index.ts`

## Acceptance Criteria

- [ ] Each event has a static `eventName` string constant (e.g., `'planning.plan.created'`)
- [ ] `PlanCreatedEvent(planId: PlanId)`
- [ ] `WorkItemStartedEvent(planId: PlanId, workItemId: WorkItemId, taskRef: TaskRef)`
- [ ] `WorkItemCompletedEvent(planId: PlanId, workItemId: WorkItemId, taskRef: TaskRef)`
- [ ] `WorkItemFailedEvent(planId: PlanId, workItemId: WorkItemId, taskRef: TaskRef, error: string | undefined)`
- [ ] `EpicCompletedEvent(planId: PlanId, epicId: EpicId)`
- [ ] `PlanSyncedEvent(planId: PlanId, provider: RemoteProviderType)`
- [ ] Index barrel file exports all events

## DDD / Clean Architecture / SOLID

- **Domain Events**: Decoupled communication between bounded contexts
- **OCP**: New listeners can react to events without modifying emitters
- **SRP**: Each event represents a single domain occurrence
