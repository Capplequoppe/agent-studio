# Task 3.2: PlanOrchestratorService Interface

## Title

Create PlanOrchestratorService port interface

## Description

Define the interface for the high-level orchestrator that coordinates plan operations: creating plans, managing epics and work items, starting work items, and querying plan state.

## Files

- `src/application/planning/plan-orchestrator.service.ts`

## Acceptance Criteria

- [ ] Interface definition:
  ```typescript
  interface PlanOrchestratorService {
    createPlan(input: CreatePlanInput): Promise<Result<Plan, DomainError>>;
    getPlan(planId: PlanId): Promise<Plan | null>;
    getAllPlans(): Promise<Plan[]>;
    deletePlan(planId: PlanId): Promise<void>;

    addEpic(planId: PlanId, input: AddEpicInput): Promise<Result<Plan, DomainError>>;
    updateEpic(planId: PlanId, epicId: EpicId, input: UpdateEpicInput): Promise<Result<Plan, DomainError>>;
    removeEpic(planId: PlanId, epicId: EpicId): Promise<Result<Plan, DomainError>>;

    addWorkItem(planId: PlanId, input: AddWorkItemInput): Promise<Result<Plan, DomainError>>;
    updateWorkItem(planId: PlanId, workItemId: WorkItemId, input: UpdateWorkItemInput): Promise<Result<Plan, DomainError>>;
    removeWorkItem(planId: PlanId, workItemId: WorkItemId): Promise<Result<Plan, DomainError>>;
    startWorkItem(planId: PlanId, workItemId: WorkItemId, identityId: IdentityId): Promise<Result<Plan, DomainError>>;

    addDependency(planId: PlanId, from: WorkItemId, to: WorkItemId): Promise<Result<Plan, DomainError>>;
    removeDependency(planId: PlanId, from: WorkItemId, to: WorkItemId): Promise<Result<Plan, DomainError>>;

    activateEpic(planId: PlanId, epicId: EpicId): Promise<Result<Plan, DomainError>>;
    completeEpic(planId: PlanId, epicId: EpicId): Promise<Result<Plan, DomainError>>;
    cancelEpic(planId: PlanId, epicId: EpicId): Promise<Result<Plan, DomainError>>;

    markWorkItemReady(planId: PlanId, workItemId: WorkItemId): Promise<Result<Plan, DomainError>>;
    completeWorkItem(planId: PlanId, workItemId: WorkItemId): Promise<Result<Plan, DomainError>>;
    failWorkItem(planId: PlanId, workItemId: WorkItemId, error?: string): Promise<Result<Plan, DomainError>>;
    cancelWorkItem(planId: PlanId, workItemId: WorkItemId): Promise<Result<Plan, DomainError>>;
    blockWorkItem(planId: PlanId, workItemId: WorkItemId): Promise<Result<Plan, DomainError>>;
    unblockWorkItem(planId: PlanId, workItemId: WorkItemId): Promise<Result<Plan, DomainError>>;
  }
  ```
- [ ] Input types defined as simple interfaces (not value objects) for the application boundary

## DDD / Clean Architecture / SOLID

- **Application Service**: Orchestrates domain operations
- **SRP**: Coordinates plan lifecycle, delegates to domain
- **DIP**: Controllers depend on this abstraction, not implementation
